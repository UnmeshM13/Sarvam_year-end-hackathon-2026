const { PROGRESSION_CONFIG, roundToStep } = require("./config");

function getTargetRepRangeFromWorkout(workout, exerciseId, fallback) {
  const list = workout?.plan?.exercises;
  if (Array.isArray(list)) {
    const match = list.find((e) => e.exerciseId === exerciseId);
    if (
      match?.repRange &&
      Number.isFinite(match.repRange.min) &&
      Number.isFinite(match.repRange.max)
    ) {
      return { min: match.repRange.min, max: match.repRange.max };
    }
  }
  return fallback || PROGRESSION_CONFIG.defaultRepRange;
}

function workoutHadDiscomfort(workout) {
  if (!workout) return false;
  if (workout.status === "stopped") return true;
  if (workout.stoppedReason) return true;
  const mods = workout?.plan?.modifications;
  if (Array.isArray(mods) && mods.length > 0) return true;
  return false;
}

/**
 * Groups SetLog records into per-exercise session summaries sorted newest first.
 */
function groupSetsByExerciseSession(workouts = [], setLogs = [], defaultRepRange) {
  const workoutMap = new Map();
  for (const w of workouts) {
    workoutMap.set(String(w._id), w);
  }

  // Key: `${exerciseId}::${workoutId}`
  const bucketMap = new Map();

  for (const log of setLogs) {
    if (!log || !log.exerciseId || !log.workoutId) continue;
    const workoutId = String(log.workoutId);
    const workout = workoutMap.get(workoutId);
    const key = `${log.exerciseId}::${workoutId}`;

    if (!bucketMap.has(key)) {
      const refDate = workout?.completedAt || workout?.createdAt || log.createdAt || new Date();
      bucketMap.set(key, {
        exerciseId: log.exerciseId,
        workoutId,
        date: new Date(refDate),
        status: workout?.status || "done",
        hadDiscomfort: workoutHadDiscomfort(workout),
        targetRepRange: getTargetRepRangeFromWorkout(workout, log.exerciseId, defaultRepRange),
        sets: [],
      });
    }

    bucketMap.get(key).sets.push({
      setNo: Number(log.setNo) || 1,
      weightKg: Number(log.weightKg) || 0,
      reps: typeof log.reps === "number" ? Number(log.reps) : 0,
      durationSeconds: typeof log.durationSeconds === "number" ? Number(log.durationSeconds) : undefined,
      rpe: typeof log.rpe === "number" ? log.rpe : undefined,
      rir: typeof log.rir === "number" ? log.rir : undefined,
    });
  }

  const byExercise = new Map();
  for (const session of bucketMap.values()) {
    session.sets.sort((a, b) => a.setNo - b.setNo);
    const maxWeightKg = session.sets.reduce((m, s) => Math.max(m, s.weightKg), 0);
    const totalReps = session.sets.reduce((sum, s) => sum + s.reps, 0);
    const totalDurationSeconds = session.sets.reduce(
      (sum, s) => sum + (Number(s.durationSeconds) || 0),
      0
    );
    const durationSets = session.sets.filter((s) => typeof s.durationSeconds === "number");
    const avgDurationSeconds =
      durationSets.length > 0
        ? Math.round((totalDurationSeconds / durationSets.length) * 10) / 10
        : 0;
    const rirVals = session.sets.filter((s) => s.rir !== undefined).map((s) => s.rir);
    const rpeVals = session.sets.filter((s) => s.rpe !== undefined).map((s) => s.rpe);

    const summary = {
      ...session,
      maxWeightKg,
      totalReps,
      totalDurationSeconds,
      avgDurationSeconds,
      avgReps: session.sets.length > 0 ? Math.round((totalReps / session.sets.length) * 10) / 10 : 0,
      avgRir: rirVals.length > 0 ? Math.round((rirVals.reduce((a, b) => a + b, 0) / rirVals.length) * 10) / 10 : null,
      avgRpe: rpeVals.length > 0 ? Math.round((rpeVals.reduce((a, b) => a + b, 0) / rpeVals.length) * 10) / 10 : null,
    };

    if (!byExercise.has(session.exerciseId)) {
      byExercise.set(session.exerciseId, []);
    }
    byExercise.get(session.exerciseId).push(summary);
  }

  for (const list of byExercise.values()) {
    list.sort((a, b) => b.date.getTime() - a.date.getTime());
  }

  return byExercise;
}

/**
 * Pure progression recommendation engine.
 * Never increases load just for completing a workout.
 */
function evaluateExerciseProgression({
  sessions = [],
  targetRepRange,
  targetDurationRange,
  daysSinceLastWorkout = 0,
  isBodyweight = false,
  isTimed = false,
  hasDiscomfortToday = false,
  config = PROGRESSION_CONFIG,
}) {
  const step = config.weightStepKg;
  const durationRange = targetDurationRange || config.defaultDurationRange;
  const repRange = targetRepRange || sessions[0]?.targetRepRange || config.defaultRepRange;

  if (isTimed) {
    if (!Array.isArray(sessions) || sessions.length === 0) {
      return {
        action: "baseline",
        isTimed: true,
        lastWeightKg: null,
        suggestedWeightKg: 0,
        lastDurationSeconds: null,
        suggestedDurationSeconds: durationRange.min,
        targetDurationRange: durationRange,
        targetRepRange: null,
        reason: `No history yet — aim for ${durationRange.min}–${durationRange.max} seconds with steady form.`,
        sessionsAnalyzed: 0,
      };
    }

    const latest = sessions[0];
    const lastSec = Math.round(latest.avgDurationSeconds || 0);

    if (daysSinceLastWorkout >= config.comebackDaysThreshold) {
      const reducedSec = Math.max(10, Math.round((lastSec * config.deloadFactor) / 5) * 5);
      return {
        action: "reduce",
        isTimed: true,
        lastWeightKg: 0,
        suggestedWeightKg: 0,
        lastDurationSeconds: lastSec,
        suggestedDurationSeconds: reducedSec,
        targetDurationRange: durationRange,
        targetRepRange: null,
        reason: `Welcome back after ${Math.floor(daysSinceLastWorkout)} days — ease in with ${reducedSec}s holds today (down from ${lastSec}s).`,
        sessionsAnalyzed: sessions.length,
      };
    }

    if (hasDiscomfortToday) {
      return {
        action: "keep",
        isTimed: true,
        lastWeightKg: 0,
        suggestedWeightKg: 0,
        lastDurationSeconds: lastSec,
        suggestedDurationSeconds: lastSec,
        targetDurationRange: durationRange,
        targetRepRange: null,
        reason: `Holding at ${lastSec}s because discomfort was reported today.`,
        sessionsAnalyzed: sessions.length,
      };
    }

    const incWindow = sessions.slice(0, config.sessionsToIncrease);
    const hitTopTwice =
      incWindow.length >= config.sessionsToIncrease &&
      incWindow.every(
        (s) =>
          !s.hadDiscomfort &&
          s.sets.length > 0 &&
          s.sets.every((set) => (set.durationSeconds || 0) >= durationRange.max) &&
          s.sets.every((set) => set.rir === undefined || set.rir >= config.minRirToIncrease)
      );

    if (hitTopTwice) {
      const nextSec = Math.min(180, lastSec + config.durationStepSeconds);
      return {
        action: "increase",
        isTimed: true,
        lastWeightKg: 0,
        suggestedWeightKg: 0,
        lastDurationSeconds: lastSec,
        suggestedDurationSeconds: nextSec,
        targetDurationRange: durationRange,
        targetRepRange: null,
        reason: `You held ${durationRange.max}s+ across ${config.sessionsToIncrease} straight sessions — try ${nextSec}s per set.`,
        sessionsAnalyzed: sessions.length,
      };
    }

    return {
      action: "keep",
      isTimed: true,
      lastWeightKg: 0,
      suggestedWeightKg: 0,
      lastDurationSeconds: lastSec,
      suggestedDurationSeconds: Math.max(durationRange.min, lastSec),
      targetDurationRange: durationRange,
      targetRepRange: null,
      reason: `Stay at ${lastSec}s holds and build toward ${durationRange.max}s across ${config.sessionsToIncrease} straight sessions.`,
      sessionsAnalyzed: sessions.length,
    };
  }

  if (!Array.isArray(sessions) || sessions.length === 0) {
    return {
      action: "baseline",
      lastWeightKg: null,
      suggestedWeightKg: isBodyweight ? 0 : null,
      targetRepRange: repRange,
      reason: isBodyweight
        ? "No history yet — focus on clean, controlled reps."
        : "No history yet — pick a light weight you can control cleanly.",
      sessionsAnalyzed: 0,
    };
  }

  const latest = sessions[0];
  const lastWeightKg = latest.maxWeightKg;

  // Bodyweight exercises progress via reps/control rather than kg jumps
  if (isBodyweight && lastWeightKg === 0) {
    const incWindow = sessions.slice(0, config.sessionsToIncrease);
    const hitTopTwice =
      incWindow.length >= config.sessionsToIncrease &&
      incWindow.every(
        (s) =>
          !s.hadDiscomfort &&
          s.sets.length > 0 &&
          s.sets.every((set) => set.reps >= (s.targetRepRange?.max ?? repRange.max)) &&
          s.sets.every((set) => set.rir === undefined || set.rir >= config.minRirToIncrease)
      );

    return {
      action: hitTopTwice && !hasDiscomfortToday ? "increase" : "keep",
      lastWeightKg: 0,
      suggestedWeightKg: 0,
      targetRepRange: repRange,
      reason:
        daysSinceLastWorkout >= config.comebackDaysThreshold
          ? `Welcome back after ${Math.floor(daysSinceLastWorkout)} days — keep bodyweight reps easy today.`
          : hitTopTwice && !hasDiscomfortToday
            ? `You hit top reps in ${config.sessionsToIncrease} straight sessions with good control — try adding 1 rep per set.`
            : "Stay with bodyweight and build clean reps across every set.",
      sessionsAnalyzed: sessions.length,
    };
  }

  // 1. Comeback mode after 7+ days away
  if (daysSinceLastWorkout >= config.comebackDaysThreshold) {
    const reduced = roundToStep(lastWeightKg * config.deloadFactor, step);
    return {
      action: "reduce",
      lastWeightKg,
      suggestedWeightKg: reduced,
      targetRepRange: repRange,
      reason: `Welcome back after ${Math.floor(daysSinceLastWorkout)} days — lowered load ~10% (${lastWeightKg} kg → ${reduced} kg) to ease back in safely.`,
      sessionsAnalyzed: sessions.length,
    };
  }

  // 2. Discomfort reported today — hold load
  if (hasDiscomfortToday) {
    return {
      action: "keep",
      lastWeightKg,
      suggestedWeightKg: lastWeightKg,
      targetRepRange: repRange,
      reason: "Holding load steady because discomfort was reported today.",
      sessionsAnalyzed: sessions.length,
    };
  }

  // 3. Missed minimum reps in 2 consecutive sessions -> reduce ~10%
  const deloadWindow = sessions.slice(0, config.sessionsToDeload);
  const missedMinTwice =
    deloadWindow.length >= config.sessionsToDeload &&
    deloadWindow.every((s) => {
      const minReps = s.targetRepRange?.min ?? repRange.min;
      return s.sets.length > 0 && s.sets.some((set) => set.reps < minReps);
    });

  if (missedMinTwice) {
    const reduced = roundToStep(lastWeightKg * config.deloadFactor, step);
    return {
      action: "reduce",
      lastWeightKg,
      suggestedWeightKg: reduced,
      targetRepRange: repRange,
      reason: `Missed minimum reps in ${config.sessionsToDeload} straight sessions — lowered ~10% (${lastWeightKg} kg → ${reduced} kg) to rebuild clean form.`,
      sessionsAnalyzed: sessions.length,
    };
  }

  // 4. Hit top of rep range across ALL sets in 2 consecutive sessions, no discomfort, RIR >= 2 (if given)
  const incWindow = sessions.slice(0, config.sessionsToIncrease);
  if (incWindow.length >= config.sessionsToIncrease) {
    const hadAnyDiscomfort = incWindow.some((s) => s.hadDiscomfort);
    const allHitTop = incWindow.every((s) => {
      const maxReps = s.targetRepRange?.max ?? repRange.max;
      return s.sets.length > 0 && s.sets.every((set) => set.reps >= maxReps);
    });
    const rirOk = incWindow.every((s) =>
      s.sets.every((set) => set.rir === undefined || set.rir >= config.minRirToIncrease)
    );
    const sameOrHigherLoad = incWindow[0].maxWeightKg >= incWindow[1].maxWeightKg;

    if (!hadAnyDiscomfort && allHitTop && rirOk && sameOrHigherLoad) {
      const nextWeight = roundToStep(lastWeightKg + step, step);
      return {
        action: "increase",
        lastWeightKg,
        suggestedWeightKg: nextWeight,
        targetRepRange: repRange,
        reason: `Every set hit the top rep target in ${config.sessionsToIncrease} straight sessions with no discomfort — up ${step} kg (${lastWeightKg} kg → ${nextWeight} kg).`,
        sessionsAnalyzed: sessions.length,
      };
    }

    if (hadAnyDiscomfort) {
      return {
        action: "keep",
        lastWeightKg,
        suggestedWeightKg: lastWeightKg,
        targetRepRange: repRange,
        reason: "Keeping load steady because discomfort was logged in a recent session.",
        sessionsAnalyzed: sessions.length,
      };
    }

    if (allHitTop && !rirOk) {
      return {
        action: "keep",
        lastWeightKg,
        suggestedWeightKg: lastWeightKg,
        targetRepRange: repRange,
        reason: `Keeping ${lastWeightKg} kg — you hit the reps, but RIR was below ${config.minRirToIncrease} so build more control first.`,
        sessionsAnalyzed: sessions.length,
      };
    }
  }

  // 5. Default: keep current load
  const latestMaxReps = latest.targetRepRange?.max ?? repRange.max;
  const latestMinReps = latest.targetRepRange?.min ?? repRange.min;
  const latestMissedMin = latest.sets.some((set) => set.reps < latestMinReps);

  let reason = `Keeping ${lastWeightKg} kg until every set reaches ${latestMaxReps} reps in ${config.sessionsToIncrease} straight sessions.`;
  if (latestMissedMin) {
    reason = `Keeping ${lastWeightKg} kg — a set fell under ${latestMinReps} reps last time. Aim for steady reps before adding weight.`;
  } else if (latest.hadDiscomfort) {
    reason = `Keeping ${lastWeightKg} kg because discomfort was noted last session.`;
  } else if (
    latest.sets.every((set) => set.reps >= latestMaxReps) &&
    sessions.length < config.sessionsToIncrease
  ) {
    reason = `Strong session! Repeat ${latestMaxReps} reps on all sets once more before moving up ${step} kg.`;
  }

  return {
    action: "keep",
    lastWeightKg,
    suggestedWeightKg: lastWeightKg,
    targetRepRange: repRange,
    reason,
    sessionsAnalyzed: sessions.length,
  };
}

function buildProgressionSummary({
  workouts = [],
  setLogs = [],
  exercises = [],
  daysSinceLastWorkout = 0,
  hasDiscomfortToday = false,
  config = PROGRESSION_CONFIG,
}) {
  const exerciseMeta = new Map();
  for (const ex of exercises) {
    exerciseMeta.set(ex.slug, ex);
  }

  const byExercise = groupSetsByExerciseSession(workouts, setLogs, config.defaultRepRange);
  const summaryMap = {};

  for (const [exerciseId, sessions] of byExercise.entries()) {
    const meta = exerciseMeta.get(exerciseId);
    const eq = meta?.equipment || ["bodyweight"];
    const isBodyweight = eq.length === 1 && eq[0] === "bodyweight";
    const isTimed =
      meta?.movement === "core_brace" ||
      sessions.some((s) => s.sets.some((set) => typeof set.durationSeconds === "number" && set.durationSeconds > 0));

    const evaluation = evaluateExerciseProgression({
      sessions,
      targetRepRange: sessions[0]?.targetRepRange || config.defaultRepRange,
      targetDurationRange: config.defaultDurationRange,
      daysSinceLastWorkout,
      isBodyweight,
      isTimed,
      hasDiscomfortToday,
      config,
    });

    summaryMap[exerciseId] = {
      exerciseId,
      name: meta?.name || exerciseId,
      ...evaluation,
      history: sessions.slice(0, 8).reverse().map((s) => ({
        workoutId: s.workoutId,
        date: s.date.toISOString(),
        maxWeightKg: s.maxWeightKg,
        avgReps: s.avgReps,
        totalReps: s.totalReps,
        avgDurationSeconds: s.avgDurationSeconds,
        totalDurationSeconds: s.totalDurationSeconds,
        setsCount: s.sets.length,
        avgRpe: s.avgRpe,
        avgRir: s.avgRir,
        hadDiscomfort: s.hadDiscomfort,
      })),
    };
  }

  return summaryMap;
}

module.exports = {
  groupSetsByExerciseSession,
  evaluateExerciseProgression,
  buildProgressionSummary,
};
