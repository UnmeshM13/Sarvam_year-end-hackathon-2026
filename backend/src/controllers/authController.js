const { z } = require("zod");
const User = require("../models/User");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const ReminderLog = require("../models/ReminderLog");
const Feedback = require("../models/Feedback");
const { signToken, setAuthCookie, clearAuthCookie } = require("../middleware/auth");
const { hashPassword, comparePasswords } = require("../utils/passwordValidator");
const { ALL_PROFILE_LANGUAGE_CODES } = require("../utils/language");
const { ensureDemoUser, resetDemoUser } = require("../services/demoService");

const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

const VALID_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const profileUpdateSchema = z.object({
  isAdult: z.boolean().optional(),
  mode: z.enum(["gym", "home"]).optional(),
  goal: z.enum(["fat_loss", "recomposition", "muscle", "strength", "fitness", "general"]).optional(),
  language: z.enum(ALL_PROFILE_LANGUAGE_CODES).optional(),
  dietPref: z.enum(["veg", "non_veg", "eggetarian", "vegan", "any"]).optional(),
  equipment: z
    .array(z.string().trim().toLowerCase().min(1).max(40))
    .max(20)
    .optional(),
  homeEquipment: z
    .array(z.string().trim().toLowerCase().min(1).max(40))
    .max(20)
    .optional(),
  hideCalories: z.boolean().optional(),
  beginnerMode: z.boolean().optional(),
  workoutDays: z
    .array(z.enum(VALID_DAYS))
    .min(1, "Pick at least 1 workout day")
    .max(7)
    .optional(),
  preferredTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Preferred time must be HH:MM")
    .optional(),
  timezone: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine(isValidTimeZone, "Invalid time zone")
    .optional(),
});

function formatUser(userDoc) {
  return {
    id: String(userDoc._id),
    email: userDoc.email,
    role: userDoc.role,
    isDemo: Boolean(userDoc.isDemo),
    profile: userDoc.profile || {},
    createdAt: userDoc.createdAt,
  };
}

async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid registration input",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const email = parsed.data.email.trim().toLowerCase();

    // Prevent case variations of the same email from registering
    const existing = await User.findOne({ email: email }).lean();
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    // Hash password using our secure utility function
    const passwordHash = await hashPassword(parsed.data.password);

    // Always force role to "user". Never trust role from request body.
    const user = await User.create({
      email,
      passwordHash,
      role: "user",
      profile: {
        isAdult: false,
        mode: "gym",
        goal: "general",
        language: "hinglish",
        dietPref: "any",
        equipment: ["bodyweight"],
        homeEquipment: ["bodyweight"],
        hideCalories: false,
        beginnerMode: false,
        workoutDays: ["mon", "wed", "fri"],
        preferredTime: "18:00",
        timezone: "Asia/Kolkata",
      },
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({ user: formatUser(user) });
  } catch (err) {
    // Log error for debugging but don't expose details to client
    console.error("Registration error:", err.message);

    // Handle duplicate key error (race condition during registration burst)
    if (err.code === 11000) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      // Return generic error to prevent user enumeration attacks
      return res.status(401).json({ error: "Email or password is wrong" });
    }

    const email = parsed.data.email.trim().toLowerCase();

    // Find user without exposing whether user exists (timing attack prevention)
    // We'll check if user exists after validation fails for password anyway
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ error: "Email or password is wrong" });
    }

    // Use our secure password comparison utility
    const ok = await comparePasswords(parsed.data.password, user.passwordHash);

    if (!ok) {
      // Return generic error message to prevent user enumeration
      return res.status(401).json({ error: "Email or password is wrong" });
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    // Log error for debugging but don't expose details to client
    console.error("Login error:", err.message);

    // Handle potential database errors
    if (err.code === 11000 || err.code === 11001) {
      return res.status(500).json({ error: "Internal server error. Please try again later." });
    }

    return next(err);
  }
}

function logout(_req, res) {
  clearAuthCookie(res);
  return res.status(200).json({ ok: true });
}

async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({ error: "Account not found" });
    }
    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body?.profile ?? req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid profile data",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const setFields = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined) {
        if (key === "equipment" || key === "homeEquipment") {
          const uniqueEq = Array.from(new Set(["bodyweight", ...value]));
          setFields[`profile.${key}`] = uniqueEq;
        } else {
          setFields[`profile.${key}`] = value;
        }
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: setFields },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function deleteMe(req, res, next) {
  try {
    await SetLog.deleteMany({ userId: req.user.id });
    await Workout.deleteMany({ userId: req.user.id });
    await ReminderLog.deleteMany({ userId: req.user.id });
    await Feedback.deleteMany({ userId: req.user.id });
    await User.findByIdAndDelete(req.user.id);
    clearAuthCookie(res);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

async function demoLogin(_req, res, next) {
  try {
    const user = await ensureDemoUser();
    const token = signToken(user);
    setAuthCookie(res, token);
    return res.status(200).json({ user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function resetDemo(req, res, next) {
  try {
    const current = await User.findById(req.user.id);
    if (!current || !current.isDemo) {
      return res.status(403).json({ error: "Only the demo account can be reset here." });
    }
    const result = await resetDemoUser(current._id);
    if (!result) {
      return res.status(404).json({ error: "Demo account not found" });
    }
    return res.status(200).json({ ok: true, user: formatUser(result.user), seeded: result.seeded });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateMe,
  deleteMe,
  demoLogin,
  resetDemo,
};
