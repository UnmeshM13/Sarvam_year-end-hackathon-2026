const crypto = require("crypto");
const { z } = require("zod");
const User = require("../models/User");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const { getConfig } = require("../config/env");
const {
  createManagedAgentSession,
  sendManagedAgentMessage,
} = require("../services/sarvam/client");

const optInSchema = z.object({
  optIn: z.boolean(),
});

/**
 * Parses SSE response text from Managed Agents POST /v1/responses,
 * extracting `text-delta` chunks.
 */
function parseManagedAgentSse(rawText) {
  if (!rawText || typeof rawText !== "string") return "";
  let out = "";
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const evt = JSON.parse(payload);
      if (evt.type === "text-delta" && typeof evt.delta === "string") {
        out += evt.delta;
      }
    } catch {
      // Ignore malformed SSE lines
    }
  }
  return out.trim();
}

/**
 * Builds anonymized weekly workout stats ONLY — never includes name, email,
 * phone number, or physio restrictions.
 */
function buildAnonymizedWeeklyStats({ workouts = [], setLogs = [], language = "en", now = new Date() }) {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const recentDone = (workouts || []).filter((w) => {
    if (w?.status !== "done") return false;
    const ts = new Date(w.completedAt || w.createdAt || 0).getTime();
    return ts >= sevenDaysAgo;
  });
  const doneIds = new Set(recentDone.map((w) => String(w._id)));
  const recentSets = (setLogs || []).filter((s) => doneIds.has(String(s.workoutId)));

  const totalReps = recentSets.reduce((sum, s) => sum + (Number(s.reps) || 0), 0);
  const totalHoldSeconds = recentSets.reduce(
    (sum, s) => sum + (Number(s.durationSeconds) || 0),
    0
  );
  const gymSessions = recentDone.filter((w) => w.mode !== "home").length;
  const homeSessions = recentDone.filter((w) => w.mode === "home").length;

  return {
    windowDays: 7,
    language,
    completedWorkouts: recentDone.length,
    gymSessions,
    homeSessions,
    totalSets: recentSets.length,
    totalReps,
    totalHoldSeconds,
  };
}

function buildFallbackCheckinMessage(stats) {
  if (stats.completedWorkouts === 0) {
    return "No workouts finished in the last 7 days — no pressure! A gentle 10-minute session is a great way to restart.";
  }
  return `In the last 7 days you completed ${stats.completedWorkouts} workout(s) (${stats.totalSets} sets, ${stats.totalReps} reps, ${stats.totalHoldSeconds}s holds). Keep going at a steady pace.`;
}

async function getCheckinStatus(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Account not found" });
    const cfg = getConfig().sarvam;
    return res.status(200).json({
      optIn: Boolean(user.profile?.weeklyCheckinOptIn),
      configured: Boolean(cfg.weeklyAgentId),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateCheckinOptIn(req, res, next) {
  try {
    const parsed = optInSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "optIn boolean is required" });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });
    user.profile.weeklyCheckinOptIn = parsed.data.optIn;
    await user.save();
    return res.status(200).json({ ok: true, optIn: user.profile.weeklyCheckinOptIn });
  } catch (err) {
    return next(err);
  }
}

async function runWeeklyCheckin(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Account not found" });
    if (!user.profile?.weeklyCheckinOptIn) {
      return res.status(403).json({ error: "Opt in to Weekly Check-In before running it." });
    }

    const [workouts, setLogs] = await Promise.all([
      Workout.find({ userId: req.user.id, status: "done" }).sort({ completedAt: -1 }).limit(50).lean(),
      SetLog.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(500).lean(),
    ]);

    const stats = buildAnonymizedWeeklyStats({
      workouts,
      setLogs,
      language: user.profile?.language || "en",
    });

    const cfg = getConfig().sarvam;
    if (!cfg.weeklyAgentId) {
      return res.status(200).json({
        source: "fallback",
        stats,
        reply: buildFallbackCheckinMessage(stats),
        note: "SARVAM_WEEKLY_AGENT_ID is not configured on this server.",
      });
    }

    try {
      const session = await createManagedAgentSession(cfg.weeklyAgentId);
      const sessionId = session?.id;
      if (!sessionId) throw new Error("No session id");

      const promptText =
        `Give a short, encouraging weekly fitness check-in (max 3 sentences, no medical advice, no invented numbers) using ONLY this anonymized summary JSON: ${JSON.stringify(stats)}`;

      const sseText = await sendManagedAgentMessage({
        sessionId,
        agentId: cfg.weeklyAgentId,
        messageId: crypto.randomUUID(),
        text: promptText,
      });

      const reply = parseManagedAgentSse(sseText);
      if (!reply) throw new Error("Empty agent reply");

      return res.status(200).json({
        source: "managed_agent",
        stats,
        reply,
      });
    } catch {
      return res.status(200).json({
        source: "fallback",
        stats,
        reply: buildFallbackCheckinMessage(stats),
        note: "Weekly check-in agent is unavailable right now; showing a local summary.",
      });
    }
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  parseManagedAgentSse,
  buildAnonymizedWeeklyStats,
  buildFallbackCheckinMessage,
  getCheckinStatus,
  updateCheckinOptIn,
  runWeeklyCheckin,
};
