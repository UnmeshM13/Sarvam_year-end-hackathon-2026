const express = require("express");
const multer = require("multer");
const { requireAuth, requireRole, requireAdult } = require("../middleware/auth");
const { authLimiter, aiLimiter, demoResetLimiter, feedbackLimiter } = require("../middleware/rateLimit");
const { checkDbHealth } = require("../config/db");
const authController = require("../controllers/authController");
const exerciseController = require("../controllers/exerciseController");
const safetyController = require("../controllers/safetyController");
const planController = require("../controllers/planController");
const workoutController = require("../controllers/workoutController");
const voiceController = require("../controllers/voiceController");
const progressionController = require("../controllers/progressionController");
const scanController = require("../controllers/scanController");
const consistencyController = require("../controllers/consistencyController");
const dietController = require("../controllers/dietController");
const reminderController = require("../controllers/reminderController");
const journalController = require("../controllers/journalController");
const physioController = require("../controllers/physioController");
const checkinController = require("../controllers/checkinController");
const feedbackController = require("../controllers/feedbackController");

const router = express.Router();

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit; audio is never stored
    files: 1,
  },
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit; photos are never stored
    files: 1,
  },
});

const docUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit; physio notes are never stored
    files: 1,
  },
});

router.get("/health", async (_req, res) => {
  const db = await checkDbHealth();
  if (db.connected) {
    return res.status(200).json({
      status: "ok",
      server: "running",
      database: db.status,
    });
  }
  return res.status(503).json({
    status: "error",
    server: "running",
    database: db.status,
  });
});

// Auth routes
router.post("/auth/register", authLimiter, authController.register);
router.post("/auth/login", authLimiter, authController.login);
router.post("/auth/demo", authLimiter, authController.demoLogin);
router.post("/auth/demo/reset", requireAuth, requireRole("user", "admin"), demoResetLimiter, authController.resetDemo);
router.post("/auth/logout", requireAuth, requireRole("user", "admin"), authController.logout);

// Current user routes
router.get("/me", requireAuth, requireRole("user", "admin"), authController.getMe);
router.put("/me", requireAuth, requireRole("user", "admin"), authController.updateMe);
router.delete("/me", requireAuth, requireRole("user", "admin"), authController.deleteMe);

// Exercise catalog
router.get("/exercises", requireAuth, requireRole("user", "admin"), exerciseController.listExercises);
router.post("/admin/exercises", requireAuth, requireRole("admin"), exerciseController.createExercise);
router.put("/admin/exercises/:id", requireAuth, requireRole("admin"), exerciseController.updateExercise);

// Safety & planning
router.post("/safety", requireAuth, requireRole("user", "admin"), aiLimiter, safetyController.evaluateSafety);
router.post("/plan", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, planController.generatePlan);
router.post("/swaps", requireAuth, requireRole("user", "admin"), requireAdult, planController.getSwaps);
router.post("/explain", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, voiceController.handleExplain);

// Voice endpoints enabled for STT and TTS
router.post(
  "/stt",
  requireAuth,
  requireRole("user", "admin"),
  requireAdult,
  aiLimiter,
  audioUpload.single("audio"),
  voiceController.handleStt
);
router.post("/intent", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, voiceController.handleIntent);
router.post("/voice/start", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, voiceController.handleVoiceStart);
router.post("/tts", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, voiceController.handleTts);

// Equipment scan enabled for photo-based equipment detection
router.post(
  "/scan",
  requireAuth,
  requireRole("user", "admin"),
  requireAdult,
  aiLimiter,
  imageUpload.single("image"),
  scanController.handleScan
);

// Workouts & set logs (own data only)
router.get("/workouts/active", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.getActiveWorkout);
router.get("/workouts", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.listWorkouts);
router.post("/workouts", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.createWorkout);
router.post("/workouts/manual", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.addManualWorkout);
router.get("/workouts/:id", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.getWorkoutById);
router.patch("/workouts/:id", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.updateWorkout);
router.post("/workouts/:id/sets", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.addSetLog);
router.patch("/workouts/:id/sets/:setId", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.updateSetLog);
router.delete("/workouts/:id/sets/:setId", requireAuth, requireRole("user", "admin"), requireAdult, workoutController.deleteSetLog);
router.post("/workouts/:id/swaps", requireAuth, requireRole("user", "admin"), requireAdult, planController.getSwaps);
router.post("/workouts/:id/swaps/apply", requireAuth, requireRole("user", "admin"), requireAdult, planController.applySwap);

// Progression & exercise history (own data only)
router.get("/progression", requireAuth, requireRole("user", "admin"), requireAdult, progressionController.getUserProgression);
router.get("/progression/:exerciseId", requireAuth, requireRole("user", "admin"), requireAdult, progressionController.getExerciseProgression);
router.get("/consistency", requireAuth, requireRole("user", "admin"), requireAdult, consistencyController.getConsistency);
router.get("/consistency/calendar", requireAuth, requireRole("user", "admin"), requireAdult, consistencyController.getCalendar);

// Budget diet plan (adults only, user-private local prices)
router.get("/diet/foods", requireAuth, requireRole("user", "admin"), requireAdult, dietController.getDietFoods);
router.put("/diet/prices", requireAuth, requireRole("user", "admin"), requireAdult, dietController.updateLocalPrices);
router.post("/diet/plan", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, dietController.generateBudgetDietPlan);

// In-app reminders & opt-in missed-workout voice calls
router.get("/reminders", requireAuth, requireRole("user", "admin"), requireAdult, reminderController.getReminders);
router.put("/reminders/settings", requireAuth, requireRole("user", "admin"), requireAdult, reminderController.updateReminderSettings);
router.post("/reminders/:id/dismiss", requireAuth, requireRole("user", "admin"), requireAdult, reminderController.dismissReminder);
router.post("/reminders/phone/request-otp", requireAuth, requireRole("user", "admin"), requireAdult, authLimiter, reminderController.requestPhoneOtp);
router.post("/reminders/phone/verify-otp", requireAuth, requireRole("user", "admin"), requireAdult, authLimiter, reminderController.verifyPhoneOtp);
router.post("/reminders/voice-webhook", reminderController.handleVoiceWebhook);
router.post("/internal/reminders/sweep", reminderController.runReminderSweep);

// Dictate: post-workout journal (keeps Saaras for commands)
router.post(
  "/workouts/:id/journal/dictate",
  requireAuth,
  requireRole("user", "admin"),
  requireAdult,
  aiLimiter,
  audioUpload.single("audio"),
  journalController.dictateJournal
);
router.put("/workouts/:id/journal", requireAuth, requireRole("user", "admin"), requireAdult, journalController.saveJournal);

// Document AI: physio note extraction (in-memory only, explicit consent, additive restrictions)
router.get("/physio/restrictions", requireAuth, requireRole("user", "admin"), requireAdult, physioController.getPhysioRestrictions);
router.post(
  "/physio/extract",
  requireAuth,
  requireRole("user", "admin"),
  requireAdult,
  aiLimiter,
  docUpload.single("file"),
  physioController.extractPhysioNote
);
router.put("/physio/restrictions", requireAuth, requireRole("user", "admin"), requireAdult, physioController.confirmPhysioRestrictions);
router.delete("/physio/restrictions/:id", requireAuth, requireRole("user", "admin"), requireAdult, physioController.deletePhysioRestriction);

// Weekly check-in agent (Sarvam Managed Agents, opt-in, anonymized stats only)
router.get("/checkin/status", requireAuth, requireRole("user", "admin"), requireAdult, checkinController.getCheckinStatus);
router.put("/checkin/opt-in", requireAuth, requireRole("user", "admin"), requireAdult, checkinController.updateCheckinOptIn);
router.post("/checkin/weekly", requireAuth, requireRole("user", "admin"), requireAdult, aiLimiter, checkinController.runWeeklyCheckin);

// Beta feedback (write-only; no endpoint exposes feedback to users)
router.post("/feedback", requireAuth, requireRole("user", "admin"), feedbackLimiter, feedbackController.submitFeedback);

module.exports = router;
