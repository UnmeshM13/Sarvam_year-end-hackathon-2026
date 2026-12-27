const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const { computeConsistencySummary } = require("../src/services/consistencyService");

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

test("Phase 1 Consistency: planned rest days preserve streak, missed day breaks it, missed week offers easy restart", () => {
  // Now = Friday 2026-12-25T12:00:00Z (17:30 IST in Asia/Kolkata)
  const now = new Date("2026-12-25T12:00:00Z");
  const profile = {
    workoutDays: ["mon", "wed", "fri"],
    preferredTime: "18:00",
    timezone: "Asia/Kolkata",
  };

  // Completed Mon (Dec 21) and Wed (Dec 23); Tue & Thu are rest days; Fri (today) not done yet
  const streakIntact = computeConsistencySummary({
    profile,
    now,
    workouts: [
      { status: "done", completedAt: new Date("2026-12-21T13:00:00Z") },
      { status: "done", completedAt: new Date("2026-12-23T13:00:00Z") },
    ],
  });
  assert.equal(streakIntact.weeklyGoal, 3);
  assert.equal(streakIntact.thisWeek.completed, 2);
  assert.equal(streakIntact.thisWeek.remaining, 1);
  assert.equal(streakIntact.streakWorkouts, 2);
  assert.equal(streakIntact.missedWeek, false);
  assert.equal(streakIntact.easierRestart.active, false);

  // Missed Wed (Dec 23), only did Mon (Dec 21) -> streak is 0 (past planned day missed)
  const streakBroken = computeConsistencySummary({
    profile,
    now,
    workouts: [{ status: "done", completedAt: new Date("2026-12-21T13:00:00Z") }],
  });
  assert.equal(streakBroken.streakWorkouts, 0);
  assert.equal(streakBroken.thisWeek.completed, 1);

  // Prior workout 2 weeks ago, 0 workouts last week and 0 this week -> easier restart offered
  const missedWeek = computeConsistencySummary({
    profile,
    now,
    workouts: [{ status: "done", completedAt: new Date("2026-12-09T13:00:00Z") }],
  });
  assert.equal(missedWeek.missedWeek, true);
  assert.equal(missedWeek.easierRestart.active, true);
  assert.equal(missedWeek.easierRestart.suggestedMinutes, 10);
});

test("Phase 1 Consistency API: schedule update, GET /api/consistency, and user isolation", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userFindByIdAndUpdate: User.findByIdAndUpdate,
    userCreate: User.create,
    workoutFind: Workout.find,
  };

  const users = [];
  const workouts = [];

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
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.findByIdAndUpdate = async (id, update) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (!found) return null;
    if (update?.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k.startsWith("profile.")) {
          found.profile[k.replace("profile.", "")] = v;
        }
      }
    }
    return found;
  };
  User.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), role: "user", ...data, createdAt: new Date() };
    users.push(doc);
    return doc;
  };
  Workout.find = (q) => {
    const filtered = workouts.filter(
      (w) => String(w.userId) === String(q.userId) && (!q.status || w.status === q.status)
    );
    return {
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered),
    };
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
    const regA = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "consa@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "consb@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    const upd = await reqJson("/api/me", {
      method: "PUT",
      cookie: cookieA,
      body: {
        workoutDays: ["tue", "thu", "sat"],
        preferredTime: "07:30",
        timezone: "America/New_York",
      },
    });
    assert.equal(upd.status, 200);
    assert.deepEqual(upd.json.user.profile.workoutDays, ["tue", "thu", "sat"]);
    assert.equal(upd.json.user.profile.preferredTime, "07:30");
    assert.equal(upd.json.user.profile.timezone, "America/New_York");

    workouts.push({
      _id: new mongoose.Types.ObjectId(),
      userId: regA.json.user.id,
      status: "done",
      completedAt: new Date(),
    });

    const consA = await reqJson("/api/consistency", { cookie: cookieA });
    assert.equal(consA.status, 200);
    assert.equal(consA.json.thisWeek.completed, 1);
    assert.equal(consA.json.schedule.timezone, "America/New_York");

    // User B does not see User A's workout or schedule
    const consB = await reqJson("/api/consistency", { cookie: cookieB });
    assert.equal(consB.status, 200);
    assert.equal(consB.json.thisWeek.completed, 0);
    assert.deepEqual(consB.json.schedule.workoutDays, ["mon", "wed", "fri"]);
  } finally {
    Object.assign(User, {
      findOne: orig.userFindOne,
      findById: orig.userFindById,
      findByIdAndUpdate: orig.userFindByIdAndUpdate,
      create: orig.userCreate,
    });
    Workout.find = orig.workoutFind;
    server.close();
  }
});
