const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const { ALL_PROFILE_LANGUAGE_CODES } = require("../utils/language");

const profileSchema = new mongoose.Schema(
  {
    isAdult: { type: Boolean, default: false },
    mode: {
      type: String,
      enum: ["gym", "home"],
      default: "gym",
    },
    goal: {
      type: String,
      enum: ["fat_loss", "recomposition", "muscle", "strength", "fitness", "general"],
      default: "general",
    },
    language: {
      type: String,
      enum: ALL_PROFILE_LANGUAGE_CODES,
      default: "hinglish",
    },
    preferredVoice: {
      type: String,
      trim: true,
      default: undefined,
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
    homeEquipment: {
      type: [String],
      default: ["bodyweight"],
    },
    hideCalories: { type: Boolean, default: false },
    beginnerMode: { type: Boolean, default: false },
    workoutDays: {
      type: [String],
      default: ["mon", "wed", "fri"],
    },
    preferredTime: {
      type: String,
      default: "18:00",
    },
    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },
    dietPlanPrefs: {
      monthlyBudgetInr: { type: Number, default: 3000 },
      city: { type: String, default: "" },
      allergies: { type: [String], default: [] },
      bodyWeightKg: { type: Number, default: null },
    },
    localFoodPrices: {
      type: Map,
      of: Number,
      default: () => ({}),
    },
    callSettings: {
      inAppRemindersEnabled: { type: Boolean, default: true },
      voiceCallsEnabled: { type: Boolean, default: false },
      phoneNumber: { type: String, default: null },
      phoneVerified: { type: Boolean, default: false },
      otpCodeHash: { type: String, default: null },
      otpExpiresAt: { type: Date, default: null },
    },
    physioRestrictions: {
      type: [
        {
          id: { type: String, required: true },
          area: { type: String, default: null },
          movementToAvoid: { type: String, required: true },
          confirmedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    weeklyCheckinOptIn: {
      type: Boolean,
      default: false,
    },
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
    isDemo: {
      type: Boolean,
      default: false,
    },
    profile: {
      type: profileSchema,
      default: () => ({}),
    },
    savedDietPlan: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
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

// Mongoose 9 async pre-save hook (do not use next() callback)
userSchema.pre("save", async function validatePasswordHash() {
  if (!this.isModified("passwordHash")) return;
  if (this.passwordHash && typeof this.passwordHash !== "string") {
    throw new Error("Password hash must be a string");
  }
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.passwordHash);
  } catch {
    return false;
  }
};

module.exports = mongoose.model("User", userSchema);
