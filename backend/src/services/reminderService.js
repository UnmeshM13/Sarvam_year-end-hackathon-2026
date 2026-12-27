const { getLocalDateParts, addDaysToDateKey } = require("./consistencyService");
const { checkSafety } = require("../safety/rules");

const OPT_OUT_PATTERN =
  /\b(stop calling|don't call|do not call|opt out|unsubscribe|turn off calls|disable calls|band karo|call mat karo)\b/i;

function getVoiceAgentAccessStatus(env = process.env) {
  const agentId = String(env.SARVAM_VOICE_AGENT_ID || "").trim();
  const apiUrl = String(env.SARVAM_VOICE_AGENT_API_URL || "").trim();
  const allowlistRaw = String(env.CALL_ALLOWLIST_NUMBERS || "").trim();
  const allowlist = allowlistRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const configured = Boolean(agentId && apiUrl);
  return {
    available: configured,
    provider: "Sarvam Voice Agents (Samvaad)",
    pricingNote: "Pay-as-you-go ₹3.50/min + telephony (~₹0.20/30s pulse), 60s billing pulses.",
    reason: configured
      ? "Configured for allowlisted test numbers."
      : "Sarvam Voice Agent ID / outbound telephony is not provisioned on this account yet. Using in-app reminders as fallback.",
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
  const workoutDays = Array.isArray(profile.workoutDays) && profile.workoutDays.length > 0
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

function processVoiceCallTranscript(transcript) {
  const text = String(transcript || "").trim();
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
  getVoiceAgentAccessStatus,
  isWithinCallWindow,
  isPhoneAllowlisted,
  findMostRecentMissedPlannedDay,
  canPlaceMissedWorkoutCall,
  processVoiceCallTranscript,
};
