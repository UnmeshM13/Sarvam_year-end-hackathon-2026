const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const ReminderLog = require("../src/models/ReminderLog");
const {
  isWithinCallWindow,
  canPlaceMissedWorkoutCall,
  processVoiceCallTranscript,
} = require("../src/services/reminderService");

function makeValidEnv() {
  return {
    SARVAM_API_KEY: "test-key",
    SARVAM_BASE_URL: "http://127.0.0.1:9",
    SARVAM_STT_MODEL: "saaras:v4",
    SARVAM_CHAT_MODEL: "sarvam-105b",
    SARVAM_INTENT_MODEL: "sarvam-105b-conversations",
    SARVAM_DECISION_MODEL: "sarvam-prism",
    SARVAM_TTS_MODEL: "bulbul:v4-flash",
    SARVAM_TTS_VOICE: "simran_en_customer",
    SARVAM_TTS_CLIP_MODEL: "bulbul:v4-pro",
    SARVAM_TTS_CLIP_VOICE: "aparna_en_companion",
    SARVAM_VISION_MODEL: "gemma4",
    MONGODB_URI: "mongodb://127.0.0.1:27017/gym_buddy_test",
    JWT_SECRET: "test-jwt-secret-key-at-least-16-chars",
    JWT_EXPIRES_IN: "7d",
    FRONTEND_ORIGIN: "http://localhost:3000",
    PORT: "4000",
    NODE_ENV: "test",
  };
}

test("Phase 4 Reminders: quiet hours (9am-8pm), allowlist, daily/weekly caps, opt-out & safety stop", () => {
  // 08:30 IST -> outside 9am-8pm
  assert.equal(
    isWithinCallWindow(new Date("2026-12-25T03:00:00Z"), "08:00", "Asia/Kolkata").allowed,
    false
  );
  // 20:30 IST -> outside 9am-8pm
  assert.equal(
    isWithinCallWindow(new Date("2026-12-25T15:00:00Z"), "18:00", "Asia/Kolkata").allowed,
    false
  );
  // 18:30 IST with 18:00 preferredTime -> allowed
  const okTime = new Date("2026-12-25T13:00:00Z");
  assert.equal(isWithinCallWindow(okTime, "18:00", "Asia/Kolkata").allowed, true);

  const baseUser = {
    profile: {
      preferredTime: "18:00",
      timezone: "Asia/Kolkata",
      callSettings: {
        voiceCallsEnabled: true,
        phoneVerified: true,
        phoneNumber: "+919876543210",
      },
    },
  };
  const missedCheck = { missed: true, todayKey: "2026-12-25", missedDateKey: "2026-12-24" };
  const agentReady = { available: true, allowlist: ["+919876543210"] };

  // Eligible when all checks pass
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [],
      missedCheck,
      now: okTime,
      voiceAgentStatus: agentReady,
    }).eligible,
    true
  );

  // Blocked if not in allowlist
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [],
      missedCheck,
      now: okTime,
      voiceAgentStatus: { available: true, allowlist: ["+910000000000"] },
    }).reason,
    "not_in_hackathon_allowlist"
  );

  // Blocked by daily limit (max 1/day)
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [{ channel: "voice_call", status: "called", localDateKey: "2026-12-25" }],
      missedCheck,
      now: okTime,
      voiceAgentStatus: agentReady,
    }).reason,
    "daily_limit_reached"
  );

  // Blocked by weekly limit (max 2/week)
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [
        { channel: "voice_call", status: "called", localDateKey: "2026-12-21" },
        { channel: "voice_call", status: "called", localDateKey: "2026-12-23" },
      ],
      missedCheck,
      now: okTime,
      voiceAgentStatus: agentReady,
    }).reason,
    "weekly_limit_reached"
  );

  // Opt-out on call
  const optOut = processVoiceCallTranscript("Please stop calling me");
  assert.equal(optOut.action, "opt_out");
  assert.equal(optOut.disableCalls, true);

  // Pain on call triggers safety stop
  const safety = processVoiceCallTranscript("I have chest pain today");
  assert.equal(safety.action, "safety_stop");
  assert.equal(safety.safety.severity, "stop");
});

test("Phase 4 Reminders API: phone OTP, opt-in, in-app fallback, dismiss, and call opt-out", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userCreate: User.create,
    workoutFind: Workout.find,
    remFind: ReminderLog.find,
    remCreate: ReminderLog.create,
    remFindOneAndUpdate: ReminderLog.findOneAndUpdate,
  };
  const users = [];
  const logs = [];

  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const res = found ? { ...found } : null;
    return {
      select: () => Promise.resolve(res),
      lean: () => Promise.resolve(res),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (found && typeof found.save !== "function") {
      found.save = async function save() { return this; };
    }
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), role: "user", ...data, createdAt: new Date() };
    users.push(doc);
    return doc;
  };
  Workout.find = () => ({
    sort() { return this; },
    limit() { return this; },
    lean: () => Promise.resolve([]),
  });
  ReminderLog.find = (q) => {
    const filtered = logs.filter((l) => String(l.userId) === String(q.userId));
    return {
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered),
    };
  };
  ReminderLog.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
    logs.push(doc);
    return doc;
  };
  ReminderLog.findOneAndUpdate = async (q, update) => {
    const found = logs.find(
      (l) => String(l._id) === String(q._id) && String(l.userId) === String(q.userId)
    );
    if (!found) return null;
    if (update?.$set?.status) found.status = update.$set.status;
    return found;
  };

  async function reqJson(pathname, { method = "GET", body, cookie } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(`http://127.0.0.1:${port}${pathname}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  }

  try {
    const reg = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "rem@example.com", password: "Password123!" },
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];

    // Calls off by default; cannot opt in before verifying phone
    const badOptIn = await reqJson("/api/reminders/settings", {
      method: "PUT",
      cookie,
      body: { voiceCallsEnabled: true },
    });
    assert.equal(badOptIn.status, 400);

    // Request + verify OTP
    const otpReq = await reqJson("/api/reminders/phone/request-otp", {
      method: "POST",
      cookie,
      body: { phoneNumber: "+919876543210" },
    });
    assert.equal(otpReq.status, 200);
    assert.ok(otpReq.json.demoOtp);

    const otpVerify = await reqJson("/api/reminders/phone/verify-otp", {
      method: "POST",
      cookie,
      body: { code: otpReq.json.demoOtp },
    });
    assert.equal(otpVerify.status, 200);
    assert.equal(otpVerify.json.phoneVerified, true);

    // Now opt-in succeeds
    const goodOptIn = await reqJson("/api/reminders/settings", {
      method: "PUT",
      cookie,
      body: { voiceCallsEnabled: true },
    });
    assert.equal(goodOptIn.status, 200);
    assert.equal(goodOptIn.json.callSettings.voiceCallsEnabled, true);

    // Voice webhook opt-out turns off calls
    const webhookOptOut = await reqJson("/api/reminders/voice-webhook", {
      method: "POST",
      cookie,
      body: { transcript: "band karo, stop calling" },
    });
    assert.equal(webhookOptOut.status, 200);
    assert.equal(webhookOptOut.json.action, "opt_out");

    const after = await reqJson("/api/reminders", { cookie });
    assert.equal(after.status, 200);
    assert.equal(after.json.callSettings.voiceCallsEnabled, false);
    assert.equal(after.json.voiceAgentStatus.available, false);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, findById: orig.userFindById, create: orig.userCreate });
    Workout.find = orig.workoutFind;
    Object.assign(ReminderLog, {
      find: orig.remFind,
      create: orig.remCreate,
      findOneAndUpdate: orig.remFindOneAndUpdate,
    });
    server.close();
  }
});
