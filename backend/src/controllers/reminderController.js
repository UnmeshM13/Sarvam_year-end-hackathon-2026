const crypto = require("crypto");
const { z } = require("zod");
const User = require("../models/User");
const Workout = require("../models/Workout");
const ReminderLog = require("../models/ReminderLog");
const {
  getVoiceAgentAccessStatus,
  findMostRecentMissedPlannedDay,
  canPlaceMissedWorkoutCall,
  processVoiceCallTranscript,
} = require("../services/reminderService");

const updateSettingsSchema = z.object({
  inAppRemindersEnabled: z.boolean().optional(),
  voiceCallsEnabled: z.boolean().optional(),
});

const requestOtpSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Use E.164 phone format (e.g. +919876543210)"),
});

const verifyOtpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});

const voiceWebhookSchema = z.object({
  transcript: z.string().max(500).default(""),
});

function hashOtp(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

async function evaluateUserReminders(user, now = new Date()) {
  const workouts = await Workout.find({ userId: user._id, status: "done" })
    .sort({ completedAt: -1, createdAt: -1 })
    .limit(60)
    .lean();

  const recentLogs = await ReminderLog.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  const missedCheck = findMostRecentMissedPlannedDay({
    profile: user.profile || {},
    workouts,
    now,
  });

  const voiceAgentStatus = getVoiceAgentAccessStatus();

  if (
    missedCheck.missed &&
    user.profile?.callSettings?.inAppRemindersEnabled !== false
  ) {
    const alreadyLogged = recentLogs.some(
      (l) => l.missedDateKey === missedCheck.missedDateKey
    );

    if (!alreadyLogged) {
      const callCheck = canPlaceMissedWorkoutCall({
        user,
        recentLogs,
        missedCheck,
        now,
        voiceAgentStatus,
      });

      if (callCheck.eligible) {
        // Outbound Sarvam Voice Agent call (when provisioned)
        let callId = null;
        try {
          const resp = await fetch(process.env.SARVAM_VOICE_AGENT_API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "api-subscription-key": process.env.SARVAM_API_KEY || "",
            },
            body: JSON.stringify({
              agentId: process.env.SARVAM_VOICE_AGENT_ID,
              to: user.profile.callSettings.phoneNumber,
              language: user.profile.language || "en",
              openingMessage:
                "Hi! Checking in from Gym Buddy — want to try a quick 10-minute session today? Say 'stop calling' anytime to turn off calls.",
            }),
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            callId = data.callId || data.id || "sarvam-call";
          }
        } catch {
          callId = null;
        }

        const created = await ReminderLog.create({
          userId: user._id,
          missedDateKey: missedCheck.missedDateKey,
          localDateKey: missedCheck.todayKey,
          channel: callId ? "voice_call" : "in_app",
          status: callId ? "called" : "fallback_in_app",
          sarvamCallId: callId,
          reason: callId ? "eligible" : "call_request_failed_fallback",
          message:
            "Missed your planned workout yesterday — no stress! Want to do a gentle 10-minute session today?",
        });
        recentLogs.unshift(created.toObject ? created.toObject() : created);
      } else {
        const created = await ReminderLog.create({
          userId: user._id,
          missedDateKey: missedCheck.missedDateKey,
          localDateKey: missedCheck.todayKey,
          channel: "in_app",
          status: "pending",
          reason: callCheck.reason,
          message:
            "Missed your planned workout yesterday — no stress! Want to do a gentle 10-minute session today?",
        });
        recentLogs.unshift(created.toObject ? created.toObject() : created);
      }
    }
  }

  const activeInAppReminders = recentLogs.filter(
    (l) =>
      (l.status === "pending" || l.status === "fallback_in_app") &&
      l.channel === "in_app"
  );

  return {
    voiceAgentStatus,
    callSettings: {
      inAppRemindersEnabled: user.profile?.callSettings?.inAppRemindersEnabled !== false,
      voiceCallsEnabled: Boolean(user.profile?.callSettings?.voiceCallsEnabled),
      phoneNumber: user.profile?.callSettings?.phoneNumber || null,
      phoneVerified: Boolean(user.profile?.callSettings?.phoneVerified),
    },
    activeInAppReminders,
    recentLogs: recentLogs.slice(0, 10),
  };
}

async function getReminders(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Account not found" });
    const data = await evaluateUserReminders(user);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}

async function updateReminderSettings(req, res, next) {
  try {
    const parsed = updateSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid reminder settings" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });

    if (!user.profile.callSettings) user.profile.callSettings = {};

    if (parsed.data.voiceCallsEnabled === true && !user.profile.callSettings.phoneVerified) {
      return res.status(400).json({
        error: "Verify your phone number before opting in to missed-workout calls.",
      });
    }

    if (parsed.data.inAppRemindersEnabled !== undefined) {
      user.profile.callSettings.inAppRemindersEnabled = parsed.data.inAppRemindersEnabled;
    }
    if (parsed.data.voiceCallsEnabled !== undefined) {
      user.profile.callSettings.voiceCallsEnabled = parsed.data.voiceCallsEnabled;
    }

    await user.save();
    return res.status(200).json({
      ok: true,
      callSettings: {
        inAppRemindersEnabled: user.profile.callSettings.inAppRemindersEnabled !== false,
        voiceCallsEnabled: Boolean(user.profile.callSettings.voiceCallsEnabled),
        phoneNumber: user.profile.callSettings.phoneNumber || null,
        phoneVerified: Boolean(user.profile.callSettings.phoneVerified),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function dismissReminder(req, res, next) {
  try {
    const updated = await ReminderLog.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { status: "dismissed" } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Reminder not found" });
    return res.status(200).json({ ok: true, reminder: updated });
  } catch (err) {
    return next(err);
  }
}

async function requestPhoneOtp(req, res, next) {
  try {
    const parsed = requestOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid phone number" });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });

    const code = String(crypto.randomInt(100000, 999999));
    if (!user.profile.callSettings) user.profile.callSettings = {};
    user.profile.callSettings.phoneNumber = parsed.data.phoneNumber;
    user.profile.callSettings.phoneVerified = false;
    user.profile.callSettings.voiceCallsEnabled = false;
    user.profile.callSettings.otpCodeHash = hashOtp(code);
    user.profile.callSettings.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      ok: true,
      delivery: "in_app_demo_otp",
      note: "SMS OTP gateway is not configured on this hackathon server; use this verification code in-app.",
      demoOtp: process.env.NODE_ENV === "production" ? undefined : code,
    });
  } catch (err) {
    return next(err);
  }
}

async function verifyPhoneOtp(req, res, next) {
  try {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Enter a valid 6-digit code" });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });

    const cs = user.profile?.callSettings;
    if (!cs?.otpCodeHash || !cs?.otpExpiresAt || new Date(cs.otpExpiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: "Verification code expired. Request a new code." });
    }
    if (hashOtp(parsed.data.code) !== cs.otpCodeHash) {
      return res.status(400).json({ error: "Incorrect verification code." });
    }

    cs.phoneVerified = true;
    cs.otpCodeHash = null;
    cs.otpExpiresAt = null;
    await user.save();

    return res.status(200).json({
      ok: true,
      phoneVerified: true,
      phoneNumber: cs.phoneNumber,
    });
  } catch (err) {
    return next(err);
  }
}

async function handleVoiceWebhook(req, res, next) {
  try {
    const parsed = voiceWebhookSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid webhook payload" });

    const outcome = processVoiceCallTranscript(parsed.data.transcript);
    if (outcome.disableCalls) {
      const user = await User.findById(req.user.id);
      if (user) {
        if (!user.profile.callSettings) user.profile.callSettings = {};
        user.profile.callSettings.voiceCallsEnabled = false;
        await user.save();
      }
    }

    if (outcome.action === "safety_stop") {
      await ReminderLog.create({
        userId: req.user.id,
        missedDateKey: new Date().toISOString().slice(0, 10),
        localDateKey: new Date().toISOString().slice(0, 10),
        channel: "voice_call",
        status: "safety_stop",
        reason: outcome.safety?.reason || "pain_reported_on_call",
        message: outcome.speak,
      });
    }

    return res.status(200).json(outcome);
  } catch (err) {
    return next(err);
  }
}

/**
 * Sleep-safe sweep endpoint for external cron / Render Cron Job.
 * Evaluates all users with in-app reminders or opted-in voice calls.
 */
async function runReminderSweep(req, res, next) {
  try {
    const configuredSecret = process.env.REMINDER_CRON_SECRET;
    if (configuredSecret && req.headers["x-cron-secret"] !== configuredSecret) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const users = await User.find({ "profile.isAdult": true }).limit(200).lean();
    let processed = 0;
    for (const u of users) {
      await evaluateUserReminders(u);
      processed += 1;
    }

    return res.status(200).json({ ok: true, processed });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReminders,
  updateReminderSettings,
  dismissReminder,
  requestPhoneOtp,
  verifyPhoneOtp,
  handleVoiceWebhook,
  runReminderSweep,
};
