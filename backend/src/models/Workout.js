const mongoose = require("mongoose");

const equipmentUnavailableSchema = new mongoose.Schema(
  {
    equipment: { type: String, required: true, trim: true, lowercase: true },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const workoutSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    minutesAvailable: {
      type: Number,
      required: true,
      min: 1,
      max: 180,
    },
    mode: {
      type: String,
      enum: ["gym", "home"],
      default: "gym",
    },
    plan: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: String,
      enum: ["planned", "active", "paused", "abandoned", "done", "stopped"],
      default: "planned",
      required: true,
    },
    currentExerciseId: {
      type: String,
      default: null,
    },
    exerciseState: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    restEndsAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    dateKey: {
      type: String,
      default: null,
    },
    addedManually: {
      type: Boolean,
      default: false,
    },
    stoppedReason: {
      type: String,
      default: null,
    },
    equipmentUnavailable: {
      type: [equipmentUnavailableSchema],
      default: [],
    },
    progressStats: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    progressNote: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    journal: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

workoutSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Workout", workoutSchema);
