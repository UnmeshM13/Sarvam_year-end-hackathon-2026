const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Supported languages from Sarvam STT and TTS
const SUPPORTED_LANGUAGES = [
  "auto", // Automatic language detection (default)
  "en-IN", // English (India) - matches current implementation
  "hi-IN", // Hindi (India)
  "bn-IN", // Bengali (India)
  "gu-IN", // Gujarati (India)
  "kn-IN", // Kannada (India)
  "ml-IN", // Malayalam (India)
  "mr-IN", // Marathi (India)
  "od-IN", // Odia (India)
  "pa-IN", // Punjabi (India)
  "ta-IN", // Tamil (India)
  "te-IN", // Telugu (India)
];

const SUPPORTED_VOICES = [
  "simran_en_customer", // English female
  "aparna_en_companion", // English female
  // Add more voices as needed from .env or API
];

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
      enum: SUPPORTED_LANGUAGES,
      default: "en-IN", // Default to English-India for compatibility
    },
    preferredVoice: {
      type: String,
      enum: SUPPORTED_VOICES,
      default: "simran_en_customer",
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
      // Default values are inherited from nested schema definitions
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

// Pre-save hook to validate password hash exists before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("passwordHash")) {
    return next();
  }

  const config = require("../config/env").getConfig();
  // Only apply if password was actually set (not during registration with hashed value)
  if (this.passwordHash && typeof this.passwordHash !== "string") {
    return next(new Error("Password hash must be a string"));
  }

  next();
});

// Method to verify password after loading from database
userSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    const result = await bcrypt.compare(candidatePassword, this.passwordHash);
    return result;
  } catch (err) {
    // Return false if hashing fails (e.g., invalid stored hash)
    console.error(`Password comparison error for ${this.email}:`, err.message);
    return false;
  }
};

module.exports = mongoose.model("User", userSchema);
