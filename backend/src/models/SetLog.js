const mongoose = require("mongoose");

const setLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    workoutId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workout",
      required: true,
    },
    exerciseId: {
      type: String,
      required: true,
      trim: true,
    },
    setNo: {
      type: Number,
      required: true,
      min: 1,
    },
    weightKg: {
      type: Number,
      required: true,
      min: 0,
    },
    reps: {
      type: Number,
      min: 1,
      default: undefined,
    },
    durationSeconds: {
      type: Number,
      min: 1,
      default: undefined,
    },
    rpe: {
      type: Number,
      min: 1,
      max: 10,
      default: undefined,
    },
    rir: {
      type: Number,
      min: 0,
      max: 10,
      default: undefined,
    },
    restSecondsActual: {
      type: Number,
      min: 0,
      default: undefined,
    },
    clientEventId: {
      type: String,
      required: true,
      trim: true,
    },
    addedManually: {
      type: Boolean,
      default: false,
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

setLogSchema.index({ userId: 1, clientEventId: 1 }, { unique: true });
setLogSchema.index({ userId: 1, exerciseId: 1, createdAt: -1 });
setLogSchema.index({ workoutId: 1 });

module.exports = mongoose.model("SetLog", setLogSchema);
