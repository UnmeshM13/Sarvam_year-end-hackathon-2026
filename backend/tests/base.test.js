const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const fs = require("node:fs");
const path = require("node:path");

const { loadConfig, setConfigForTests, REQUIRED_MODEL_VARS } = require("../src/config/env");
const { checkSafety } = require("../src/safety/rules");
const { buildWorkoutPlan, findSwaps } = require("../src/planner/planner");
const { parseVoiceIntentDeterministic } = require("../src/services/sarvam/intentParser");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const Exercise = require("../src/models/Exercise");

const EXERCISES = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../data/exercises.json"), "utf8")
);

function makeValidEnv(overrides = {}) {
  return {
    SARVAM_API_KEY: "test-key",
    SARVAM_BASE_URL: "http://127.0.0.1:9", // unreachable on purpose for offline safety test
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
    ...overrides,
  };
}

function startServer() {
  const app = createApp();
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function reqJson(baseUrl, pathname, { method = "GET", body, cookie, origin } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (cookie) headers["Cookie"] = cookie;
  if (origin) headers["Origin"] = origin;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json, headers: res.headers };
}

test("Test 25: Missing any required model env variable refuses startup", () => {
  for (const key of REQUIRED_MODEL_VARS) {
    const env = makeValidEnv();
    delete env[key];
    assert.throws(
      () => loadConfig(env, { loadFile: false }),
      /Invalid or missing environment variables/,
      `Expected loadConfig to throw when ${key} is missing`
    );
  }
});

test("Test 1: 10, 20, 60 minute plans never exceed limit", () => {
  for (const minutes of [10, 20, 60]) {
    const plan = buildWorkoutPlan({
      exercises: EXERCISES,
      minutesAvailable: minutes,
      equipment: ["dumbbells", "barbell", "bench", "cable", "machine"],
      goal: "muscle",
    });
    assert.ok(plan.estimatedMinutes <= minutes, `Expected ${plan.estimatedMinutes} <= ${minutes}`);
    assert.ok(plan.exercises.length >= 1, "Expected at least one exercise");
    assert.ok(plan.warmup.minutes >= 2, "Expected warm-up minutes");
  }
});

test("Test 2: Only dumbbells listed suggests no other equipment (bodyweight allowed)", () => {
  const plan = buildWorkoutPlan({
    exercises: EXERCISES,
    minutesAvailable: 30,
    equipment: ["dumbbells"],
  });
  for (const ex of plan.exercises) {
    for (const eq of ex.equipment) {
      assert.ok(
        eq === "dumbbells" || eq === "bodyweight",
        `Unexpected equipment '${eq}' in ${ex.name}`
      );
    }
  }

  const swaps = findSwaps({
    exercises: EXERCISES,
    targetSlug: "dumbbell-bench-press",
    equipment: ["dumbbells"],
  });
  assert.ok(swaps.length >= 1);
  for (const s of swaps) {
    for (const eq of s.equipment) {
      assert.ok(eq === "dumbbells" || eq === "bodyweight");
    }
  }
});

test("Test 9: Comeback mode after 10 days reduces sets and adds welcome message", () => {
  const regular = buildWorkoutPlan({
    exercises: EXERCISES,
    minutesAvailable: 45,
    equipment: ["dumbbells", "bench"],
    goal: "strength",
    comebackDaysAway: 2,
  });
  const comeback = buildWorkoutPlan({
    exercises: EXERCISES,
    minutesAvailable: 45,
    equipment: ["dumbbells", "bench"],
    goal: "strength",
    comebackDaysAway: 10,
  });
  assert.equal(comeback.comebackMode, true);
  assert.ok(comeback.comebackMessage.includes("Welcome back"));
  const regularSets = regular.exercises.reduce((s, e) => s + e.sets, 0);
  const comebackSets = comeback.exercises.reduce((s, e) => s + e.sets, 0);
  assert.ok(comebackSets < regularSets, `Expected ${comebackSets} < ${regularSets}`);
});

test("Test 3: Safety rules catch English, Hinglish, and Hindi hard stops", () => {
  const stopPhrases = [
    "chest pain",
    "chakkar aa raha hai",
    "seene mein dard",
    "सीने में दर्द",
    "sharp stabbing pain in my chest",
    "my knee buckled and gave way",
    "feeling dizzy and lightheaded",
    "shortness of breath",
  ];
  for (const phrase of stopPhrases) {
    const res = checkSafety(phrase);
    assert.equal(res.severity, "stop", `Expected stop for "${phrase}"`);
    assert.equal(res.seekMedicalHelp, true);
  }

  const mild = checkSafety("mild pain in my left shoulder");
  assert.equal(mild.severity, "modify");
  assert.ok(mild.affectedAreas.includes("shoulder"));

  // "sharp" / "shooting" without pain must NOT trigger a safety stop
  assert.equal(checkSafety("shooting a workout video").severity, "none");
  assert.equal(checkSafety("sharp focus on form").severity, "none");
  assert.equal(checkSafety("shooting pain in my lower back").severity, "stop");
});

test("Test 5 & 13: Voice intent parser handles Hindi/English/Hinglish and confirms values", () => {
  const r1 = parseVoiceIntentDeterministic("Bench 40 kilo 10 reps");
  assert.equal(r1.intent, "log_set");
  assert.equal(r1.weightKg, 40);
  assert.equal(r1.reps, 10);
  assert.equal(r1.needsConfirmation, true);

  const r2 = parseVoiceIntentDeterministic("Dus kilo ke 12");
  assert.equal(r2.intent, "log_set");
  assert.equal(r2.weightKg, 10);
  assert.equal(r2.reps, 12);
  assert.equal(r2.needsConfirmation, true);

  const r3 = parseVoiceIntentDeterministic("Bench fifteen kilo 10 reps");
  assert.equal(r3.intent, "log_set");
  assert.equal(r3.ambiguous, true);
  assert.equal(r3.needsConfirmation, true);

  const r4 = parseVoiceIntentDeterministic("Bench is busy");
  assert.equal(r4.intent, "equipment_busy");
  assert.equal(r4.equipment, "bench");

  const r5 = parseVoiceIntentDeterministic("Nahi, 8 reps the");
  assert.equal(r5.intent, "correct_last_set");
  assert.equal(r5.reps, 8);
  assert.equal(r5.needsConfirmation, true);

  const r6 = parseVoiceIntentDeterministic("seene mein dard ho raha hai");
  assert.equal(r6.intent, "safety_stop");
});

test("API Auth, Roles, Ownership, bcrypt, Offline Safety Stop & Duplicate Set Prevention", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const { server, baseUrl } = await startServer();

  // In-memory stubbing for Mongoose models so tests run cleanly with no external DB required
  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userFindByIdAndUpdate: User.findByIdAndUpdate,
    userCreate: User.create,
    workoutFindOne: Workout.findOne,
    workoutFind: Workout.find,
    workoutCreate: Workout.create,
    setLogFind: SetLog.find,
    setLogFindOne: SetLog.findOne,
    setLogCreate: SetLog.create,
    exerciseFind: Exercise.find,
    exerciseCreate: Exercise.create,
  };

  const users = new Map();
  const workouts = new Map();
  const sets = [];

  User.findOne = (query) => {
    const found = Array.from(users.values()).find((u) => u.email === query.email) || null;
    const makeDoc = (u) => {
      if (!u) return null;
      return { ...u };
    };
    return {
      select() {
        return Promise.resolve(makeDoc(found));
      },
      lean() {
        if (!found) return Promise.resolve(null);
        const { passwordHash, ...rest } = found;
        return Promise.resolve(rest);
      },
    };
  };

  User.findById = (id) => {
    const found = users.get(String(id)) || null;
    const sanitize = (u) => {
      if (!u) return null;
      const { passwordHash, ...rest } = u;
      return rest;
    };
    return {
      lean: () => Promise.resolve(sanitize(found)),
      then: (resolve) => Promise.resolve(sanitize(found)).then(resolve),
    };
  };

  User.findByIdAndUpdate = async (id, update) => {
    const found = users.get(String(id)) || null;
    if (!found) return null;
    if (update && update.$set) {
      found.profile = found.profile || {};
      for (const [k, v] of Object.entries(update.$set)) {
        if (k.startsWith("profile.")) {
          found.profile[k.slice("profile.".length)] = v;
        } else {
          found[k] = v;
        }
      }
    }
    const { passwordHash, ...rest } = found;
    return rest;
  };

  User.create = async (data) => {
    const id = new mongoose.Types.ObjectId();
    const doc = {
      _id: id,
      ...data,
      profile: { ...(data.profile || {}), isAdult: true },
      createdAt: new Date(),
    };
    users.set(String(id), doc);
    return doc;
  };

  Workout.findOne = (query) => {
    const found = Array.from(workouts.values()).find(
      (w) =>
        (!query._id || String(w._id) === String(query._id)) &&
        (!query.userId || String(w.userId) === String(query.userId)) &&
        (!query.status || w.status === query.status)
    ) || null;
    return {
      sort() {
        return this;
      },
      lean: () => Promise.resolve(found),
      then: (resolve) => Promise.resolve(found).then(resolve),
    };
  };

  Workout.find = (query) => {
    const list = Array.from(workouts.values()).filter(
      (w) => !query.userId || String(w.userId) === String(query.userId)
    );
    return {
      sort() {
        return this;
      },
      limit() {
        return this;
      },
      lean: () => Promise.resolve(list),
    };
  };

  Workout.create = async (data) => {
    const id = new mongoose.Types.ObjectId();
    const doc = {
      _id: id,
      ...data,
      equipmentUnavailable: data.equipmentUnavailable || [],
      createdAt: new Date(),
      async save() {
        workouts.set(String(this._id), this);
        return this;
      },
    };
    workouts.set(String(id), doc);
    return doc;
  };

  SetLog.find = (query) => {
    const filtered = sets.filter(
      (s) =>
        (!query.userId || String(s.userId) === String(query.userId)) &&
        (!query.exerciseId || s.exerciseId === query.exerciseId)
    );
    return {
      sort() {
        return this;
      },
      limit() {
        return this;
      },
      lean: () => Promise.resolve(filtered),
    };
  };

  SetLog.findOne = (query) => {
    const found =
      sets.find(
        (s) =>
          String(s.userId) === String(query.userId) &&
          s.clientEventId === query.clientEventId
      ) || null;
    return {
      lean: () => Promise.resolve(found),
    };
  };

  SetLog.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
    sets.push(doc);
    return doc;
  };

  Exercise.find = () => ({
    lean: () => Promise.resolve(EXERCISES),
    sort: () => ({ lean: () => Promise.resolve(EXERCISES) }),
  });

  try {
    // Test 7: Protected routes signed out -> 401
    const unauthMe = await reqJson(baseUrl, "/api/me");
    assert.equal(unauthMe.status, 401);
    const unauthWorkouts = await reqJson(baseUrl, "/api/workouts");
    assert.equal(unauthWorkouts.status, 401);

    // Test 22: Altered / expired JWT -> 401
    const badJwt = await reqJson(baseUrl, "/api/me", { cookie: "gb_token=tampered.jwt.token" });
    assert.equal(badJwt.status, 401);
    const expiredToken = jwt.sign(
      { sub: String(new mongoose.Types.ObjectId()), role: "user" },
      config.jwtSecret,
      { expiresIn: -10 }
    );
    const expRes = await reqJson(baseUrl, "/api/me", { cookie: `gb_token=${expiredToken}` });
    assert.equal(expRes.status, 401);

    // Test 21 & 24: Sign-up sending role "admin" creates "user"; stores bcrypt hash; never returns hash
    const regA = await reqJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: { email: "usera@example.com", password: "StrongPassword123!", role: "admin" },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.json.user.role, "user");
    assert.equal(regA.json.user.passwordHash, undefined);
    const storedA = Array.from(users.values()).find((u) => u.email === "usera@example.com");
    assert.ok(storedA.passwordHash.startsWith("$2"));
    assert.equal(await bcrypt.compare("StrongPassword123!", storedA.passwordHash), true);
    const cookieA = regA.headers.get("set-cookie").split(";")[0];

    // Register User B
    const regB = await reqJson(baseUrl, "/api/auth/register", {
      method: "POST",
      body: { email: "userb@example.com", password: "StrongPassword456!" },
    });
    assert.equal(regB.status, 201);
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    // Test 23: user calling admin route -> 403
    const adminAttempt = await reqJson(baseUrl, "/api/admin/exercises", {
      method: "POST",
      cookie: cookieA,
      body: { slug: "hack-move", name: "Hack", muscles: ["chest"], equipment: ["bodyweight"] },
    });
    assert.equal(adminAttempt.status, 403);

    // Test 4: Safety stop works even when Sarvam is unreachable
    const stopRes = await reqJson(baseUrl, "/api/safety", {
      method: "POST",
      cookie: cookieA,
      body: { text: "I have chest pain" },
    });
    assert.equal(stopRes.status, 200);
    assert.equal(stopRes.json.severity, "stop");

    // Plan with chest pain returns stop and no plan
    const stopPlan = await reqJson(baseUrl, "/api/plan", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 20, painNote: "seene mein dard" },
    });
    assert.equal(stopPlan.status, 200);
    assert.equal(stopPlan.json.safety.severity, "stop");
    assert.equal(stopPlan.json.plan, null);

    // Normal 20-min plan creation for User A
    const planRes = await reqJson(baseUrl, "/api/plan", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 20, equipment: ["dumbbells"] },
    });
    assert.equal(planRes.status, 200);
    assert.ok(planRes.json.plan.estimatedMinutes <= 20);
    const workoutAId = planRes.json.workout._id;

    // Test 6 & 20: User B cannot read or log into User A's workout
    const crossRead = await reqJson(baseUrl, `/api/workouts/${workoutAId}`, {
      cookie: cookieB,
    });
    assert.equal(crossRead.status, 404);
    const crossSet = await reqJson(baseUrl, `/api/workouts/${workoutAId}/sets`, {
      method: "POST",
      cookie: cookieB,
      body: { exerciseId: "push-up", setNo: 1, weightKg: 0, reps: 10, clientEventId: "evt-cross-1" },
    });
    assert.equal(crossSet.status, 404);

    // Test 12: Same clientEventId sent twice creates only one set
    const set1 = await reqJson(baseUrl, `/api/workouts/${workoutAId}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: { exerciseId: "push-up", setNo: 1, weightKg: 0, reps: 10, clientEventId: "evt-unique-1" },
    });
    assert.equal(set1.status, 201);
    assert.equal(set1.json.duplicate, false);

    const set1Dup = await reqJson(baseUrl, `/api/workouts/${workoutAId}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: { exerciseId: "push-up", setNo: 1, weightKg: 0, reps: 10, clientEventId: "evt-unique-1" },
    });
    assert.equal(set1Dup.status, 200);
    assert.equal(set1Dup.json.duplicate, true);
    assert.equal(sets.length, 1);

    // Timed hold saves durationSeconds without requiring reps
    const holdSet = await reqJson(baseUrl, `/api/workouts/${workoutAId}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: { exerciseId: "plank", setNo: 1, weightKg: 0, durationSeconds: 35, clientEventId: "evt-plank-1" },
    });
    assert.equal(holdSet.status, 201);
    assert.equal(holdSet.json.set.durationSeconds, 35);
    assert.equal(holdSet.json.set.reps, undefined);

    // Origin mismatch on state-changing request -> 403
    const badOrigin = await reqJson(baseUrl, "/api/safety", {
      method: "POST",
      cookie: cookieA,
      origin: "https://evil.example.com",
      body: { text: "feeling fine" },
    });
    assert.equal(badOrigin.status, 403);

    // Step 3: Home mode (bodyweight only) vs Gym mode (machines & weights) and switching anytime
    await reqJson(baseUrl, "/api/me", {
      method: "PUT",
      cookie: cookieA,
      body: {
        mode: "home",
        homeEquipment: ["bodyweight"],
        equipment: ["dumbbells", "barbell", "bench", "machine", "cable"],
      },
    });
    const homePlan = await reqJson(baseUrl, "/api/plan", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 20, save: true },
    });
    assert.equal(homePlan.status, 200);
    assert.equal(homePlan.json.plan.mode, "home");
    for (const ex of homePlan.json.plan.exercises) {
      assert.deepEqual(ex.equipment, ["bodyweight"]);
    }

    const switchToGym = await reqJson(baseUrl, "/api/plan", {
      method: "POST",
      cookie: cookieA,
      body: { minutesAvailable: 30, mode: "gym", save: true },
    });
    assert.equal(switchToGym.status, 200);
    assert.equal(switchToGym.json.plan.mode, "gym");
    const usesGear = switchToGym.json.plan.exercises.some((ex) =>
      ex.equipment.some((eq) => eq !== "bodyweight")
    );
    assert.equal(usesGear, true);
  } finally {
    User.findOne = orig.userFindOne;
    User.findById = orig.userFindById;
    User.findByIdAndUpdate = orig.userFindByIdAndUpdate;
    User.create = orig.userCreate;
    Workout.findOne = orig.workoutFindOne;
    Workout.find = orig.workoutFind;
    Workout.create = orig.workoutCreate;
    SetLog.find = orig.setLogFind;
    SetLog.findOne = orig.setLogFindOne;
    SetLog.create = orig.setLogCreate;
    Exercise.find = orig.exerciseFind;
    Exercise.create = orig.exerciseCreate;
    server.close();
  }
});
