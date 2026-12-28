const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const User = require("../models/User");
const { chatCompletion } = require("./sarvam/client");
const { translatePreservingNumbers } = require("./translationService");

function roundOneDecimal(val) {
  return Math.round(Number(val || 0) * 10) / 10;
}

function getLanguageDisplayName(code) {
  const map = {
    en: "English",
    "en-IN": "English",
    hi: "Hindi",
    "hi-IN": "Hindi",
    hinglish: "Hinglish",
    ta: "Tamil",
    "ta-IN": "Tamil",
    bn: "Bengali",
    "bn-IN": "Bengali",
    mr: "Marathi",
    "mr-IN": "Marathi",
  };
  return map[code] || "English";
}

/**
 * Pure computation of per-exercise progress stats for a workout compared
 * against the user's most recent previous finished workout for each exercise.
 */
function computeWorkoutProgressStats(workout, workoutSets, previousWorkoutsWithSets = []) {
  const sets = Array.isArray(workoutSets) ? workoutSets : [];
  const plannedList = Array.isArray(workout?.plan?.exercises) ? workout.plan.exercises : [];
  const plannedById = new Map();
  for (const ex of plannedList) {
    if (ex?.exerciseId) plannedById.set(ex.exerciseId, ex);
  }

  // Group current workout sets by exerciseId (preserving order of appearance)
  const grouped = new Map();
  for (const s of sets) {
    if (!s?.exerciseId) continue;
    if (!grouped.has(s.exerciseId)) grouped.set(s.exerciseId, []);
    grouped.get(s.exerciseId).push(s);
  }

  // Find most recent previous finished workout containing each exerciseId
  const prevByExercise = new Map();
  const sortedPrev = [...previousWorkoutsWithSets]
    .filter((w) => String(w._id) !== String(workout?._id) && w.status === "done")
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  for (const prevW of sortedPrev) {
    const prevSets = Array.isArray(prevW.sets) ? prevW.sets : [];
    for (const s of prevSets) {
      if (!s?.exerciseId || prevByExercise.has(s.exerciseId)) continue;
      const exPrevSets = prevSets.filter((x) => x.exerciseId === s.exerciseId);
      if (exPrevSets.length > 0) {
        prevByExercise.set(s.exerciseId, exPrevSets);
      }
    }
  }

  const exercises = [];
  for (const [exerciseId, exSets] of grouped.entries()) {
    const planned = plannedById.get(exerciseId);
    const completedSets = exSets.length;
    const plannedSets = typeof planned?.sets === "number" ? planned.sets : null;
    const totalReps = exSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
    const totalHoldSeconds = exSets.reduce((sum, s) => sum + (Number(s.durationSeconds) || 0), 0);
    const topWeightKg = roundOneDecimal(
      exSets.reduce((max, s) => Math.max(max, Number(s.weightKg) || 0), 0)
    );

    const prevSets = prevByExercise.get(exerciseId) || null;
    let previousTopWeightKg = null;
    let previousTotalReps = null;
    let previousTotalHoldSeconds = null;
    let weightDeltaKg = null;
    let repsDelta = null;
    let holdSecondsDelta = null;
    let status = "first_session";

    if (prevSets && prevSets.length > 0) {
      previousTopWeightKg = roundOneDecimal(
        prevSets.reduce((max, s) => Math.max(max, Number(s.weightKg) || 0), 0)
      );
      previousTotalReps = prevSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
      previousTotalHoldSeconds = prevSets.reduce(
        (sum, s) => sum + (Number(s.durationSeconds) || 0),
        0
      );
      weightDeltaKg = roundOneDecimal(topWeightKg - previousTopWeightKg);

      if (totalHoldSeconds > 0 || previousTotalHoldSeconds > 0) {
        holdSecondsDelta = totalHoldSeconds - previousTotalHoldSeconds;
        if (holdSecondsDelta > 0 || weightDeltaKg > 0) status = "improved";
        else if (holdSecondsDelta < 0 || weightDeltaKg < 0) status = "dropped";
        else status = "same";
      } else {
        repsDelta = totalReps - previousTotalReps;
        if (weightDeltaKg > 0 || (weightDeltaKg === 0 && repsDelta > 0)) status = "improved";
        else if (weightDeltaKg < 0 || (weightDeltaKg === 0 && repsDelta < 0)) status = "dropped";
        else status = "same";
      }
    }

    exercises.push({
      exerciseId,
      name: planned?.name || exerciseId,
      sets: completedSets,
      plannedSets,
      completedSets,
      totalReps,
      totalHoldSeconds,
      topWeightKg,
      previousTopWeightKg,
      previousTotalReps,
      previousTotalHoldSeconds,
      weightDeltaKg,
      repsDelta,
      holdSecondsDelta,
      status,
    });
  }

  return {
    computedAt: new Date(),
    totalSets: sets.length,
    exercises,
  };
}

function extractAllowedNumbers(stats) {
  const allowed = new Set(["0"]);
  if (!stats || !Array.isArray(stats.exercises)) return allowed;
  if (typeof stats.totalSets === "number") allowed.add(String(stats.totalSets));

  for (const ex of stats.exercises) {
    const nums = [
      ex.sets,
      ex.plannedSets,
      ex.completedSets,
      ex.totalReps,
      ex.totalHoldSeconds,
      ex.topWeightKg,
      ex.previousTopWeightKg,
      ex.previousTotalReps,
      ex.previousTotalHoldSeconds,
      ex.weightDeltaKg,
      ex.repsDelta,
      ex.holdSecondsDelta,
    ];
    for (const n of nums) {
      if (typeof n === "number" && Number.isFinite(n)) {
        allowed.add(String(n));
        allowed.add(String(Math.abs(n)));
      }
    }
  }
  return allowed;
}

function validateAiProgressNote(rawText, stats) {
  if (!rawText || typeof rawText !== "string") return { valid: false, reason: "empty" };
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text || text.length > 200) return { valid: false, reason: "length" };

  const withoutDecimals = text.replace(/\d+\.\d+/g, (m) => m.replace(".", "_"));
  const sentences = withoutDecimals
    .split(/[.!?।]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length > 2) return { valid: false, reason: "sentences" };

  const allowed = extractAllowedNumbers(stats);
  const foundNumbers = text.match(/\d+(?:\.\d+)?/g) || [];
  for (const numStr of foundNumbers) {
    const normalized = String(Number(numStr));
    if (!allowed.has(numStr) && !allowed.has(normalized)) {
      return { valid: false, reason: `unverified_number:${numStr}` };
    }
  }

  return { valid: true, text };
}

function buildTemplateProgressNote(stats) {
  if (!stats || !Array.isArray(stats.exercises) || stats.exercises.length === 0) {
    return "Workout finished with 0 sets logged.";
  }

  const first = stats.exercises[0];
  const metric =
    first.totalHoldSeconds > 0 ? `${first.totalHoldSeconds}s hold` : `${first.totalReps} reps`;
  const weightPart = first.topWeightKg > 0 ? `, top ${first.topWeightKg} kg` : "";
  const planPart =
    typeof first.plannedSets === "number" ? `${first.completedSets}/${first.plannedSets}` : `${first.completedSets}`;

  let deltaPart = "";
  if (first.status === "first_session") {
    deltaPart = " (first session)";
  } else if (typeof first.weightDeltaKg === "number" && first.weightDeltaKg !== 0) {
    deltaPart = ` (${first.weightDeltaKg > 0 ? "+" : ""}${first.weightDeltaKg} kg vs last)`;
  } else if (typeof first.holdSecondsDelta === "number" && first.holdSecondsDelta !== 0) {
    deltaPart = ` (${first.holdSecondsDelta > 0 ? "+" : ""}${first.holdSecondsDelta}s vs last)`;
  } else if (typeof first.repsDelta === "number" && first.repsDelta !== 0) {
    deltaPart = ` (${first.repsDelta > 0 ? "+" : ""}${first.repsDelta} reps vs last)`;
  }

  const summary = `Completed ${planPart} sets of ${first.name} (${metric}${weightPart})${deltaPart}.`;
  const extra =
    stats.exercises.length > 1
      ? ` Logged ${stats.totalSets} total sets.`
      : "";
  const combined = `${summary}${extra}`;
  return combined.length <= 200 ? combined : summary.slice(0, 200);
}

async function generateProgressNoteText(stats, language = "en", { chatFn = chatCompletion } = {}) {
  const fallback = buildTemplateProgressNote(stats);
  if (!stats || !Array.isArray(stats.exercises) || stats.exercises.length === 0) {
    return { text: fallback, source: "template" };
  }

  const langName = getLanguageDisplayName(language);
  const compactStats = stats.exercises.map((ex) => ({
    exercise: ex.name,
    completedSets: ex.completedSets,
    plannedSets: ex.plannedSets,
    totalReps: ex.totalReps,
    totalHoldSeconds: ex.totalHoldSeconds,
    topWeightKg: ex.topWeightKg,
    weightDeltaKg: ex.weightDeltaKg,
    repsDelta: ex.repsDelta,
    holdSecondsDelta: ex.holdSecondsDelta,
    status: ex.status,
  }));

  try {
    const completion = await chatFn({
      temperature: 0.2,
      maxTokens: 250,
      messages: [
        {
          role: "system",
          content:
            `Write a factual workout progress note in ${langName}. Max 2 sentences and max 200 characters total. ` +
            "Use ONLY numbers present in the JSON stats. No invented facts, no form judgments, no medical advice. " +
            "If numbers dropped, state the drop honestly without shaming.",
        },
        {
          role: "user",
          content: JSON.stringify({ totalSets: stats.totalSets, exercises: compactStats }),
        },
      ],
    });
    const raw = completion?.choices?.[0]?.message?.content;
    const check = validateAiProgressNote(raw, stats);
    if (check.valid) {
      return { text: check.text, source: "sarvam" };
    }
  } catch {
    // Fall back deterministically to template sentence
  }

  return { text: fallback, source: "template" };
}

async function computeAndAttachWorkoutProgress(workout, userId, options = {}) {
  const currentSets = await SetLog.find({ userId, workoutId: workout._id }).sort({ createdAt: 1 }).lean();
  const prevWorkouts = await Workout.find({
    userId,
    status: "done",
    _id: { $ne: workout._id },
  })
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  const prevIds = prevWorkouts.map((w) => w._id);
  const prevSets = prevIds.length
    ? await SetLog.find({ userId, workoutId: { $in: prevIds } }).lean()
    : [];
  const setsByPrev = new Map();
  for (const s of prevSets) {
    const k = String(s.workoutId);
    if (!setsByPrev.has(k)) setsByPrev.set(k, []);
    setsByPrev.get(k).push(s);
  }
  const prevWithSets = prevWorkouts.map((w) => ({
    ...w,
    sets: setsByPrev.get(String(w._id)) || [],
  }));

  const stats = computeWorkoutProgressStats(workout, currentSets, prevWithSets);
  const user = await User.findById(userId).lean();
  const language = user?.profile?.language || "en";
  const note = await generateProgressNoteText(stats, language, options);

  // If template fallback was used and user wants a non-English language, optionally translate preserving numbers.
  let finalText = note.text;
  let finalSource = note.source;
  if (note.source === "template" && language !== "en" && language !== "en-IN") {
    const tr = await translatePreservingNumbers(note.text, language, options);
    if (tr.translated) {
      finalText = tr.text;
      finalSource = `template+${tr.model}`;
    }
  }

  workout.progressStats = stats;
  workout.progressNote = {
    text: finalText,
    source: finalSource,
    language,
    updatedAt: new Date(),
  };

  return { progressStats: workout.progressStats, progressNote: workout.progressNote };
}

module.exports = {
  computeWorkoutProgressStats,
  extractAllowedNumbers,
  validateAiProgressNote,
  buildTemplateProgressNote,
  generateProgressNoteText,
  computeAndAttachWorkoutProgress,
};
