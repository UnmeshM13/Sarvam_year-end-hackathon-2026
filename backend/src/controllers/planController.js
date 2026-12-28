const fs = require("fs");
const path = require("path");
const { z } = require("zod");
const User = require("../models/User");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const Exercise = require("../models/Exercise");
const { checkSafety } = require("../safety/rules");
const { buildWorkoutPlan, findSwaps } = require("../planner/planner");
const { buildProgressionSummary } = require("../progression/engine");
const { chatCompletion } = require("../services/sarvam/client");

const planRequestSchema = z.object({
  minutesAvailable: z.number().int().min(10).max(180),
  mode: z.enum(["gym", "home"]).optional(),
  painNote: z.string().max(600).optional().default(""),
  equipment: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).optional(),
  unavailableEquipment: z
    .array(
      z.union([
        z.string().trim().toLowerCase().min(1).max(40),
        z.object({
          equipment: z.string().trim().toLowerCase().min(1).max(40),
          expiresAt: z.string().optional(),
        }),
      ])
    )
    .max(20)
    .optional(),
  goal: z.enum(["fat_loss", "recomposition", "muscle", "strength", "fitness", "general"]).optional(),
  dietPref: z.enum(["veg", "non_veg", "eggetarian", "vegan", "any"]).optional(),
  save: z.boolean().optional().default(true),
});

const swapsRequestSchema = z.object({
  exerciseId: z.string().trim().min(1).max(80),
  equipment: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).optional(),
  unavailableEquipment: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).optional(),
  painNote: z.string().max(400).optional().default(""),
});

const aiNoteSchema = z.object({
  summary: z.string().min(1).max(280),
});

async function loadExerciseCatalog() {
  const fromDb = await Exercise.find().lean();
  if (fromDb.length > 0) return fromDb;

  const fallbackPath = path.resolve(__dirname, "../../data/exercises.json");
  return JSON.parse(fs.readFileSync(fallbackPath, "utf8"));
}

async function generatePlan(req, res, next) {
  try {
    const parsed = planRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid plan request",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    // 1. Offline safety rules run FIRST before anything else.
    const safety = checkSafety(parsed.data.painNote);
    if (safety.severity === "stop") {
      return res.status(200).json({
        safety,
        plan: null,
        workout: null,
      });
    }

    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(401).json({ error: "Account not found" });
    }

    // 2. Load real workout & set history for comeback mode (7+ days away) and adaptive progression
    const [recentWorkouts, recentSetLogs, exercises] = await Promise.all([
      Workout.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
      SetLog.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(500).lean(),
      loadExerciseCatalog(),
    ]);

    const lastCompleted = recentWorkouts
      .filter((w) => w.status === "done")
      .sort(
        (a, b) =>
          new Date(b.completedAt || b.updatedAt || b.createdAt).getTime() -
          new Date(a.completedAt || a.updatedAt || a.createdAt).getTime()
      )[0];

    let comebackDaysAway = 0;
    if (lastCompleted) {
      const refDate = lastCompleted.completedAt || lastCompleted.updatedAt || lastCompleted.createdAt;
      comebackDaysAway = (Date.now() - new Date(refDate).getTime()) / (1000 * 60 * 60 * 24);
    }

    const progressionByExercise = buildProgressionSummary({
      workouts: recentWorkouts,
      setLogs: recentSetLogs,
      exercises,
      daysSinceLastWorkout: comebackDaysAway,
      hasDiscomfortToday: (safety.affectedAreas || []).length > 0 || safety.severity === "modify",
    });

    const profile = user.profile || {};
    const activeMode = parsed.data.mode || profile.mode || "gym";
    const defaultEq =
      activeMode === "home"
        ? (profile.homeEquipment || ["bodyweight"])
        : (profile.equipment || ["bodyweight"]);
    const equipment = parsed.data.equipment || defaultEq;
    const goal = parsed.data.goal || profile.goal || "general";
    const dietPref = parsed.data.dietPref || profile.dietPref || "any";
    const hideCalories = Boolean(profile.hideCalories || safety.hideCalories);

    // Confirmed physio restrictions can only ADD restrictions, never remove or weaken safety rules.
    const confirmedPhysio = Array.isArray(profile.physioRestrictions)
      ? profile.physioRestrictions
      : [];
    const physioAreas = confirmedPhysio.map((r) => r.area).filter(Boolean);
    const mergedMildPainAreas = Array.from(new Set([...(safety.affectedAreas || []), ...physioAreas]));

    // 3. Deterministic code decides time, rest, sets, allowed exercises, and progression loads
    const plan = buildWorkoutPlan({
      exercises,
      minutesAvailable: parsed.data.minutesAvailable,
      mode: activeMode,
      equipment,
      unavailableEquipment: parsed.data.unavailableEquipment || [],
      goal,
      mildPainAreas: mergedMildPainAreas,
      comebackDaysAway,
      dietPref,
      hideCalories,
      progressionByExercise,
    });

    if (confirmedPhysio.length > 0) {
      const physioNotes = confirmedPhysio.map((r) => `Physio restriction: avoid ${r.movementToAvoid}.`);
      plan.modifications = Array.from(new Set([...(plan.modifications || []), ...physioNotes]));
    }

    // 4. Optional short Sarvam explanation validated with zod; falls back silently
    try {
      const aiResp = await chatCompletion({
        maxTokens: 600,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              'Write one encouraging 1-2 sentence workout summary in the requested language. Do not add exercises, weights, or calorie numbers. Reply ONLY JSON: {"summary":"..."}',
          },
          {
            role: "user",
            content: JSON.stringify({
              language: profile.language || "hinglish",
              mode: activeMode,
              minutes: plan.estimatedMinutes,
              exercises: plan.exercises.map((e) => e.name),
              comeback: plan.comebackMode,
            }),
          },
        ],
      });
      const raw = aiResp?.choices?.[0]?.message?.content || "";
      const match = /\{[\s\S]*\}/.exec(raw);
      if (match) {
        const checked = aiNoteSchema.safeParse(JSON.parse(match[0]));
        if (checked.success) {
          plan.coachNote = checked.data.summary;
          plan.source = "sarvam";
        }
      }
    } catch {
      // Template plan remains intact
    }

    const firstEx = plan.exercises[0]?.name;
    plan.speechText =
      plan.coachNote ||
      `${plan.estimatedMinutes} minute ${activeMode} workout ready with ${plan.exercises.length} exercises${firstEx ? `, starting with ${firstEx}` : ""}.`;

    let workout = null;
    if (parsed.data.save) {
      workout = await Workout.create({
        userId: req.user.id,
        minutesAvailable: parsed.data.minutesAvailable,
        mode: activeMode,
        plan,
        status: "active",
        currentExerciseId: plan.exercises[0]?.exerciseId || null,
        exerciseState: {},
        equipmentUnavailable: (parsed.data.unavailableEquipment || []).map((entry) =>
          typeof entry === "string"
            ? { equipment: entry, expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000) }
            : {
                equipment: entry.equipment,
                expiresAt: entry.expiresAt
                  ? new Date(entry.expiresAt)
                  : new Date(Date.now() + 2 * 60 * 60 * 1000),
              }
        ),
      });
    }

    return res.status(200).json({ safety, plan, workout });
  } catch (err) {
    return next(err);
  }
}

async function getSwaps(req, res, next) {
  try {
    const parsed = swapsRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid swap request" });
    }

    const safety = checkSafety(parsed.data.painNote);
    if (safety.severity === "stop") {
      return res.status(200).json({ safety, swaps: [] });
    }

    const user = await User.findById(req.user.id).lean();
    const exercises = await loadExerciseCatalog();

    let unavailable = parsed.data.unavailableEquipment || [];
    if (req.params.id) {
      const workout = await Workout.findOne({
        _id: req.params.id,
        userId: req.user.id,
      }).lean();
      if (!workout) {
        return res.status(404).json({ error: "Workout not found" });
      }
      if (unavailable.length === 0) {
        unavailable = workout.equipmentUnavailable || [];
      }
    }

    const swaps = findSwaps({
      exercises,
      targetSlug: parsed.data.exerciseId,
      equipment: parsed.data.equipment || user?.profile?.equipment || ["bodyweight"],
      unavailableEquipment: unavailable,
      mildPainAreas: safety.affectedAreas || [],
    });

    return res.status(200).json({ safety, swaps });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  generatePlan,
  getSwaps,
  loadExerciseCatalog,
};
