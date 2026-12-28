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
  computeWorkoutProgressStats,
  validateAiProgressNote,
  generateProgressNoteText,
} = require("../src/services/progressNoteService");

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

test("Progress stats: first workout, improvement, drop, timed hold, and Sarvam validation", async () => {
  const firstWorkout = {
    _id: "w1",
    status: "done",
    createdAt: new Date("2026-12-20T10:00:00Z"),
    plan: {
      exercises: [
        { exerciseId: "goblet-squat", name: "Goblet Squat", sets: 2 },
        { exerciseId: "plank", name: "Plank", sets: 1 },
      ],
    },
  };
  const firstSets = [
    { exerciseId: "goblet-squat", weightKg: 20, reps: 10 },
    { exerciseId: "goblet-squat", weightKg: 20, reps: 10 },
    { exerciseId: "plank", weightKg: 0, reps: 0, durationSeconds: 30 },
  ];

  const firstStats = computeWorkoutProgressStats(firstWorkout, firstSets, []);
  assert.equal(firstStats.totalSets, 3);
  assert.equal(firstStats.exercises[0].status, "first_session");
  assert.equal(firstStats.exercises[0].plannedSets, 2);
  assert.equal(firstStats.exercises[0].completedSets, 2);
  assert.equal(firstStats.exercises[0].totalReps, 20);
  assert.equal(firstStats.exercises[0].topWeightKg, 20);
  assert.equal(firstStats.exercises[1].totalHoldSeconds, 30);

  // Improvement session
  const secondWorkout = {
    _id: "w2",
    status: "done",
    createdAt: new Date("2026-12-22T10:00:00Z"),
    plan: firstWorkout.plan,
  };
  const improvedSets = [
    { exerciseId: "goblet-squat", weightKg: 22.5, reps: 10 },
    { exerciseId: "goblet-squat", weightKg: 22.5, reps: 10 },
    { exerciseId: "plank", weightKg: 0, reps: 0, durationSeconds: 40 },
  ];
  const improvedStats = computeWorkoutProgressStats(secondWorkout, improvedSets, [
    { ...firstWorkout, sets: firstSets },
  ]);
  assert.equal(improvedStats.exercises[0].status, "improved");
  assert.equal(improvedStats.exercises[0].weightDeltaKg, 2.5);
  assert.equal(improvedStats.exercises[1].status, "improved");
  assert.equal(improvedStats.exercises[1].holdSecondsDelta, 10);

  // Drop session
  const dropWorkout = {
    _id: "w3",
    status: "done",
    createdAt: new Date("2026-12-24T10:00:00Z"),
    plan: firstWorkout.plan,
  };
  const dropSets = [
    { exerciseId: "goblet-squat", weightKg: 17.5, reps: 8 },
  ];
  const dropStats = computeWorkoutProgressStats(dropWorkout, dropSets, [
    { ...secondWorkout, sets: improvedSets },
  ]);
  assert.equal(dropStats.exercises[0].status, "dropped");
  assert.equal(dropStats.exercises[0].weightDeltaKg, -5);
  assert.equal(dropStats.exercises[0].plannedSets, 2);
  assert.equal(dropStats.exercises[0].completedSets, 1);

  // Rejects invented numbers from AI and falls back to template
  const badCheck = validateAiProgressNote(
    "Great job hitting 99 kg today!",
    improvedStats
  );
  assert.equal(badCheck.valid, false);

  const fallbackNote = await generateProgressNoteText(dropStats, "en", {
    chatFn: async () => ({
      choices: [{ message: { content: "You lifted 999 kg!" } }],
    }),
  });
  assert.equal(fallbackNote.source, "template");
  assert.ok(fallbackNote.text.includes("-5 kg"));
  assert.ok(fallbackNote.text.length <= 200);

  // Accepts valid AI note with only numbers from stats
  const validNote = await generateProgressNoteText(improvedStats, "en", {
    chatFn: async () => ({
      choices: [{ message: { content: "Goblet Squat top weight rose +2.5 kg to 22.5 kg across 2/2 sets." } }],
    }),
  });
  assert.equal(validNote.source, "sarvam");
  assert.ok(validNote.text.length <= 200);
});

test("Workout finish, unfinished workout, set deletion updates stats/note, and owner isolation", async () => {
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
    workoutFindOne: Workout.findOne,
    workoutCreate: Workout.create,
    setLogFind: SetLog.find,
    setLogFindOne: SetLog.findOne,
    setLogCount: SetLog.countDocuments,
    setLogCreate: SetLog.create,
    setLogFindOneAndDelete: SetLog.findOneAndDelete,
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
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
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

  function wrapWorkout(w) {
    w.save = async function save() { return this; };
    w.toObject = function toObject() {
      const { save, toObject, ...rest } = this;
      return rest;
    };
    return w;
  }

  Workout.find = (q) => {
    const filtered = workouts.filter((w) => {
      if (q.userId && String(w.userId) !== String(q.userId)) return false;
      if (q.status && typeof q.status === "string" && w.status !== q.status) return false;
      if (q._id?.$ne && String(w._id) === String(q._id.$ne)) return false;
      return true;
    });
    return {
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered.map((w) => w.toObject())),
      then: (resolve, reject) => Promise.resolve(filtered).then(resolve, reject),
    };
  };
  Workout.findOne = (q) => {
    const found = workouts.find(
      (w) => String(w._id) === String(q._id) && String(w.userId) === String(q.userId)
    ) || null;
    return {
      lean: () => Promise.resolve(found ? found.toObject() : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  Workout.create = async (data) => {
    const doc = wrapWorkout({
      _id: new mongoose.Types.ObjectId(),
      equipmentUnavailable: [],
      progressStats: null,
      progressNote: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    });
    workouts.push(doc);
    return doc;
  };

  SetLog.find = (q) => {
    const filtered = setLogs.filter((s) => {
      if (q.userId && String(s.userId) !== String(q.userId)) return false;
      if (q.workoutId?.$in) return q.workoutId.$in.some((id) => String(id) === String(s.workoutId));
      if (q.workoutId && String(s.workoutId) !== String(q.workoutId)) return false;
      return true;
    });
    return {
      sort() { return this; },
      lean: () => Promise.resolve(filtered.map((s) => ({ ...s }))),
      then: (resolve, reject) => Promise.resolve(filtered).then(resolve, reject),
    };
  };
  SetLog.findOne = (q) => {
    const found = setLogs.find(
      (s) => String(s.userId) === String(q.userId) && s.clientEventId === q.clientEventId
    ) || null;
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  SetLog.countDocuments = async (q) =>
    setLogs.filter(
      (s) =>
        (!q.workoutId || String(s.workoutId) === String(q.workoutId)) &&
        (!q.userId || String(s.userId) === String(q.userId))
    ).length;
  SetLog.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
    setLogs.push(doc);
    return doc;
  };
  SetLog.findOneAndDelete = async (q) => {
    const idx = setLogs.findIndex(
      (s) =>
        String(s._id) === String(q._id) &&
        String(s.workoutId) === String(q.workoutId) &&
        String(s.userId) === String(q.userId)
    );
    if (idx === -1) return null;
    return setLogs.splice(idx, 1)[0];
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
      body: { email: "notea@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "noteb@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    const wRes = await reqJson("/api/workouts", {
      method: "POST",
      cookie: cookieA,
      body: {
        minutesAvailable: 20,
        status: "active",
        plan: { exercises: [{ exerciseId: "goblet-squat", name: "Goblet Squat", sets: 2 }] },
      },
    });
    const wid = wRes.json.workout._id;

    const s1 = await reqJson(`/api/workouts/${wid}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: { exerciseId: "goblet-squat", setNo: 1, weightKg: 20, reps: 10, clientEventId: "pn-1" },
    });
    await reqJson(`/api/workouts/${wid}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: { exerciseId: "goblet-squat", setNo: 2, weightKg: 25, reps: 8, clientEventId: "pn-2" },
    });

    // Unfinished (paused) workout does NOT get progressNote
    const paused = await reqJson(`/api/workouts/${wid}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { status: "paused" },
    });
    assert.equal(paused.status, 200);
    assert.equal(paused.json.workout.progressStats, null);
    assert.equal(paused.json.workout.progressNote, null);

    // Finish workout -> generates progressStats and progressNote
    const finished = await reqJson(`/api/workouts/${wid}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { status: "done" },
    });
    assert.equal(finished.status, 200);
    assert.equal(finished.json.workout.progressStats.totalSets, 2);
    assert.equal(finished.json.workout.progressStats.exercises[0].topWeightKg, 25);
    assert.ok(finished.json.workout.progressNote.text.length > 0);

    // User B cannot delete User A's set
    const forbiddenDel = await reqJson(`/api/workouts/${wid}/sets/${s1.json.set._id}`, {
      method: "DELETE",
      cookie: cookieB,
    });
    assert.equal(forbiddenDel.status, 404);

    // User A deletes set 1 -> progressStats & progressNote update
    const deleted = await reqJson(`/api/workouts/${wid}/sets/${s1.json.set._id}`, {
      method: "DELETE",
      cookie: cookieA,
    });
    assert.equal(deleted.status, 200);
    assert.equal(deleted.json.workout.progressStats.totalSets, 1);
    assert.equal(deleted.json.workout.progressStats.exercises[0].totalReps, 8);
  } finally {
    Object.assign(User, {
      findOne: orig.userFindOne,
      findById: orig.userFindById,
      create: orig.userCreate,
    });
    Object.assign(Workout, {
      find: orig.workoutFind,
      findOne: orig.workoutFindOne,
      create: orig.workoutCreate,
    });
    Object.assign(SetLog, {
      find: orig.setLogFind,
      findOne: orig.setLogFindOne,
      countDocuments: orig.setLogCount,
      create: orig.setLogCreate,
      findOneAndDelete: orig.setLogFindOneAndDelete,
    });
    server.close();
  }
});
