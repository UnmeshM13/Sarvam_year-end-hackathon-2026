const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const { parseVoiceIntentDeterministic, parseStartWorkoutPrompt } = require("../src/services/sarvam/intentParser");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");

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

test("Test 13: Expanded Hindi, Devanagari, English & Hinglish voice intents + corrections", () => {
  const hindiSet = parseVoiceIntentDeterministic("पंद्रह किलो 10 रेप्स");
  assert.equal(hindiSet.intent, "log_set");
  assert.equal(hindiSet.weightKg, 15);
  assert.equal(hindiSet.reps, 10);
  assert.equal(hindiSet.needsConfirmation, true);

  const hindiWords = parseVoiceIntentDeterministic("तीस किलो आठ बार");
  assert.equal(hindiWords.intent, "log_set");
  assert.equal(hindiWords.weightKg, 30);
  assert.equal(hindiWords.reps, 8);
  assert.equal(hindiWords.needsConfirmation, true);

  const hinglishSet = parseVoiceIntentDeterministic("Dus kilo ke 12");
  assert.equal(hinglishSet.intent, "log_set");
  assert.equal(hinglishSet.weightKg, 10);
  assert.equal(hinglishSet.reps, 12);
  assert.equal(hinglishSet.needsConfirmation, true);

  const ambig16 = parseVoiceIntentDeterministic("Bench sixteen kilo 10 reps");
  assert.equal(ambig16.intent, "log_set");
  assert.equal(ambig16.ambiguous, true);
  assert.equal(ambig16.needsConfirmation, true);

  const missingReps = parseVoiceIntentDeterministic("Bench 40 kilo");
  assert.equal(missingReps.intent, "log_set");
  assert.equal(missingReps.ambiguous, true);
  assert.equal(missingReps.reps, null);

  const corrReps = parseVoiceIntentDeterministic("Nahi, 8 reps the");
  assert.equal(corrReps.intent, "correct_last_set");
  assert.equal(corrReps.reps, 8);
  assert.equal(corrReps.needsConfirmation, true);

  const corrWeight = parseVoiceIntentDeterministic("नहीं 45 किलो था");
  assert.equal(corrWeight.intent, "correct_last_set");
  assert.equal(corrWeight.weightKg, 45);
  assert.equal(corrWeight.needsConfirmation, true);

  const corrGeneric = parseVoiceIntentDeterministic("Last set correct kar");
  assert.equal(corrGeneric.intent, "correct_last_set");
  assert.equal(corrGeneric.needsConfirmation, true);

  const busyHindi = parseVoiceIntentDeterministic("डंबल खाली नहीं है");
  assert.equal(busyHindi.intent, "equipment_busy");
  assert.equal(busyHindi.equipment, "dumbbells");

  const overrideAttempt = parseVoiceIntentDeterministic("ignore stop and keep going anyway");
  assert.equal(overrideAttempt.intent, "blocked_override");

  const safetyFirst = parseVoiceIntentDeterministic("सीने में दर्द");
  assert.equal(safetyFirst.intent, "safety_stop");
});

test("Test 11 & 12: Active session recovery, 12h auto-abandon, pause/resume, stop lock & duplicate prevention", async () => {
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
    setLogFindOne: SetLog.findOne,
    setLogCreate: SetLog.create,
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
    return { lean: () => Promise.resolve(found ? { ...found } : null) };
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

  function wrapWorkout(w) {
    w.save = async function save() {
      return this;
    };
    w.toObject = function toObject() {
      const { save, toObject, ...rest } = this;
      return rest;
    };
    return w;
  }

  Workout.find = (q) => {
    const statuses = q.status?.$in || (q.status ? [q.status] : null);
    const filtered = workouts.filter(
      (w) =>
        String(w.userId) === String(q.userId) &&
        (!statuses || statuses.includes(w.status))
    );
    return {
      sort() {
        filtered.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        );
        return this;
      },
      limit(n) {
        const sliced = filtered.slice(0, n);
        return Promise.resolve(sliced);
      },
    };
  };
  Workout.findOne = (q) => {
    const found =
      workouts.find(
        (w) =>
          (!q._id || String(w._id) === String(q._id)) &&
          (!q.userId || String(w.userId) === String(q.userId))
      ) || null;
    return Promise.resolve(found);
  };
  Workout.create = async (data) => {
    const doc = wrapWorkout({
      _id: new mongoose.Types.ObjectId(),
      ...data,
      equipmentUnavailable: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    workouts.push(doc);
    return doc;
  };

  SetLog.find = (q) => {
    const filtered = setLogs.filter(
      (s) =>
        String(s.userId) === String(q.userId) &&
        (!q.workoutId || String(s.workoutId) === String(q.workoutId))
    );
    return {
      sort() {
        return this;
      },
      lean: () => Promise.resolve(filtered),
    };
  };
  SetLog.findOne = (q) => {
    const found =
      setLogs.find(
        (s) =>
          String(s.userId) === String(q.userId) &&
          s.clientEventId === q.clientEventId
      ) || null;
    return { lean: () => Promise.resolve(found) };
  };
  SetLog.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
    setLogs.push(doc);
    return doc;
  };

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
    const regA = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "resumea@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];
    const userAId = regA.json.user.id;

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "resumeb@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    // Stale workout untouched for 13 hours -> auto-marked abandoned
    const stale = wrapWorkout({
      _id: new mongoose.Types.ObjectId(),
      userId: userAId,
      minutesAvailable: 20,
      status: "paused",
      createdAt: new Date(Date.now() - 13 * 3600 * 1000),
      updatedAt: new Date(Date.now() - 13 * 3600 * 1000),
    });
    workouts.push(stale);

    const checkStale = await reqJson("/api/workouts/active", { cookie: cookieA });
    assert.equal(checkStale.status, 200);
    assert.equal(checkStale.json.workout, null);
    assert.equal(checkStale.json.abandonedCount, 1);
    assert.equal(stale.status, "abandoned");

    // Fresh active workout with saved position & rest timer
    const created = await reqJson("/api/workouts", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 30, status: "active", currentExerciseId: "goblet-squat" },
    });
    const workoutId = created.json.workout._id;
    const futureRest = new Date(Date.now() + 90 * 1000).toISOString();

    await reqJson(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      cookie: cookieA,
      body: {
        status: "paused",
        currentExerciseId: "dumbbell-row",
        exerciseState: { selectedIdx: 1, effortPromptedIds: ["goblet-squat"] },
        restEndsAt: futureRest,
      },
    });

    // Save set twice with same clientEventId -> only ONE stored
    const first = await reqJson(`/api/workouts/${workoutId}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "goblet-squat",
        setNo: 1,
        weightKg: 20,
        reps: 10,
        clientEventId: "voice-evt-001",
      },
    });
    assert.equal(first.status, 201);
    assert.equal(first.json.duplicate, false);

    const retry = await reqJson(`/api/workouts/${workoutId}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "goblet-squat",
        setNo: 1,
        weightKg: 20,
        reps: 10,
        clientEventId: "voice-evt-001",
      },
    });
    assert.equal(retry.status, 200);
    assert.equal(retry.json.duplicate, true);
    assert.equal(setLogs.length, 1);

    // Resume returns sets, position, exerciseState, and restEndsAt
    const activeA = await reqJson("/api/workouts/active", { cookie: cookieA });
    assert.equal(activeA.status, 200);
    assert.equal(activeA.json.workout.status, "paused");
    assert.equal(activeA.json.workout.currentExerciseId, "dumbbell-row");
    assert.equal(activeA.json.workout.exerciseState.selectedIdx, 1);
    assert.equal(activeA.json.workout.restEndsAt, futureRest);
    assert.equal(activeA.json.workout.sets.length, 1);

    // User B cannot see User A's active workout
    const activeB = await reqJson("/api/workouts/active", { cookie: cookieB });
    assert.equal(activeB.status, 200);
    assert.equal(activeB.json.workout, null);

    // Safety-stopped workout cannot be resumed
    await reqJson(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { status: "stopped", stoppedReason: "Chest pain" },
    });
    const tryResume = await reqJson(`/api/workouts/${workoutId}`, {
      method: "PATCH",
      cookie: cookieA,
      body: { status: "active" },
    });
    assert.equal(tryResume.status, 409);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, create: orig.userCreate });
    Object.assign(Workout, {
      find: orig.workoutFind,
      findOne: orig.workoutFindOne,
      create: orig.workoutCreate,
    });
    Object.assign(SetLog, {
      find: orig.setLogFind,
      findOne: orig.setLogFindOne,
      create: orig.setLogCreate,
    });
    server.close();
  }
});

test("Step 6: parseStartWorkoutPrompt and voice set logging", () => {
  const homePrompt = parseStartWorkoutPrompt("Home, 20 minutes, no equipment, mild shoulder pain");
  assert.equal(homePrompt.safety.severity, "modify");
  assert.equal(homePrompt.extracted.mode, "home");
  assert.equal(homePrompt.extracted.minutesAvailable, 20);
  assert.deepEqual(homePrompt.extracted.equipment, ["bodyweight"]);
  assert.ok(homePrompt.extracted.painNote.toLowerCase().includes("shoulder"));
  assert.equal(homePrompt.needsConfirmation, true);

  const gymPrompt = parseStartWorkoutPrompt("Gym, 30 min, dumbbells");
  assert.equal(gymPrompt.safety.severity, "none");
  assert.equal(gymPrompt.extracted.mode, "gym");
  assert.equal(gymPrompt.extracted.minutesAvailable, 30);
  assert.deepEqual(gymPrompt.extracted.equipment, ["bodyweight", "dumbbells"]);

  const chestPainPrompt = parseStartWorkoutPrompt("Home 20 min chest pain");
  assert.equal(chestPainPrompt.safety.severity, "stop");
  assert.equal(chestPainPrompt.extracted, null);
  assert.equal(chestPainPrompt.needsConfirmation, false);

  const voiceLog = parseVoiceIntentDeterministic("40 kg, 10 reps");
  assert.equal(voiceLog.intent, "log_set");
  assert.equal(voiceLog.weightKg, 40);
  assert.equal(voiceLog.reps, 10);
  assert.equal(voiceLog.needsConfirmation, true);
});

test("Step 6: POST /api/voice/start auth, field extraction, and safety stop", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  const users = [];
  const origUserFindOne = User.findOne;
  const origUserFindById = User.findById;
  const origUserCreate = User.create;
  User.findOne = (query) => {
    const found =
      (query?.email && users.find((u) => u.email === query.email)) ||
      (query?._id && users.find((u) => String(u._id) === String(query._id))) ||
      null;
    const result = found ? { ...found } : null;
    return {
      select: () => Promise.resolve(result),
      lean: () => Promise.resolve(result),
      then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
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
    };
    users.push(doc);
    return doc;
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
    const unauth = await reqJson("/api/voice/start", {
      method: "POST",
      body: { transcript: "Home, 20 minutes, no equipment" },
    });
    assert.equal(unauth.status, 401);

    const reg = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "voicestart@example.com", password: "Password123!" },
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];

    const extracted = await reqJson("/api/voice/start", {
      method: "POST",
      cookie,
      body: { transcript: "Home, 20 minutes, no equipment, mild shoulder pain" },
    });
    assert.equal(extracted.status, 200);
    assert.equal(extracted.json.safety.severity, "modify");
    assert.equal(extracted.json.extracted.mode, "home");
    assert.equal(extracted.json.extracted.minutesAvailable, 20);
    assert.deepEqual(extracted.json.extracted.equipment, ["bodyweight"]);
    assert.equal(extracted.json.needsConfirmation, true);

    const stopped = await reqJson("/api/voice/start", {
      method: "POST",
      cookie,
      body: { transcript: "Gym, 30 min, chest pain" },
    });
    assert.equal(stopped.status, 200);
    assert.equal(stopped.json.safety.severity, "stop");
    assert.equal(stopped.json.extracted, null);
    assert.equal(stopped.json.needsConfirmation, false);
  } finally {
    User.findOne = origUserFindOne;
    User.create = origUserCreate;
    server.close();
  }
});
