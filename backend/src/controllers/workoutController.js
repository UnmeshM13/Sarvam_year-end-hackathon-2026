const { z } = require("zod");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const User = require("../models/User");
const { evaluateSafetyWithPrism } = require("../safety/evaluate");
const { computeAndAttachWorkoutProgress } = require("../services/progressNoteService");
const { getLocalDateParts, getEditWindowStatus } = require("../services/consistencyService");

const createWorkoutSchema = z.object({
  minutesAvailable: z.number().int().min(1).max(180),
  mode: z.enum(["gym", "home"]).optional().default("gym"),
  plan: z.record(z.string(), z.unknown()).nullable().optional(),
  status: z.enum(["planned", "active", "paused"]).optional().default("active"),
  currentExerciseId: z.string().max(80).nullable().optional(),
});

const patchWorkoutSchema = z.object({
  status: z.enum(["planned", "active", "paused", "abandoned", "done", "stopped"]).optional(),
  currentExerciseId: z.string().max(80).nullable().optional(),
  exerciseState: z.record(z.string(), z.unknown()).optional(),
  restEndsAt: z.string().datetime().nullable().optional(),
  stoppedReason: z.string().max(240).nullable().optional(),
  markUnavailable: z.string().trim().toLowerCase().min(1).max(40).optional(),
  markAvailable: z.string().trim().toLowerCase().min(1).max(40).optional(),
});

const logSetSchema = z
  .object({
    exerciseId: z.string().trim().min(1).max(80),
    setNo: z.number().int().min(1).max(100),
    weightKg: z.number().min(0).max(1000),
    reps: z.number().int().min(1).max(500).optional(),
    durationSeconds: z.number().int().min(1).max(3600).optional(),
    rpe: z.number().min(1).max(10).optional(),
    rir: z.number().int().min(0).max(10).optional(),
    restSecondsActual: z.number().min(0).max(3600).optional(),
    clientEventId: z.string().trim().min(4).max(120),
    note: z.string().max(400).optional(),
    addedManually: z.boolean().optional(),
    isOfflineSync: z.boolean().optional(),
    loggedAt: z.string().datetime().optional(),
  })
  .refine((d) => d.reps !== undefined || d.durationSeconds !== undefined, {
    message: "Either reps or durationSeconds is required",
  });

const STALE_SESSION_MS = 12 * 60 * 60 * 1000;

async function getActiveWorkout(req, res, next) {
  try {
    const candidates = await Workout.find({
      userId: req.user.id,
      status: { $in: ["active", "paused"] },
    })
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(10);

    const now = Date.now();
    let activeWorkout = null;
    let abandonedCount = 0;

    for (const w of candidates) {
      const lastTouched = new Date(w.updatedAt || w.createdAt || now).getTime();
      if (now - lastTouched >= STALE_SESSION_MS) {
        w.status = "abandoned";
        w.restEndsAt = null;
        await w.save();
        abandonedCount += 1;
      } else if (!activeWorkout) {
        activeWorkout = w;
      }
    }

    if (!activeWorkout) {
      return res.status(200).json({ workout: null, abandonedCount });
    }

    const sets = await SetLog.find({
      userId: req.user.id,
      workoutId: activeWorkout._id,
    })
      .sort({ createdAt: 1 })
      .lean();

    const obj = typeof activeWorkout.toObject === "function"
      ? activeWorkout.toObject()
      : activeWorkout;

    return res.status(200).json({
      workout: { ...obj, sets },
      abandonedCount,
    });
  } catch (err) {
    return next(err);
  }
}

async function listWorkouts(req, res, next) {
  try {
    const workouts = await Workout.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const workoutIds = workouts.map((w) => w._id);
    const setLogs = await SetLog.find({
      userId: req.user.id,
      workoutId: { $in: workoutIds },
    })
      .sort({ createdAt: 1 })
      .lean();

    const logsByWorkout = new Map();
    for (const log of setLogs) {
      const key = String(log.workoutId);
      if (!logsByWorkout.has(key)) logsByWorkout.set(key, []);
      logsByWorkout.get(key).push(log);
    }

    const result = workouts.map((w) => ({
      ...w,
      sets: logsByWorkout.get(String(w._id)) || [],
    }));

    return res.status(200).json({ workouts: result });
  } catch (err) {
    return next(err);
  }
}

async function getWorkoutById(req, res, next) {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user.id,
    }).lean();
    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }
    const sets = await SetLog.find({
      userId: req.user.id,
      workoutId: workout._id,
    })
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({ workout: { ...workout, sets } });
  } catch (err) {
    return next(err);
  }
}

async function createWorkout(req, res, next) {
  try {
    const parsed = createWorkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid workout data" });
    }

    const workout = await Workout.create({
      userId: req.user.id,
      minutesAvailable: parsed.data.minutesAvailable,
      mode: parsed.data.mode,
      plan: parsed.data.plan ?? null,
      status: parsed.data.status,
      currentExerciseId: parsed.data.currentExerciseId ?? null,
    });

    return res.status(201).json({ workout });
  } catch (err) {
    return next(err);
  }
}

async function updateWorkout(req, res, next) {
  try {
    const parsed = patchWorkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid workout update" });
    }

    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    // Safety stop cannot be lifted by status changes
    if (workout.status === "stopped" && parsed.data.status && parsed.data.status !== "stopped") {
      return res.status(409).json({ error: "A safety-stopped workout cannot be resumed" });
    }

    if (parsed.data.status !== undefined) {
      if (parsed.data.status === "done") {
        const setCount = await SetLog.countDocuments({
          workoutId: workout._id,
          userId: req.user.id,
        });
        if (setCount === 0) {
          await Workout.findOneAndDelete({ _id: workout._id, userId: req.user.id });
          return res.status(200).json({
            discarded: true,
            workout: null,
            message: "Workout not logged because no sets were recorded",
          });
        }
        workout.status = "done";
        workout.completedAt = new Date();
        workout.equipmentUnavailable = [];
        await computeAndAttachWorkoutProgress(workout, req.user.id);
      } else {
        workout.status = parsed.data.status;
        if (parsed.data.status === "stopped") {
          workout.completedAt = new Date();
          workout.restEndsAt = null;
        }
      }
    }
    if (parsed.data.currentExerciseId !== undefined) {
      workout.currentExerciseId = parsed.data.currentExerciseId;
    }
    if (parsed.data.exerciseState !== undefined) {
      workout.exerciseState = parsed.data.exerciseState;
    }
    if (parsed.data.restEndsAt !== undefined) {
      workout.restEndsAt = parsed.data.restEndsAt ? new Date(parsed.data.restEndsAt) : null;
    }
    if (parsed.data.stoppedReason !== undefined) {
      workout.stoppedReason = parsed.data.stoppedReason;
    }

    if (parsed.data.markUnavailable) {
      const now = Date.now();
      const expiresAt = new Date(now + 2 * 60 * 60 * 1000);
      workout.equipmentUnavailable = workout.equipmentUnavailable.filter(
        (item) => item.equipment !== parsed.data.markUnavailable && new Date(item.expiresAt).getTime() > now
      );
      workout.equipmentUnavailable.push({
        equipment: parsed.data.markUnavailable,
        expiresAt,
      });
    }

    if (parsed.data.markAvailable) {
      workout.equipmentUnavailable = workout.equipmentUnavailable.filter(
        (item) => item.equipment !== parsed.data.markAvailable
      );
    }

    await workout.save();
    return res.status(200).json({ workout });
  } catch (err) {
    return next(err);
  }
}

async function addSetLog(req, res, next) {
  try {
    const parsed = logSetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid set data",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    // Verify ownership of the workout
    const workout = await Workout.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    // Server-clock edit window check (11:59 pm next day in user's timezone, or 48h offline sync)
    const user = await User.findById(req.user.id).lean();
    const timezone = user?.profile?.timezone || "Asia/Kolkata";
    const workoutDateKey =
      workout.dateKey ||
      getLocalDateParts(workout.completedAt || workout.createdAt || new Date(), timezone).dateKey;
    const win = getEditWindowStatus({
      dateKey: workoutDateKey,
      timezone,
      now: new Date(),
      isOfflineSync: Boolean(parsed.data.isOfflineSync),
      loggedAt: parsed.data.loggedAt || null,
    });
    if (!win.allowed) {
      return res.status(win.reason === "future_date" ? 400 : 403).json({ error: win.message });
    }

    if (parsed.data.note) {
      const safety = await evaluateSafetyWithPrism(parsed.data.note);
      if (safety.severity === "stop") {
        workout.status = "stopped";
        workout.stoppedReason = safety.reason;
        workout.completedAt = new Date();
        workout.restEndsAt = null;
        await workout.save();
        return res.status(200).json({ safety, workout, set: null });
      }
    }

    // Idempotency check using (userId, clientEventId)
    const existing = await SetLog.findOne({
      userId: req.user.id,
      clientEventId: parsed.data.clientEventId,
    }).lean();
    if (existing) {
      return res.status(200).json({ set: existing, duplicate: true });
    }

    const setLog = await SetLog.create({
      userId: req.user.id,
      workoutId: workout._id,
      exerciseId: parsed.data.exerciseId,
      setNo: parsed.data.setNo,
      weightKg: parsed.data.weightKg,
      reps: parsed.data.reps,
      durationSeconds: parsed.data.durationSeconds,
      rpe: parsed.data.rpe,
      rir: parsed.data.rir,
      restSecondsActual: parsed.data.restSecondsActual,
      clientEventId: parsed.data.clientEventId,
      addedManually: Boolean(parsed.data.addedManually),
    });

    if (workout.status === "done") {
      await computeAndAttachWorkoutProgress(workout, req.user.id);
      await workout.save();
    }

    return res.status(201).json({ set: setLog, duplicate: false });
  } catch (err) {
    if (err && err.code === 11000) {
      const existing = await SetLog.findOne({
        userId: req.user.id,
        clientEventId: req.body?.clientEventId,
      }).lean();
      return res.status(200).json({ set: existing, duplicate: true });
    }
    return next(err);
  }
}

const patchSetSchema = z.object({
  weightKg: z.number().min(0).max(1000).optional(),
  reps: z.number().int().min(1).max(500).optional(),
  durationSeconds: z.number().int().min(1).max(3600).optional(),
  rpe: z.number().min(1).max(10).nullable().optional(),
  rir: z.number().int().min(0).max(10).nullable().optional(),
});

async function updateSetLog(req, res, next) {
  try {
    const parsed = patchSetSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid set update",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const existingWorkout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existingWorkout) {
      return res.status(404).json({ error: "Workout not found" });
    }
    const user = await User.findById(req.user.id).lean();
    const timezone = user?.profile?.timezone || "Asia/Kolkata";
    const workoutDateKey =
      existingWorkout.dateKey ||
      getLocalDateParts(
        existingWorkout.completedAt || existingWorkout.createdAt || new Date(),
        timezone
      ).dateKey;
    const win = getEditWindowStatus({ dateKey: workoutDateKey, timezone, now: new Date() });
    if (!win.allowed) {
      return res.status(win.reason === "future_date" ? 400 : 403).json({ error: win.message });
    }

    const update = {};
    if (parsed.data.weightKg !== undefined) update.weightKg = parsed.data.weightKg;
    if (parsed.data.reps !== undefined) update.reps = parsed.data.reps;
    if (parsed.data.durationSeconds !== undefined) update.durationSeconds = parsed.data.durationSeconds;
    if (parsed.data.rpe !== undefined) update.rpe = parsed.data.rpe === null ? undefined : parsed.data.rpe;
    if (parsed.data.rir !== undefined) update.rir = parsed.data.rir === null ? undefined : parsed.data.rir;

    const unset = {};
    if (parsed.data.rpe === null) unset.rpe = "";
    if (parsed.data.rir === null) unset.rir = "";

    const mongoUpdate = {};
    if (Object.keys(update).length > 0) mongoUpdate.$set = update;
    if (Object.keys(unset).length > 0) mongoUpdate.$unset = unset;

    const setLog = await SetLog.findOneAndUpdate(
      {
        _id: req.params.setId,
        workoutId: req.params.id,
        userId: req.user.id,
      },
      mongoUpdate,
      { new: true, runValidators: true }
    );

    if (!setLog) {
      return res.status(404).json({ error: "Set not found" });
    }

    const workout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (workout && workout.status === "done") {
      await computeAndAttachWorkoutProgress(workout, req.user.id);
      await workout.save();
    }

    return res.status(200).json({ set: setLog, workout: workout || undefined });
  } catch (err) {
    return next(err);
  }
}

async function deleteSetLog(req, res, next) {
  try {
    const existingWorkout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existingWorkout) {
      return res.status(404).json({ error: "Workout not found" });
    }
    const user = await User.findById(req.user.id).lean();
    const timezone = user?.profile?.timezone || "Asia/Kolkata";
    const workoutDateKey =
      existingWorkout.dateKey ||
      getLocalDateParts(
        existingWorkout.completedAt || existingWorkout.createdAt || new Date(),
        timezone
      ).dateKey;
    const win = getEditWindowStatus({ dateKey: workoutDateKey, timezone, now: new Date() });
    if (!win.allowed) {
      return res.status(win.reason === "future_date" ? 400 : 403).json({ error: win.message });
    }

    const deleted = await SetLog.findOneAndDelete({
      _id: req.params.setId,
      workoutId: req.params.id,
      userId: req.user.id,
    });
    if (!deleted) {
      return res.status(404).json({ error: "Set not found" });
    }

    const workout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (workout && workout.status === "done") {
      const remainingSets = await SetLog.countDocuments({
        workoutId: workout._id,
        userId: req.user.id,
      });
      if (remainingSets === 0) {
        await Workout.findOneAndDelete({ _id: workout._id, userId: req.user.id });
        return res.status(200).json({
          ok: true,
          deletedSetId: String(deleted._id),
          workoutDeleted: true,
          workout: undefined,
        });
      }
      await computeAndAttachWorkoutProgress(workout, req.user.id);
      await workout.save();
    }

    return res.status(200).json({
      ok: true,
      deletedSetId: String(deleted._id),
      workoutDeleted: false,
      workout: workout || undefined,
    });
  } catch (err) {
    return next(err);
  }
}

const manualWorkoutSchema = z
  .object({
    dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
    mode: z.enum(["gym", "home"]).optional().default("gym"),
    minutesAvailable: z.number().int().min(5).max(180).optional().default(20),
    exerciseId: z.string().trim().min(1).max(80),
    weightKg: z.number().min(0).max(1000).default(0),
    reps: z.number().int().min(1).max(500).optional(),
    durationSeconds: z.number().int().min(1).max(3600).optional(),
    clientEventId: z.string().trim().min(4).max(120),
  })
  .refine((d) => d.reps !== undefined || d.durationSeconds !== undefined, {
    message: "Either reps or durationSeconds is required",
  });

async function addManualWorkout(req, res, next) {
  try {
    const parsed = manualWorkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid manual workout input",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Account not found" });

    const timezone = user.profile?.timezone || "Asia/Kolkata";
    const win = getEditWindowStatus({
      dateKey: parsed.data.dateKey,
      timezone,
      now: new Date(),
    });
    if (!win.allowed) {
      return res.status(win.reason === "future_date" ? 400 : 403).json({ error: win.message });
    }

    // Duplicate prevention via clientEventId
    const dupSet = await SetLog.findOne({
      userId: req.user.id,
      clientEventId: parsed.data.clientEventId,
    }).lean();
    if (dupSet) {
      return res.status(200).json({ duplicate: true, set: dupSet });
    }

    const completedAt = new Date(`${parsed.data.dateKey}T12:00:00Z`);
    const workout = await Workout.create({
      userId: req.user.id,
      mode: parsed.data.mode,
      minutesAvailable: parsed.data.minutesAvailable,
      status: "done",
      dateKey: parsed.data.dateKey,
      completedAt,
      addedManually: true,
      plan: {
        mode: parsed.data.mode,
        title: `${parsed.data.mode === "home" ? "Home" : "Gym"} Manual Entry`,
        exercises: [{ exerciseId: parsed.data.exerciseId, name: parsed.data.exerciseId, sets: 1 }],
      },
    });

    let setLog;
    try {
      setLog = await SetLog.create({
        userId: req.user.id,
        workoutId: workout._id,
        exerciseId: parsed.data.exerciseId,
        setNo: 1,
        weightKg: parsed.data.weightKg,
        reps: parsed.data.reps,
        durationSeconds: parsed.data.durationSeconds,
        clientEventId: parsed.data.clientEventId,
        addedManually: true,
      });

      await computeAndAttachWorkoutProgress(workout, req.user.id);
      await workout.save();
    } catch (setErr) {
      await Workout.findOneAndDelete({ _id: workout._id, userId: req.user.id }).catch(() => {});
      throw setErr;
    }

    return res.status(201).json({
      workout,
      set: setLog,
      duplicate: false,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getActiveWorkout,
  listWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  addSetLog,
  updateSetLog,
  deleteSetLog,
  addManualWorkout,
};
