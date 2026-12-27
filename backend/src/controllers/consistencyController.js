const User = require("../models/User");
const Workout = require("../models/Workout");
const { computeConsistencySummary } = require("../services/consistencyService");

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

module.exports = {
  getConsistency,
};
