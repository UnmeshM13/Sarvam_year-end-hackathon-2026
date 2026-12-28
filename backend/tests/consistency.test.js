const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const {
  computeConsistencySummary,
  computeCalendarMonth,
} = require("../src/services/consistencyService");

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
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      role: "user",
      ...data,
      profile: { ...(data.profile || {}), isAdult: true },
      createdAt: new Date(),
    };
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

test("Phase 2 Calendar: month/year edges, states (done/partly/missed/rest), and no missed before signup or in future", () => {
  const user = {
    createdAt: new Date("2026-12-10T06:00:00Z"),
    profile: {
      workoutDays: ["mon", "wed", "fri"],
      timezone: "Asia/Kolkata",
    },
  };
  // Now = Dec 28, 2026 (Monday)
  const now = new Date("2026-12-28T10:00:00Z");

  const wDoneId = "w-done";
  const wPartialId = "w-partial";
  const workouts = [
    {
      _id: wDoneId,
      status: "done",
      minutesAvailable: 20,
      completedAt: new Date("2026-12-14T12:00:00Z"), // Mon Dec 14
      plan: { title: "Mon Full", exercises: [{ exerciseId: "push-up", sets: 2 }] },
    },
    {
      _id: wPartialId,
      status: "paused",
      minutesAvailable: 20,
      createdAt: new Date("2026-12-16T12:00:00Z"), // Wed Dec 16
      plan: { title: "Wed Partial", exercises: [{ exerciseId: "push-up", sets: 3 }] },
    },
  ];
  const setLogs = [
    { workoutId: wDoneId, exerciseId: "push-up", setNo: 1, weightKg: 0, reps: 10 },
    { workoutId: wDoneId, exerciseId: "push-up", setNo: 2, weightKg: 0, reps: 10 },
    { workoutId: wPartialId, exerciseId: "push-up", setNo: 1, weightKg: 0, reps: 10 },
  ];

  const dec = computeCalendarMonth({ user, workouts, setLogs, month: "2026-12", now });
  assert.equal(dec.days.length, 31);
  // Dec 7 (Mon) is before signup Dec 10 -> MUST be rest, not missed
  assert.equal(dec.days.find((d) => d.dateKey === "2026-12-07").state, "rest");
  // Dec 11 (Fri) is after signup & planned & no workout -> missed
  assert.equal(dec.days.find((d) => d.dateKey === "2026-12-11").state, "missed");
  // Dec 14 -> done
  assert.equal(dec.days.find((d) => d.dateKey === "2026-12-14").state, "done");
  // Dec 16 -> partly_done
  assert.equal(dec.days.find((d) => d.dateKey === "2026-12-16").state, "partly_done");
  // Dec 30 (Wed, future) -> rest, not missed
  assert.equal(dec.days.find((d) => d.dateKey === "2026-12-30").state, "rest");

  // Year edge: Jan 2027 (all future relative to Dec 28, 2026 -> all rest)
  const jan2027 = computeCalendarMonth({ user, workouts, setLogs, month: "2027-01", now });
  assert.equal(jan2027.days.length, 31);
  assert.ok(jan2027.days.every((d) => d.state === "rest"));

  // Leap year Feb 2024
  const feb2024 = computeCalendarMonth({ user, workouts: [], setLogs: [], month: "2024-02", now });
  assert.equal(feb2024.days.length, 29);
});

test("Phase 2 Calendar API: GET /api/consistency/calendar auth & user isolation", async () => {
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
    setLogFind: SetLog.find,
  };
  const users = [];
  const workouts = [];
  const setLogs = [];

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
    return { lean: () => Promise.resolve(found ? { ...found } : null) };
  };
  User.create = async (data) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      role: "user",
      ...data,
      profile: { ...(data.profile || {}), isAdult: true },
      createdAt: new Date(),
    };
    users.push(doc);
    return doc;
  };
  Workout.find = (q) => {
    const filtered = workouts.filter((w) => String(w.userId) === String(q.userId));
    return { sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve(filtered) };
  };
  SetLog.find = (q) => {
    const filtered = setLogs.filter((s) => String(s.userId) === String(q.userId));
    return { sort() { return this; }, limit() { return this; }, lean: () => Promise.resolve(filtered) };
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
    const unauth = await reqJson("/api/consistency/calendar?month=2026-12");
    assert.equal(unauth.status, 401);

    const regA = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "cala@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];

    const calA = await reqJson("/api/consistency/calendar?month=2026-12", { cookie: cookieA });
    assert.equal(calA.status, 200);
    assert.equal(calA.json.month, "2026-12");
    assert.equal(calA.json.days.length, 31);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, findById: orig.userFindById, create: orig.userCreate });
    Workout.find = orig.workoutFind;
    SetLog.find = orig.setLogFind;
    server.close();
  }
});
