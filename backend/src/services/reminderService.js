const crypto = require("crypto");
const { getLocalDateParts, addDaysToDateKey } = require("./consistencyService");
const { checkSafety } = require("../safety/rules");

const OUTBOUND_CALLS_COMING_SOON = true;
const COMING_SOON_MESSAGE = "Phone call reminders: coming soon in a paid plan.";

const OPT_OUT_PATTERN =
  /\b(stop calling|don't call|do not call|opt out|unsubscribe|turn off calls|disable calls|band karo|call mat karo)\b/i;

function getAllowlist(env = process.env) {
  return String(env.CALL_ALLOWLIST_NUMBERS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getOutboundConfig(env = process.env) {
  const apiKey = String(env.SARVAM_OUTBOUND_API_KEY || "").trim();
  const orgId = String(env.SARVAM_OUTBOUND_ORG_ID || "").trim();
  const workspaceId = String(env.SARVAM_OUTBOUND_WORKSPACE_ID || "").trim();
  const appId = String(env.SARVAM_OUTBOUND_APP_ID || "").trim();
  const appVersionRaw = String(env.SARVAM_OUTBOUND_APP_VERSION || "").trim();
  const appVersion = /^\d+$/.test(appVersionRaw) ? Number(appVersionRaw) : NaN;
  const connectionId = String(env.SARVAM_OUTBOUND_CONNECTION_ID || "").trim();
  const agentPhoneNumber = String(env.SARVAM_OUTBOUND_AGENT_PHONE_NUMBER || "").trim();
  const webhookUrl = String(env.SARVAM_OUTBOUND_WEBHOOK_URL || "").trim() || null;

  const missing = [];
  if (!apiKey) missing.push("SARVAM_OUTBOUND_API_KEY");
  if (!orgId) missing.push("SARVAM_OUTBOUND_ORG_ID");
  if (!workspaceId) missing.push("SARVAM_OUTBOUND_WORKSPACE_ID");
  if (!appId) missing.push("SARVAM_OUTBOUND_APP_ID");
  if (!Number.isInteger(appVersion) || appVersion < 1) missing.push("SARVAM_OUTBOUND_APP_VERSION");
  if (!connectionId) missing.push("SARVAM_OUTBOUND_CONNECTION_ID");
  if (!agentPhoneNumber) missing.push("SARVAM_OUTBOUND_AGENT_PHONE_NUMBER");

  return {
    configured: missing.length === 0,
    missing,
    apiKey,
    orgId,
    workspaceId,
    appId,
    appVersion,
    connectionId,
    agentPhoneNumber,
    webhookUrl,
    url:
      orgId && workspaceId
        ? `https://apps.sarvam.ai/api/outbounds/v1/orgs/${encodeURIComponent(orgId)}/workspaces/${encodeURIComponent(workspaceId)}/outbounds`
        : null,
  };
}

function getVoiceAgentAccessStatus(env = process.env) {
  const outbound = getOutboundConfig(env);
  const allowlist = getAllowlist(env);

  if (OUTBOUND_CALLS_COMING_SOON) {
    return {
      available: false,
      comingSoon: true,
      provider: "Sarvam Voice Agents (Samvaad)",
      pricingNote: "Pay-as-you-go ₹3.50/min + telephony (~₹0.20/30s pulse), 60s billing pulses.",
      reason: COMING_SOON_MESSAGE,
      missingEnvVars: outbound.missing,
      allowlistCount: allowlist.length,
      allowlist,
    };
  }

  return {
    available: outbound.configured,
    comingSoon: false,
    provider: "Sarvam Voice Agents (Samvaad)",
    pricingNote: "Pay-as-you-go ₹3.50/min + telephony (~₹0.20/30s pulse), 60s billing pulses.",
    reason: outbound.configured
      ? "Configured for allowlisted test numbers."
      : `Sarvam outbound calling is not fully configured (missing: ${outbound.missing.join(", ")}). Using in-app reminders as fallback.`,
    missingEnvVars: outbound.missing,
    allowlistCount: allowlist.length,
    allowlist,
  };
}

function getLocalHourMinute(dateInput, timeZone) {
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: timeZone || "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = formatter.formatToParts(new Date(dateInput));
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    return {
      hour: Number(map.hour ?? 0),
      minute: Number(map.minute ?? 0),
    };
  } catch {
    return { hour: 12, minute: 0 };
  }
}

function isWithinCallWindow(now, preferredTime = "18:00", timezone = "Asia/Kolkata") {
  const { hour, minute } = getLocalHourMinute(now, timezone);
  // Strict quiet hours: only between 9:00 AM and 8:00 PM (hour 9..19)
  if (hour < 9 || hour >= 20) {
    return { allowed: false, reason: "outside_9am_to_8pm" };
  }

  const [prefH, prefM] = String(preferredTime || "18:00")
    .split(":")
    .map(Number);
  // Clamp preferred time into 9:00..19:59 so calls still happen inside 9am-8pm
  const targetH = Math.max(9, Math.min(19, Number.isFinite(prefH) ? prefH : 18));
  const targetM = Number.isFinite(prefM) ? prefM : 0;

  if (hour < targetH || (hour === targetH && minute < targetM)) {
    return { allowed: false, reason: "before_preferred_time" };
  }

  return { allowed: true, reason: "in_window" };
}

function isPhoneAllowlisted(phoneNumber, allowlist = []) {
  if (!phoneNumber || !Array.isArray(allowlist) || allowlist.length === 0) return false;
  const normalized = String(phoneNumber).trim();
  return allowlist.includes(normalized);
}

/**
 * Checks if yesterday (in user's timezone) was a planned workout day that was missed.
 */
function findMostRecentMissedPlannedDay({ profile = {}, workouts = [], now = new Date() }) {
  const timezone = profile.timezone || "Asia/Kolkata";
  const workoutDays =
    Array.isArray(profile.workoutDays) && profile.workoutDays.length > 0
      ? profile.workoutDays
      : ["mon", "wed", "fri"];
  const plannedSet = new Set(workoutDays);

  const doneDates = new Set();
  for (const w of workouts || []) {
    if (w?.status !== "done") continue;
    const stamp = w.completedAt || w.createdAt;
    if (stamp) doneDates.add(getLocalDateParts(stamp, timezone).dateKey);
  }

  const todayKey = getLocalDateParts(now, timezone).dateKey;
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const yesterdayParts = getLocalDateParts(new Date(`${yesterdayKey}T12:00:00Z`), "UTC");

  if (!plannedSet.has(yesterdayParts.weekday)) {
    return { missed: false, todayKey, missedDateKey: null };
  }
  if (doneDates.has(yesterdayKey) || doneDates.has(todayKey)) {
    return { missed: false, todayKey, missedDateKey: null };
  }

  return { missed: true, todayKey, missedDateKey: yesterdayKey };
}

function getMondayKeyForDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const day = utc.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  return addDaysToDateKey(dateKey, diffToMon);
}

function canPlaceMissedWorkoutCall({
  user,
  recentLogs = [],
  missedCheck,
  now = new Date(),
  voiceAgentStatus = getVoiceAgentAccessStatus(),
}) {
  if (OUTBOUND_CALLS_COMING_SOON) {
    return { eligible: false, reason: "calls_coming_soon" };
  }
  const callSettings = user?.profile?.callSettings || {};
  if (!callSettings.voiceCallsEnabled) {
    return { eligible: false, reason: "opt_in_off" };
  }
  if (!callSettings.phoneVerified || !callSettings.phoneNumber) {
    return { eligible: false, reason: "phone_unverified" };
  }
  if (!isPhoneAllowlisted(callSettings.phoneNumber, voiceAgentStatus.allowlist)) {
    return { eligible: false, reason: "not_in_hackathon_allowlist" };
  }
  if (!missedCheck?.missed) {
    return { eligible: false, reason: "no_missed_planned_day" };
  }

  const alreadyCalledForDate = recentLogs.some(
    (l) =>
      l.channel === "voice_call" &&
      l.status === "called" &&
      l.missedDateKey === missedCheck.missedDateKey
  );
  if (alreadyCalledForDate) {
    return { eligible: false, reason: "already_called_for_missed_date" };
  }

  const windowCheck = isWithinCallWindow(
    now,
    user?.profile?.preferredTime,
    user?.profile?.timezone
  );
  if (!windowCheck.allowed) {
    return { eligible: false, reason: windowCheck.reason };
  }

  const todayKey = missedCheck.todayKey;
  const weekStartKey = getMondayKeyForDateKey(todayKey);

  const callsThisDay = recentLogs.filter(
    (l) => l.channel === "voice_call" && l.status === "called" && l.localDateKey === todayKey
  );
  if (callsThisDay.length >= 1) {
    return { eligible: false, reason: "daily_limit_reached" };
  }

  const callsThisWeek = recentLogs.filter(
    (l) => l.channel === "voice_call" && l.status === "called" && l.localDateKey >= weekStartKey
  );
  if (callsThisWeek.length >= 2) {
    return { eligible: false, reason: "weekly_limit_reached" };
  }

  if (!voiceAgentStatus.available) {
    return { eligible: false, reason: "voice_agent_unavailable" };
  }

  return { eligible: true, reason: "eligible" };
}

function buildOutboundPayload(user, outboundCfg) {
  const payload = {
    app_config: {
      app_id: outboundCfg.appId,
      app_version: outboundCfg.appVersion,
      connection_config: {
        connection_id: outboundCfg.connectionId,
        agent_phone_number: outboundCfg.agentPhoneNumber,
      },
    },
    user_config: {
      user_phone_number: user.profile.callSettings.phoneNumber,
    },
  };

  if (outboundCfg.webhookUrl) {
    payload.webhook_config = {
      url: outboundCfg.webhookUrl,
    };
  }

  return payload;
}

function extractWebhookTranscript(body) {
  if (Array.isArray(body?.interaction_transcript)) {
    const turns = body.interaction_transcript
      .filter((t) => t && t.role === "user")
      .map((t) => [t.indic_text, t.en_text].filter(Boolean).join(" ").trim())
      .filter(Boolean);
    return turns.join(" ").trim();
  }
  if (typeof body?.transcript === "string") {
    return body.transcript.trim();
  }
  return "";
}

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifySarvamWebhookSignature({ secret, timestamp, rawBody, signatureHeader }) {
  if (!secret || !timestamp || !rawBody || !signatureHeader) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  // Reject deliveries older than 5 minutes (replay guard)
  if (Math.abs(Date.now() / 1000 - tsNum) > 300) return false;

  const prefix = Buffer.from(`${timestamp}.`, "utf8");
  const payload = Buffer.concat([prefix, Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody))]);
  const expected = `sha256=${crypto.createHmac("sha256", secret).update(payload).digest("hex")}`;
  return safeEqualString(expected, signatureHeader);
}

function processVoiceCallTranscript(transcript) {
  const text = String(transcript || "").trim();
  if (!text) {
    return {
      action: "no_transcript",
      disableCalls: false,
      speak: null,
      message: "Webhook payload contained no user transcript.",
    };
  }

  if (OPT_OUT_PATTERN.test(text)) {
    return {
      action: "opt_out",
      disableCalls: true,
      speak:
        "Understood. I have turned off missed-workout calls for you. You can turn them back on anytime in Settings.",
    };
  }

  const safety = checkSafety(text);
  if (safety.severity === "stop") {
    return {
      action: "safety_stop",
      disableCalls: false,
      safety,
      speak:
        "Please stop exercising right away and seek medical help if you feel chest pain, sharp pain, dizziness, or trouble breathing.",
    };
  }

  return {
    action: "friendly_checkin",
    disableCalls: false,
    speak:
      "No pressure — whenever you are ready, a quick 10-minute session is waiting for you in Gym Buddy.",
  };
}

module.exports = {
  OUTBOUND_CALLS_COMING_SOON,
  COMING_SOON_MESSAGE,
  getAllowlist,
  getOutboundConfig,
  getVoiceAgentAccessStatus,
  isWithinCallWindow,
  isPhoneAllowlisted,
  findMostRecentMissedPlannedDay,
  canPlaceMissedWorkoutCall,
  buildOutboundPayload,
  extractWebhookTranscript,
  safeEqualString,
  verifySarvamWebhookSignature,
  processVoiceCallTranscript,
};
