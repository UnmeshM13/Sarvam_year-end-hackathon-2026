const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const { PROGRESSION_CONFIG, roundToStep } = require("../src/progression/config");
const {
  groupSetsByExerciseSession,
  evaluateExerciseProgression,
  buildProgressionSummary,
} = require("../src/progression/engine");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const Exercise = require("../src/models/Exercise");

const EXERCISES = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../data/exercises.json"), "utf8")
);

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

function makeSession(daysAgo, sets, { min = 8, max = 12, hadDiscomfort = false } = {}) {
  return {
    exerciseId: "dumbbell-bench-press",
    workoutId: `w-${daysAgo}`,
    date: new Date(Date.now() - daysAgo * 86400000),
    status: hadDiscomfort ? "stopped" : "done",
    hadDiscomfort,
    targetRepRange: { min, max },
    sets,
    maxWeightKg: Math.max(...sets.map((s) => s.weightKg)),
  };
}

test("roundToStep rounds cleanly to 2.5 kg increments", () => {
  assert.equal(roundToStep(40 * 0.9, 2.5), 35); // 36 -> 35
  assert.equal(roundToStep(30 * 0.9, 2.5), 27.5); // 27 -> 27.5
  assert.equal(roundToStep(0, 2.5), 0);
});

test("Test 10: Sessions completed with missed top reps do NOT increase load", () => {
  const s1 = makeSession(1, [
    { setNo: 1, weightKg: 40, reps: 12 },
    { setNo: 2, weightKg: 40, reps: 10 }, // missed top of 12
  ]);
  const s2 = makeSession(3, [
    { setNo: 1, weightKg: 40, reps: 12 },
    { setNo: 2, weightKg: 40, reps: 12 },
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "keep");
  assert.equal(res.suggestedWeightKg, 40);
});

test("Missing min reps twice in a row reduces load by ~10%", () => {
  const s1 = makeSession(1, [
    { setNo: 1, weightKg: 40, reps: 6 },
    { setNo: 2, weightKg: 40, reps: 7 },
  ]);
  const s2 = makeSession(3, [
    { setNo: 1, weightKg: 40, reps: 7 },
    { setNo: 2, weightKg: 40, reps: 8 },
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "reduce");
  assert.equal(res.suggestedWeightKg, 35);
  assert.match(res.reason, /10%/);
});

test("Two clean sessions at top of rep range with RIR >= 2 increase by 2.5 kg", () => {
  const s1 = makeSession(1, [
    { setNo: 1, weightKg: 40, reps: 12, rir: 2 },
    { setNo: 2, weightKg: 40, reps: 12, rir: 3 },
  ]);
  const s2 = makeSession(4, [
    { setNo: 1, weightKg: 40, reps: 12, rir: 2 },
    { setNo: 2, weightKg: 40, reps: 12 }, // optional RIR omitted
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "increase");
  assert.equal(res.suggestedWeightKg, 42.5);
});

test("Top reps hit but RIR < 2 keeps load", () => {
  const s1 = makeSession(1, [
    { setNo: 1, weightKg: 40, reps: 12, rir: 1 },
    { setNo: 2, weightKg: 40, reps: 12, rir: 2 },
  ]);
  const s2 = makeSession(3, [
    { setNo: 1, weightKg: 40, reps: 12, rir: 2 },
    { setNo: 2, weightKg: 40, reps: 12, rir: 2 },
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "keep");
  assert.equal(res.suggestedWeightKg, 40);
  assert.match(res.reason, /RIR/);
});

test("Discomfort in recent session blocks weight increase", () => {
  const s1 = makeSession(
    1,
    [
      { setNo: 1, weightKg: 40, reps: 12, rir: 3 },
      { setNo: 2, weightKg: 40, reps: 12, rir: 3 },
    ],
    { hadDiscomfort: true }
  );
  const s2 = makeSession(3, [
    { setNo: 1, weightKg: 40, reps: 12, rir: 3 },
    { setNo: 2, weightKg: 40, reps: 12, rir: 3 },
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "keep");
  assert.equal(res.suggestedWeightKg, 40);
});

test("7+ day comeback break reduces load ~10%", () => {
  const s1 = makeSession(10, [
    { setNo: 1, weightKg: 30, reps: 12, rir: 3 },
    { setNo: 2, weightKg: 30, reps: 12, rir: 3 },
  ]);
  const s2 = makeSession(12, [
    { setNo: 1, weightKg: 30, reps: 12, rir: 3 },
    { setNo: 2, weightKg: 30, reps: 12, rir: 3 },
  ]);

  const res = evaluateExerciseProgression({
    sessions: [s1, s2],
    daysSinceLastWorkout: 10,
    targetRepRange: { min: 8, max: 12 },
  });
  assert.equal(res.action, "reduce");
  assert.equal(res.suggestedWeightKg, 27.5);
});

test("groupSetsByExerciseSession and buildProgressionSummary compute real history", () => {
  const w1 = {
    _id: new mongoose.Types.ObjectId(),
    status: "done",
    completedAt: new Date(Date.now() - 3 * 86400000),
    createdAt: new Date(Date.now() - 3 * 86400000),
    plan: { exercises: [{ exerciseId: "dumbbell-bench-press", repRange: { min: 8, max: 10 } }] },
  };
  const w2 = {
    _id: new mongoose.Types.ObjectId(),
    status: "done",
    completedAt: new Date(Date.now() - 1 * 86400000),
    createdAt: new Date(Date.now() - 1 * 86400000),
    plan: { exercises: [{ exerciseId: "dumbbell-bench-press", repRange: { min: 8, max: 10 } }] },
  };
  const logs = [
    { exerciseId: "dumbbell-bench-press", workoutId: w1._id, setNo: 1, weightKg: 20, reps: 10, rir: 2 },
    { exerciseId: "dumbbell-bench-press", workoutId: w1._id, setNo: 2, weightKg: 20, reps: 10, rir: 2 },
    { exerciseId: "dumbbell-bench-press", workoutId: w2._id, setNo: 1, weightKg: 20, reps: 10, rir: 2, rpe: 8 },
    { exerciseId: "dumbbell-bench-press", workoutId: w2._id, setNo: 2, weightKg: 20, reps: 10, rir: 3, rpe: 7.5 },
  ];

  const grouped = groupSetsByExerciseSession([w1, w2], logs, PROGRESSION_CONFIG.defaultRepRange);
  assert.equal(grouped.get("dumbbell-bench-press").length, 2);

  const summary = buildProgressionSummary({
    workouts: [w1, w2],
    setLogs: logs,
    exercises: EXERCISES,
    daysSinceLastWorkout: 1,
  });
  assert.equal(summary["dumbbell-bench-press"].action, "increase");
  assert.equal(summary["dumbbell-bench-press"].suggestedWeightKg, 22.5);
  assert.equal(summary["dumbbell-bench-press"].history.length, 2);
});

test("Timed hold progression uses seconds (never 8-12 reps) and populates chart history", () => {
  const w1 = {
    _id: new mongoose.Types.ObjectId(),
    status: "done",
    completedAt: new Date(Date.now() - 3 * 86400000),
    createdAt: new Date(Date.now() - 3 * 86400000),
  };
  const w2 = {
    _id: new mongoose.Types.ObjectId(),
    status: "done",
    completedAt: new Date(Date.now() - 1 * 86400000),
    createdAt: new Date(Date.now() - 1 * 86400000),
  };
  const plankLogs = [
    { exerciseId: "plank", workoutId: w1._id, setNo: 1, weightKg: 0, durationSeconds: 45, rir: 2 },
    { exerciseId: "plank", workoutId: w2._id, setNo: 1, weightKg: 0, durationSeconds: 45, rir: 2 },
  ];
  const summary = buildProgressionSummary({
    workouts: [w1, w2],
    setLogs: plankLogs,
    exercises: [{ slug: "plank", name: "Forearm Plank", equipment: ["bodyweight"], movement: "core_brace" }],
    daysSinceLastWorkout: 1,
  });
  const plank = summary.plank;
  assert.equal(plank.isTimed, true);
  assert.equal(plank.action, "increase");
  assert.equal(plank.lastDurationSeconds, 45);
  assert.equal(plank.suggestedDurationSeconds, 50);
  assert.equal(plank.targetRepRange, null);
  assert.ok(!plank.reason.includes("reps"));
  assert.equal(plank.history[0].avgDurationSeconds, 45);
  assert.equal(plank.history[1].totalDurationSeconds, 45);
});

test("Progression API: auth required, owner isolation, plan integration & RPE/RIR update", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userCreate: User.create,
    workoutFind: Workout.find,
    workoutFindOne: Workout.findOne,
    workoutCreate: Workout.create,
    setLogFind: SetLog.find,
    setLogFindOneAndUpdate: SetLog.findOneAndUpdate,
    exerciseFind: Exercise.find,
  };

  const users = new Map();
  const workouts = [];
  const setLogs = [];

  User.findOne = (q) => {
    const found = Array.from(users.values()).find((u) => u.email === q.email) || null;
    return {
      select: () => Promise.resolve(found ? { ...found } : null),
      lean: () => Promise.resolve(found ? { ...found } : null),
    };
  };
  User.findById = (id) => {
    const found = users.get(String(id)) || null;
    return { lean: () => Promise.resolve(found) };
  };
  User.create = async (data) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      ...data,
      profile: { ...(data.profile || {}), isAdult: true },
      createdAt: new Date(),
    };
    users.set(String(doc._id), doc);
    return doc;
  };
  Workout.find = (q) => {
    const filtered = workouts.filter((w) => String(w.userId) === String(q.userId));
    return {
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered),
    };
  };
  Workout.findOne = (q) => {
    const found =
      workouts.find(
        (w) => String(w._id) === String(q._id) && String(w.userId) === String(q.userId)
      ) || null;
    if (found && typeof found.save !== "function") {
      found.save = async function save() { return this; };
    }
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  Workout.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
    workouts.push(doc);
    return doc;
  };
  SetLog.find = (q) => {
    const filtered = setLogs.filter(
      (s) =>
        String(s.userId) === String(q.userId) &&
        (!q.exerciseId || s.exerciseId === q.exerciseId)
    );
    return {
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered),
    };
  };
  SetLog.findOneAndUpdate = async (q, update) => {
    const found = setLogs.find(
      (s) =>
        String(s._id) === String(q._id) &&
        String(s.workoutId) === String(q.workoutId) &&
        String(s.userId) === String(q.userId)
    );
    if (!found) return null;
    if (update.$set) Object.assign(found, update.$set);
    if (update.$unset) {
      for (const k of Object.keys(update.$unset)) delete found[k];
    }
    return found;
  };
  Exercise.find = () => ({
    lean: () => Promise.resolve(EXERCISES),
    sort: () => ({ lean: () => Promise.resolve(EXERCISES) }),
  });

  async function reqJson(pathname, { method = "GET", body, cookie } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (cookie) headers["Cookie"] = cookie;
    const res = await fetch(`${baseUrl}${pathname}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return { status: res.status, json: await res.json(), headers: res.headers };
  }

  try {
    const unauth = await reqJson("/api/progression");
    assert.equal(unauth.status, 401);

    const regA = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "progA@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];
    const userAId = regA.json.user.id;

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "progB@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    // Seed two clean completed sessions for User A on goblet-squat (general goal -> 10-12 reps)
    const w1 = {
      _id: new mongoose.Types.ObjectId(),
      userId: userAId,
      status: "done",
      completedAt: new Date(Date.now() - 4 * 86400000),
      createdAt: new Date(Date.now() - 4 * 86400000),
      plan: { exercises: [{ exerciseId: "goblet-squat", repRange: { min: 10, max: 12 } }] },
    };
    const w2 = {
      _id: new mongoose.Types.ObjectId(),
      userId: userAId,
      status: "done",
      completedAt: new Date(Date.now() - 12 * 3600000),
      createdAt: new Date(Date.now() - 12 * 3600000),
      plan: { exercises: [{ exerciseId: "goblet-squat", repRange: { min: 10, max: 12 } }] },
    };
    workouts.push(w1, w2);

    const sId = new mongoose.Types.ObjectId();
    setLogs.push(
      { _id: new mongoose.Types.ObjectId(), userId: userAId, workoutId: w1._id, exerciseId: "goblet-squat", setNo: 1, weightKg: 16, reps: 12, rir: 2 },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, workoutId: w1._id, exerciseId: "goblet-squat", setNo: 2, weightKg: 16, reps: 12, rir: 2 },
      { _id: sId, userId: userAId, workoutId: w2._id, exerciseId: "goblet-squat", setNo: 1, weightKg: 16, reps: 12, rir: 2 },
      { _id: new mongoose.Types.ObjectId(), userId: userAId, workoutId: w2._id, exerciseId: "goblet-squat", setNo: 2, weightKg: 16, reps: 12, rir: 3 }
    );

    const progA = await reqJson("/api/progression", { cookie: cookieA });
    assert.equal(progA.status, 200);
    assert.equal(progA.json.exercises.length, 1);
    assert.equal(progA.json.exercises[0].action, "increase");
    assert.equal(progA.json.exercises[0].suggestedWeightKg, 17.5);

    // User B sees NO progression records from User A
    const progB = await reqJson("/api/progression", { cookie: cookieB });
    assert.equal(progB.status, 200);
    assert.equal(progB.json.exercises.length, 0);

    // Plan for User A with dumbbells embeds suggestedWeightKg & progressionReason
    const planRes = await reqJson("/api/plan", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 30, equipment: ["dumbbells"], save: true },
    });
    assert.equal(planRes.status, 200);
    const goblet = planRes.json.plan.exercises.find((e) => e.exerciseId === "goblet-squat");
    assert.ok(goblet, "Expected goblet-squat in dumbbell plan");
    assert.equal(goblet.suggestedWeightKg, 17.5);
    assert.equal(goblet.progressionAction, "increase");
    assert.ok(goblet.progressionReason.includes("17.5"));

    // User B cannot update User A's set RPE/RIR
    const crossPatch = await reqJson(`/api/workouts/${w2._id}/sets/${sId}`, {
      method: "PATCH",
      cookie: cookieB,
      body: { rpe: 9 },
    });
    assert.equal(crossPatch.status, 404);

    // User A can update own set RPE/RIR
    const ownPatch = await reqJson(`/api/workouts/${w2._id}/sets/${sId}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { rpe: 8, rir: 2 },
    });
    assert.equal(ownPatch.status, 200);
    assert.equal(ownPatch.json.set.rpe, 8);
    assert.equal(ownPatch.json.set.rir, 2);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, findById: orig.userFindById, create: orig.userCreate });
    Object.assign(Workout, { find: orig.workoutFind, findOne: orig.workoutFindOne, create: orig.workoutCreate });
    Object.assign(SetLog, { find: orig.setLogFind, findOneAndUpdate: orig.setLogFindOneAndUpdate });
    Object.assign(Exercise, { find: orig.exerciseFind });
    server.close();
  }
});
