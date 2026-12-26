const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Supported languages: legacy short codes + Sarvam STT/TTS BCP-47 regional codes
const SUPPORTED_LANGUAGES = [
  "en",
  "hi",
  "hinglish",
  "auto",
  "en-IN",
  "hi-IN",
  "bn-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "od-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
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
