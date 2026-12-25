const mongoose = require("mongoose");

const exerciseSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    muscles: {
      type: [String],
      required: true,
      default: [],
    },
    equipment: {
      type: [String],
      required: true,
      default: ["bodyweight"],
    },
    movement: {
      type: String,
      trim: true,
      default: "general",
    },
    compound: {
      type: Boolean,
      default: false,
    },
    restSeconds: {
      type: Number,
      required: true,
      min: 15,
      max: 300,
      default: 60,
    },
    cues: {
      type: [String],
      default: [],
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

module.exports = mongoose.model("Exercise", exerciseSchema);
