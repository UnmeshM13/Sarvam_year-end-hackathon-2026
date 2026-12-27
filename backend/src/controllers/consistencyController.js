const User = require("../models/User");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const {
  computeConsistencySummary,
  computeCalendarMonth,
} = require("../services/consistencyService");

async function getConsistency(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    const workouts = await Workout.find({
      userId: req.user.id,
      status: "done",
    })
      .sort({ completedAt: -1, createdAt: -1 })
      .limit(120)
      .lean();

    const summary = computeConsistencySummary({
      profile: user.profile || {},
      workouts,
    });

    return res.status(200).json(summary);
  } catch (err) {
    return next(err);
  }
}

async function getCalendar(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    const month = typeof req.query.month === "string" ? req.query.month.trim() : undefined;
    const [workouts, setLogs] = await Promise.all([
      Workout.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(180).lean(),
      SetLog.find({ userId: req.user.id }).sort({ createdAt: 1 }).limit(1000).lean(),
    ]);

    const calendar = computeCalendarMonth({
      user,
      workouts,
      setLogs,
      month,
    });

    return res.status(200).json(calendar);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getConsistency,
  getCalendar,
};
