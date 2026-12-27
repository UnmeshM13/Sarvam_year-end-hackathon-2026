const mongoose = require("mongoose");

const reminderLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    missedDateKey: {
      type: String,
      required: true,
    },
    localDateKey: {
      type: String,
      required: true,
    },
    channel: {
      type: String,
      enum: ["in_app", "voice_call"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "dismissed", "called", "fallback_in_app", "safety_stop"],
      default: "pending",
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    reason: {
      type: String,
      default: null,
    },
    sarvamCallId: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

reminderLogSchema.index({ userId: 1, missedDateKey: 1 });
reminderLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("ReminderLog", reminderLogSchema);
