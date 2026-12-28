const crypto = require("crypto");
const { z } = require("zod");
const User = require("../models/User");
const Workout = require("../models/Workout");
const ReminderLog = require("../models/ReminderLog");
const {
  OUTBOUND_CALLS_COMING_SOON,
  COMING_SOON_MESSAGE,
  getAllowlist,
  getOutboundConfig,
  getVoiceAgentAccessStatus,
  findMostRecentMissedPlannedDay,
  canPlaceMissedWorkoutCall,
  buildOutboundPayload,
  extractWebhookTranscript,
  safeEqualString,
  verifySarvamWebhookSignature,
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
  interaction_id: z.string().max(200).optional(),
  attempt_id: z.string().max(200).optional(),
  sarvamCallId: z.string().max(200).optional(),
  transcript: z.string().max(4000).optional(),
  interaction_transcript: z
    .array(
      z.object({
        role: z.string().max(40).optional(),
        en_text: z.string().max(2000).nullable().optional(),
        indic_text: z.string().max(2000).nullable().optional(),
      })
    )
    .nullable()
    .optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
});

function hashOtp(code) {
  return crypto.createHash("sha256").update(String(code)).digest("hex");
}

async function evaluateUserReminders(user, now = new Date(), { fetchFn = fetch } = {}) {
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
  const inAppSetting = user.profile?.callSettings?.inAppRemindersEnabled !== false;
  // Users who previously opted into calls automatically receive in-app reminders (no DB migration needed).
  const inAppEnabled =
    inAppSetting || (OUTBOUND_CALLS_COMING_SOON && Boolean(user.profile?.callSettings?.voiceCallsEnabled));

  if (missedCheck.missed) {
    const alreadyRemindedInApp = recentLogs.some(
      (l) => l.missedDateKey === missedCheck.missedDateKey && l.channel === "in_app"
    );
    const alreadyCalledForDate = recentLogs.some(
      (l) =>
        l.missedDateKey === missedCheck.missedDateKey &&
        l.channel === "voice_call" &&
        l.status === "called"
    );

    // 1. Voice calls run independently of inAppRemindersEnabled.
    let placedCall = false;
    let callCheck = { eligible: false, reason: "already_called_for_missed_date" };

    if (!alreadyCalledForDate) {
      callCheck = canPlaceMissedWorkoutCall({
        user,
        recentLogs,
        missedCheck,
        now,
        voiceAgentStatus,
      });

      if (callCheck.eligible) {
        const outboundCfg = getOutboundConfig();
        let attemptId = null;
        try {
          const resp = await fetchFn(outboundCfg.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": outboundCfg.apiKey,
            },
            body: JSON.stringify(buildOutboundPayload(user, outboundCfg)),
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            attemptId = data.attempt_id || null;
            if (!attemptId) {
              console.error("Sarvam outbound call succeeded without attempt_id");
            }
          } else {
            // Log ONLY the HTTP status, never the API key or phone number.
            console.error(`Sarvam outbound call failed with HTTP ${resp.status}`);
          }
        } catch (err) {
          const safeName = err && err.name ? err.name : "Error";
          console.error(`Sarvam outbound call request error (${safeName})`);
        }

        if (attemptId) {
          placedCall = true;
          const created = await ReminderLog.create({
            userId: user._id,
            missedDateKey: missedCheck.missedDateKey,
            localDateKey: missedCheck.todayKey,
            channel: "voice_call",
            status: "called",
            sarvamCallId: attemptId,
            reason: "eligible",
            message:
              "Missed your planned workout yesterday — no stress! Want to do a gentle 10-minute session today?",
          });
          recentLogs.unshift(created.toObject ? created.toObject() : created);
        } else if (inAppEnabled && !alreadyRemindedInApp) {
          const created = await ReminderLog.create({
            userId: user._id,
            missedDateKey: missedCheck.missedDateKey,
            localDateKey: missedCheck.todayKey,
            channel: "in_app",
            status: "fallback_in_app",
            sarvamCallId: null,
            reason: "call_request_failed_fallback",
            message:
              "Missed your planned workout yesterday — no stress! Want to do a gentle 10-minute session today?",
          });
          recentLogs.unshift(created.toObject ? created.toObject() : created);
        }
      }
    }

    // 2. Create an in-app reminder only if enabled, no call was placed, and none exists yet for this date.
    if (!placedCall && !alreadyCalledForDate && inAppEnabled && !alreadyRemindedInApp) {
      const stillMissingInApp = !recentLogs.some(
        (l) => l.missedDateKey === missedCheck.missedDateKey && l.channel === "in_app"
      );
      if (stillMissingInApp) {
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
    voiceAgentStatus: {
      available: voiceAgentStatus.available,
      comingSoon: Boolean(voiceAgentStatus.comingSoon),
      provider: voiceAgentStatus.provider,
      pricingNote: voiceAgentStatus.pricingNote,
      reason: voiceAgentStatus.reason,
      allowlistCount: voiceAgentStatus.allowlistCount,
    },
    callSettings: {
      inAppRemindersEnabled: inAppSetting,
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

    if (parsed.data.voiceCallsEnabled === true) {
      if (OUTBOUND_CALLS_COMING_SOON) {
        return res.status(403).json({ error: COMING_SOON_MESSAGE });
      }
      if (!user.profile.callSettings.phoneVerified) {
        return res.status(400).json({
          error: "Verify your phone number before opting in to missed-workout calls.",
        });
      }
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
    if (OUTBOUND_CALLS_COMING_SOON) {
      return res.status(503).json({ error: COMING_SOON_MESSAGE });
    }
    const parsed = requestOtpSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid phone number" });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });

    const phone = parsed.data.phoneNumber;
    const allowlist = getAllowlist();
    const configuredDemoOtp = String(process.env.CALL_DEMO_OTP || "").trim();
    const isAllowlisted = allowlist.includes(phone);

    if (isAllowlisted && /^\d{6}$/.test(configuredDemoOtp)) {
      if (!user.profile.callSettings) user.profile.callSettings = {};
      user.profile.callSettings.phoneNumber = phone;
      user.profile.callSettings.phoneVerified = false;
      user.profile.callSettings.voiceCallsEnabled = false;
      user.profile.callSettings.otpCodeHash = hashOtp(configuredDemoOtp);
      user.profile.callSettings.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      // Never return or log CALL_DEMO_OTP
      return res.status(200).json({
        ok: true,
        delivery: "allowlist_configured_code",
        note: "This allowlisted test number is ready. Enter your configured 6-digit verification code (valid for 10 minutes).",
      });
    }

    if (process.env.NODE_ENV === "production") {
      return res.status(400).json({
        error: "Phone verification is only available for allowlisted test numbers.",
      });
    }

    // Non-production local fallback when CALL_DEMO_OTP is not set
    const code = String(crypto.randomInt(100000, 999999));
    if (!user.profile.callSettings) user.profile.callSettings = {};
    user.profile.callSettings.phoneNumber = phone;
    user.profile.callSettings.phoneVerified = false;
    user.profile.callSettings.voiceCallsEnabled = false;
    user.profile.callSettings.otpCodeHash = hashOtp(code);
    user.profile.callSettings.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      ok: true,
      delivery: "in_app_demo_otp",
      note: "SMS OTP gateway is not configured in development; use this verification code in-app.",
      demoOtp: code,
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
    const webhookSecret = String(process.env.SARVAM_OUTBOUND_WEBHOOK_SECRET || "").trim();
    if (!webhookSecret) {
      return res.status(403).json({ error: "Webhook secret is not configured" });
    }

    const sigHeader = req.headers["sarvam-signature"];
    const tsHeader = req.headers["sarvam-timestamp"];
    const sharedHeader = req.headers["x-webhook-secret"];

    const validHmac =
      sigHeader &&
      tsHeader &&
      verifySarvamWebhookSignature({
        secret: webhookSecret,
        timestamp: String(tsHeader),
        rawBody: req.rawBody,
        signatureHeader: String(sigHeader),
      });
    const validShared = sharedHeader && safeEqualString(sharedHeader, webhookSecret);

    if (!validHmac && !validShared) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const parsed = voiceWebhookSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Invalid webhook payload" });

    const callId =
      parsed.data.attempt_id ||
      parsed.data.interaction_id ||
      parsed.data.sarvamCallId ||
      (typeof parsed.data.metadata?.attempt_id === "string" ? parsed.data.metadata.attempt_id : null);

    if (!callId) {
      return res.status(400).json({ error: "Missing call identifier (attempt_id / interaction_id)" });
    }

    const logEntry = await ReminderLog.findOne({ sarvamCallId: callId }).lean();
    if (!logEntry || !logEntry.userId) {
      return res.status(404).json({ error: "Call record not found" });
    }

    const transcript = extractWebhookTranscript(parsed.data);
    if (!transcript) {
      return res.status(200).json({
        action: "no_transcript",
        disableCalls: false,
        message: "Webhook payload contained no user transcript.",
      });
    }

    const outcome = processVoiceCallTranscript(transcript);
    if (outcome.disableCalls) {
      const user = await User.findById(logEntry.userId);
      if (user) {
        if (!user.profile.callSettings) user.profile.callSettings = {};
        user.profile.callSettings.voiceCallsEnabled = false;
        await user.save();
      }
    }

    if (outcome.action === "safety_stop") {
      await ReminderLog.create({
        userId: logEntry.userId,
        missedDateKey: logEntry.missedDateKey || new Date().toISOString().slice(0, 10),
        localDateKey: new Date().toISOString().slice(0, 10),
        channel: "voice_call",
        status: "safety_stop",
        sarvamCallId: callId,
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
 * Rejects requests when REMINDER_CRON_SECRET is unset or wrong.
 */
async function runReminderSweep(req, res, next) {
  try {
    const configuredSecret = String(process.env.REMINDER_CRON_SECRET || "").trim();
    const providedSecret = String(req.headers["x-cron-secret"] || "");
    if (!configuredSecret || !safeEqualString(providedSecret, configuredSecret)) {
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
  evaluateUserReminders,
  getReminders,
  updateReminderSettings,
  dismissReminder,
  requestPhoneOtp,
  verifyPhoneOtp,
  handleVoiceWebhook,
  runReminderSweep,
};
