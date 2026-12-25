const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const { loadExerciseCatalog } = require("./planController");
const { buildProgressionSummary } = require("../progression/engine");
const { PROGRESSION_CONFIG } = require("../progression/config");

function computeDaysSinceLastCompleted(workouts) {
  const done = workouts
    .filter((w) => w.status === "done")
    .sort(
      (a, b) =>
        new Date(b.completedAt || b.updatedAt || b.createdAt).getTime() -
        new Date(a.completedAt || a.updatedAt || a.createdAt).getTime()
    )[0];
  if (!done) return 0;
  const ref = done.completedAt || done.updatedAt || done.createdAt;
  return (Date.now() - new Date(ref).getTime()) / (1000 * 60 * 60 * 24);
}

async function getUserProgression(req, res, next) {
  try {
    const [workouts, setLogs, exercises] = await Promise.all([
      Workout.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
      SetLog.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(500).lean(),
      loadExerciseCatalog(),
    ]);

    const daysSinceLastWorkout = computeDaysSinceLastCompleted(workouts);
    const summaryMap = buildProgressionSummary({
      workouts,
      setLogs,
      exercises,
      daysSinceLastWorkout,
    });

    return res.status(200).json({
      config: {
        weightStepKg: PROGRESSION_CONFIG.weightStepKg,
        sessionsToIncrease: PROGRESSION_CONFIG.sessionsToIncrease,
        minRirToIncrease: PROGRESSION_CONFIG.minRirToIncrease,
        comebackDaysThreshold: PROGRESSION_CONFIG.comebackDaysThreshold,
      },
      daysSinceLastWorkout: Math.floor(daysSinceLastWorkout),
      comebackMode: daysSinceLastWorkout >= PROGRESSION_CONFIG.comebackDaysThreshold,
      exercises: Object.values(summaryMap),
      disclaimer: "RPE and RIR are personal estimates, not medical measurements.",
    });
  } catch (err) {
    return next(err);
  }
}

async function getExerciseProgression(req, res, next) {
  try {
    const exerciseId = String(req.params.exerciseId || "").trim().toLowerCase();
    if (!exerciseId) {
      return res.status(400).json({ error: "Exercise ID is required" });
    }

    const [workouts, setLogs, exercises] = await Promise.all([
      Workout.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean(),
      SetLog.find({ userId: req.user.id, exerciseId }).sort({ createdAt: -1 }).limit(200).lean(),
      loadExerciseCatalog(),
    ]);

    const daysSinceLastWorkout = computeDaysSinceLastCompleted(workouts);
    const summaryMap = buildProgressionSummary({
      workouts,
      setLogs,
      exercises,
      daysSinceLastWorkout,
    });

    const entry = summaryMap[exerciseId];
    if (!entry) {
      const meta = exercises.find((e) => e.slug === exerciseId);
      return res.status(200).json({
        exerciseId,
        name: meta?.name || exerciseId,
        action: "baseline",
        lastWeightKg: null,
        suggestedWeightKg: null,
        reason: "No history yet — pick a light weight you can control cleanly.",
        sessionsAnalyzed: 0,
        history: [],
        disclaimer: "RPE and RIR are personal estimates, not medical measurements.",
      });
    }

    return res.status(200).json({
      ...entry,
      disclaimer: "RPE and RIR are personal estimates, not medical measurements.",
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getUserProgression,
  getExerciseProgression,
  computeDaysSinceLastCompleted,
};
