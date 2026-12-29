const { z } = require("zod");
const Feedback = require("../models/Feedback");

const feedbackSchema = z.object({
  text: z
    .string({ required_error: "Feedback text is required" })
    .trim()
    .min(1, "Feedback cannot be empty")
    .max(500, "Feedback must be 500 characters or fewer"),
});

async function submitFeedback(req, res, next) {
  try {
    if (req.user?.isDemo) {
      return res.status(403).json({ error: "Demo accounts cannot submit feedback." });
    }

    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid feedback",
      });
    }

    const doc = await Feedback.create({
      userId: req.user.id,
      text: parsed.data.text,
    });

    return res.status(201).json({ ok: true, id: doc._id });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitFeedback,
};
