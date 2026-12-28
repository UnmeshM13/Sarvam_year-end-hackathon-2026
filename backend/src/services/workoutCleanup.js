const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Deletes workouts with status === "done", 0 SetLog entries, and updatedAt older than 1 hour.
 * Never deletes stopped, active, paused, planned, or abandoned workouts.
 * Logs only the number deleted.
 */
async function cleanupEmptyDoneWorkouts({ now = new Date(), minAgeMs = ONE_HOUR_MS } = {}) {
  const cutoff = new Date(new Date(now).getTime() - minAgeMs);
  const candidates = await Workout.find({
    status: "done",
    updatedAt: { $lt: cutoff },
  })
    .select("_id")
    .lean();

  let deletedCount = 0;
  for (const w of candidates) {
    const setCount = await SetLog.countDocuments({ workoutId: w._id });
    if (setCount === 0) {
      const res = await Workout.deleteOne({ _id: w._id, status: "done" });
      if (res?.deletedCount) {
        deletedCount += res.deletedCount;
      }
    }
  }

  console.log(`Cleaned up ${deletedCount} empty finished workout(s).`);
  return { deletedCount };
}

function startEmptyWorkoutCleanupJob() {
  const run = () => {
    cleanupEmptyDoneWorkouts().catch((err) => {
      const safeName = err && err.name ? err.name : "Error";
      console.error(`Empty workout cleanup failed: ${safeName}`);
    });
  };

  // Run asynchronously in the background so startup and requests are never blocked.
  const initialTimer = setTimeout(run, 1000);
  if (typeof initialTimer.unref === "function") initialTimer.unref();

  const interval = setInterval(run, SIX_HOURS_MS);
  if (typeof interval.unref === "function") interval.unref();

  return () => {
    clearTimeout(initialTimer);
    clearInterval(interval);
  };
}

module.exports = {
  SIX_HOURS_MS,
  ONE_HOUR_MS,
  cleanupEmptyDoneWorkouts,
  startEmptyWorkoutCleanupJob,
};
