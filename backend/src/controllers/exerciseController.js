const { z } = require("zod");
const Exercise = require("../models/Exercise");

const exerciseSchema = z.object({
  slug: z.string().trim().toLowerCase().min(2).max(80).regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  muscles: z.array(z.string().trim().toLowerCase().min(1).max(40)).min(1),
  equipment: z.array(z.string().trim().toLowerCase().min(1).max(40)).min(1),
  movement: z.string().trim().toLowerCase().min(1).max(40).optional().default("general"),
  compound: z.boolean().optional().default(false),
  restSeconds: z.number().int().min(15).max(300).optional().default(60),
  cues: z.array(z.string().trim().min(1).max(160)).max(6).optional().default([]),
});

async function listExercises(_req, res, next) {
  try {
    const exercises = await Exercise.find().sort({ name: 1 }).lean();
    return res.status(200).json({ exercises });
  } catch (err) {
    return next(err);
  }
}

async function createExercise(req, res, next) {
  try {
    const parsed = exerciseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid exercise data",
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const exercise = await Exercise.create(parsed.data);
    return res.status(201).json({ exercise });
  } catch (err) {
    return next(err);
  }
}

async function updateExercise(req, res, next) {
  try {
    const parsed = exerciseSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid exercise data",
        details: parsed.error.issues.map((i) => i.message),
      });
    }
    const exercise = await Exercise.findByIdAndUpdate(
      req.params.id,
      { $set: parsed.data },
      { new: true, runValidators: true }
    );
    if (!exercise) {
      return res.status(404).json({ error: "Exercise not found" });
    }
    return res.status(200).json({ exercise });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listExercises,
  createExercise,
  updateExercise,
};
