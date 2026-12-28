const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const ReminderLog = require("../src/models/ReminderLog");
const {
  getOutboundConfig,
  isWithinCallWindow,
  canPlaceMissedWorkoutCall,
  buildOutboundPayload,
  extractWebhookTranscript,
  processVoiceCallTranscript,
} = require("../src/services/reminderService");
const { evaluateUserReminders } = require("../src/controllers/reminderController");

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

const FULL_OUTBOUND_ENV = {
  SARVAM_OUTBOUND_API_KEY: "ws-secret-key",
  SARVAM_OUTBOUND_ORG_ID: "org-123",
  SARVAM_OUTBOUND_WORKSPACE_ID: "ws-456",
  SARVAM_OUTBOUND_APP_ID: "gym-buddy-agent",
  SARVAM_OUTBOUND_APP_VERSION: "3",
  SARVAM_OUTBOUND_CONNECTION_ID: "Exotel-123",
  SARVAM_OUTBOUND_AGENT_PHONE_NUMBER: "+918040000000",
  SARVAM_OUTBOUND_WEBHOOK_URL: "https://example.com/api/reminders/voice-webhook",
  CALL_ALLOWLIST_NUMBERS: "+919876543210",
};

test("Outbound config requires all 7 env vars and builds Sarvam-compliant payload", () => {
  assert.equal(getOutboundConfig({}).configured, false);
  assert.equal(getOutboundConfig({ ...FULL_OUTBOUND_ENV, SARVAM_OUTBOUND_APP_VERSION: "abc" }).configured, false);

  const cfg = getOutboundConfig(FULL_OUTBOUND_ENV);
  assert.equal(cfg.configured, true);
  assert.equal(cfg.url, "https://apps.sarvam.ai/api/outbounds/v1/orgs/org-123/workspaces/ws-456/outbounds");

  const payload = buildOutboundPayload(
    { profile: { callSettings: { phoneNumber: "+919876543210" } } },
    cfg
  );
  assert.deepEqual(payload, {
    app_config: {
      app_id: "gym-buddy-agent",
      app_version: 3,
      connection_config: {
        connection_id: "Exotel-123",
        agent_phone_number: "+918040000000",
      },
    },
    user_config: {
      user_phone_number: "+919876543210",
    },
    webhook_config: {
      url: "https://example.com/api/reminders/voice-webhook",
    },
  });
});

test("Quiet hours (9am-8pm), allowlist, daily/weekly caps, opt-out, no_transcript & safety stop", () => {
  assert.equal(
    isWithinCallWindow(new Date("2026-12-25T03:00:00Z"), "08:00", "Asia/Kolkata").allowed,
    false
  );
  assert.equal(
    isWithinCallWindow(new Date("2026-12-25T15:00:00Z"), "18:00", "Asia/Kolkata").allowed,
    false
  );
  const okTime = new Date("2026-12-25T13:00:00Z"); // 18:30 IST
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

  assert.equal(
    canPlaceMissedWorkoutCall({ user: baseUser, recentLogs: [], missedCheck, now: okTime, voiceAgentStatus: agentReady }).eligible,
    true
  );
  assert.equal(
    canPlaceMissedWorkoutCall({ user: baseUser, recentLogs: [], missedCheck, now: okTime, voiceAgentStatus: { available: true, allowlist: ["+910000000000"] } }).reason,
    "not_in_hackathon_allowlist"
  );
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [{ channel: "voice_call", status: "called", localDateKey: "2026-12-25", missedDateKey: "2026-12-24" }],
      missedCheck,
      now: okTime,
      voiceAgentStatus: agentReady,
    }).reason,
    "already_called_for_missed_date"
  );
  assert.equal(
    canPlaceMissedWorkoutCall({
      user: baseUser,
      recentLogs: [
        { channel: "voice_call", status: "called", localDateKey: "2026-12-21", missedDateKey: "2026-12-20" },
        { channel: "voice_call", status: "called", localDateKey: "2026-12-23", missedDateKey: "2026-12-22" },
      ],
      missedCheck,
      now: okTime,
      voiceAgentStatus: agentReady,
    }).reason,
    "weekly_limit_reached"
  );

  // Extract transcript from Sarvam interaction_transcript array
  assert.equal(
    extractWebhookTranscript({
      interaction_transcript: [
        { role: "agent", en_text: "Hello!", indic_text: null },
        { role: "user", en_text: "Please stop calling me", indic_text: null },
      ],
    }),
    "Please stop calling me"
  );
  assert.equal(processVoiceCallTranscript("").action, "no_transcript");
  assert.equal(processVoiceCallTranscript("Please stop calling me").disableCalls, true);
  assert.equal(processVoiceCallTranscript("I have chest pain today").safety.severity, "stop");
});

test("Existing in-app reminder does NOT block eligible call, and inApp=false does NOT block opted-in calls", async () => {
  const savedEnv = { ...process.env };
  Object.assign(process.env, FULL_OUTBOUND_ENV);

  const orig = { workoutFind: Workout.find, remFind: ReminderLog.find, remCreate: ReminderLog.create };
  const logs = [
    {
      _id: "log-existing-inapp",
      userId: "u1",
      missedDateKey: "2026-12-24",
      localDateKey: "2026-12-25",
      channel: "in_app",
      status: "pending",
      message: "Earlier in-app reminder",
    },
  ];
  let fetchCalls = 0;
  let capturedHeaders = null;
  let capturedUrl = null;

  Workout.find = () => ({ sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve([]) });
  ReminderLog.find = () => ({ sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve([...logs]) });
  ReminderLog.create = async (data) => {
    const doc = { _id: `log-${logs.length + 1}`, ...data };
    logs.push(doc);
    return doc;
  };

  const user = {
    _id: "u1",
    profile: {
      workoutDays: ["thu"], // Dec 24, 2026 is Thursday
      preferredTime: "18:00",
      timezone: "Asia/Kolkata",
      callSettings: {
        inAppRemindersEnabled: false, // turned off!
        voiceCallsEnabled: true,
        phoneVerified: true,
        phoneNumber: "+919876543210",
      },
    },
  };

  try {
    const now = new Date("2026-12-25T13:00:00Z"); // Fri 18:30 IST
    const fakeFetch = async (url, opts) => {
      fetchCalls += 1;
      capturedUrl = url;
      capturedHeaders = opts.headers;
      return { ok: true, status: 200, json: async () => ({ attempt_id: "att-999" }) };
    };

    await evaluateUserReminders(user, now, { fetchFn: fakeFetch });
    assert.equal(fetchCalls, 1);
    assert.equal(capturedUrl, "https://apps.sarvam.ai/api/outbounds/v1/orgs/org-123/workspaces/ws-456/outbounds");
    assert.equal(capturedHeaders["X-API-Key"], "ws-secret-key");
    const callLog = logs.find((l) => l.channel === "voice_call");
    assert.ok(callLog);
    assert.equal(callLog.sarvamCallId, "att-999");

    // Re-running does NOT place a duplicate call or duplicate in-app reminder
    await evaluateUserReminders(user, now, { fetchFn: fakeFetch });
    assert.equal(fetchCalls, 1);
    assert.equal(logs.filter((l) => l.channel === "voice_call").length, 1);
    assert.equal(logs.filter((l) => l.channel === "in_app").length, 1);
  } finally {
    Object.assign(Workout, { find: orig.workoutFind });
    Object.assign(ReminderLog, { find: orig.remFind, create: orig.remCreate });
    for (const k of Object.keys(FULL_OUTBOUND_ENV)) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  }
});

test("Reminders API: sweep requires secret, CALL_DEMO_OTP never leaked, webhook auths with secret & HMAC", async () => {
  const savedEnv = { ...process.env };
  process.env.CALL_ALLOWLIST_NUMBERS = "+919876543210";
  process.env.CALL_DEMO_OTP = "654321";
  process.env.SARVAM_OUTBOUND_WEBHOOK_SECRET = "whsec_test_123";
  delete process.env.REMINDER_CRON_SECRET;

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
    userFind: User.find,
    workoutFind: Workout.find,
    remFind: ReminderLog.find,
    remFindOne: ReminderLog.findOne,
    remCreate: ReminderLog.create,
  };
  const users = [];
  const logs = [];

  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const res = found ? { ...found } : null;
    return { select: () => Promise.resolve(res), lean: () => Promise.resolve(res) };
  };
  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (found && typeof found.save !== "function") found.save = async function save() { return this; };
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.find = () => ({ limit() { return this; }, lean: () => Promise.resolve([]) });
  User.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), role: "user", ...data, createdAt: new Date() };
    users.push(doc);
    return doc;
  };
  Workout.find = () => ({ sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve([]) });
  ReminderLog.find = () => ({ sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve([]) });
  ReminderLog.findOne = (q) => {
    const found = logs.find((l) => l.sarvamCallId === q.sarvamCallId) || null;
    return { lean: () => Promise.resolve(found) };
  };
  ReminderLog.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
    logs.push(doc);
    return doc;
  };

  async function reqJson(pathname, { method = "GET", body, cookie, headers: extra = {} } = {}) {
    const headers = { "Content-Type": "application/json", ...extra };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(`http://127.0.0.1:${port}${pathname}`, {
      method,
      headers,
      body: body !== undefined ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  }

  try {
    // 1. Sweep rejected when REMINDER_CRON_SECRET is unset
    const sweepUnset = await reqJson("/api/internal/reminders/sweep", { method: "POST" });
    assert.equal(sweepUnset.status, 403);

    process.env.REMINDER_CRON_SECRET = "cron_secret_xyz";
    const sweepWrong = await reqJson("/api/internal/reminders/sweep", {
      method: "POST",
      headers: { "x-cron-secret": "wrong" },
    });
    assert.equal(sweepWrong.status, 403);

    const sweepOk = await reqJson("/api/internal/reminders/sweep", {
      method: "POST",
      headers: { "x-cron-secret": "cron_secret_xyz" },
    });
    assert.equal(sweepOk.status, 200);

    // 2. Allowlisted phone uses CALL_DEMO_OTP without returning it to browser
    const reg = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "rem2@example.com", password: "Password123!" },
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];
    const userId = reg.json.user.id;

    const otpReq = await reqJson("/api/reminders/phone/request-otp", {
      method: "POST",
      cookie,
      body: { phoneNumber: "+919876543210" },
    });
    assert.equal(otpReq.status, 200);
    assert.equal(otpReq.json.delivery, "allowlist_configured_code");
    assert.equal(otpReq.json.demoOtp, undefined);

    const otpVerify = await reqJson("/api/reminders/phone/verify-otp", {
      method: "POST",
      cookie,
      body: { code: "654321" },
    });
    assert.equal(otpVerify.status, 200);
    assert.equal(otpVerify.json.phoneVerified, true);

    await reqJson("/api/reminders/settings", {
      method: "PUT",
      cookie,
      body: { voiceCallsEnabled: true },
    });

    // 3. Seed call log with sarvamCallId for webhook lookup (no login cookie on webhook!)
    logs.push({
      _id: "c1",
      userId,
      missedDateKey: "2026-12-24",
      channel: "voice_call",
      status: "called",
      sarvamCallId: "attempt-abc-1",
    });

    // Unauthenticated webhook without secret -> 403
    const whNoSecret = await reqJson("/api/reminders/voice-webhook", {
      method: "POST",
      body: { interaction_id: "attempt-abc-1" },
    });
    assert.equal(whNoSecret.status, 403);

    // Signed webhook with NO transcript -> returns no_transcript instead of guessing
    const noTxBody = JSON.stringify({ interaction_id: "attempt-abc-1", interaction_transcript: [] });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = `sha256=${crypto.createHmac("sha256", "whsec_test_123").update(`${ts}.${noTxBody}`).digest("hex")}`;
    const whNoTx = await reqJson("/api/reminders/voice-webhook", {
      method: "POST",
      body: noTxBody,
      headers: { "Sarvam-Timestamp": ts, "Sarvam-Signature": sig },
    });
    assert.equal(whNoTx.status, 200);
    assert.equal(whNoTx.json.action, "no_transcript");

    // Shared-secret webhook with pain phrase triggers safety_stop
    const whPain = await reqJson("/api/reminders/voice-webhook", {
      method: "POST",
      headers: { "x-webhook-secret": "whsec_test_123" },
      body: {
        interaction_id: "attempt-abc-1",
        interaction_transcript: [{ role: "user", en_text: "I have chest pain" }],
      },
    });
    assert.equal(whPain.status, 200);
    assert.equal(whPain.json.action, "safety_stop");
    assert.ok(logs.some((l) => l.status === "safety_stop"));

    // Shared-secret webhook with "stop calling" disables calls for that user
    const whOptOut = await reqJson("/api/reminders/voice-webhook", {
      method: "POST",
      headers: { "x-webhook-secret": "whsec_test_123" },
      body: {
        interaction_id: "attempt-abc-1",
        interaction_transcript: [{ role: "user", en_text: "band karo, stop calling" }],
      },
    });
    assert.equal(whOptOut.status, 200);
    assert.equal(whOptOut.json.action, "opt_out");
    assert.equal(users[0].profile.callSettings.voiceCallsEnabled, false);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, findById: orig.userFindById, create: orig.userCreate, find: orig.userFind });
    Workout.find = orig.workoutFind;
    Object.assign(ReminderLog, { find: orig.remFind, findOne: orig.remFindOne, create: orig.remCreate });
    for (const k of ["CALL_ALLOWLIST_NUMBERS", "CALL_DEMO_OTP", "SARVAM_OUTBOUND_WEBHOOK_SECRET", "REMINDER_CRON_SECRET"]) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
    server.close();
  }
});
