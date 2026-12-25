const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    isAdult: { type: Boolean, default: false },
    goal: {
      type: String,
      enum: ["strength", "muscle", "fat_loss", "fitness", "general"],
      default: "general",
    },
    language: {
      type: String,
      enum: ["en", "hi", "hinglish"],
      default: "hinglish",
    },
    dietPref: {
      type: String,
      enum: ["veg", "non_veg", "eggetarian", "vegan", "any"],
      default: "any",
    },
    equipment: {
      type: [String],
      default: ["bodyweight"],
    },
    hideCalories: { type: Boolean, default: false },
    beginnerMode: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
      required: true,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model("User", userSchema);
