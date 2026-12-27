const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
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

test("Step 7: Demo account login, gym+home seed, safe reset, and demo AI rate limit", async () => {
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
    workoutCount: Workout.countDocuments,
    workoutCreate: Workout.create,
    workoutDeleteMany: Workout.deleteMany,
    setLogDeleteMany: SetLog.deleteMany,
    setLogInsertMany: SetLog.insertMany,
  };

  const users = [];
  const workouts = [];
  const setLogs = [];

  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const result = found ? { ...found } : null;
    return {
      select: () => Promise.resolve(result),
      lean: () => Promise.resolve(result),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.findById = async (id) => users.find((u) => String(u._id) === String(id)) || null;
  User.findByIdAndUpdate = async (id, update) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (!found) return null;
    if (update?.$set?.profile) found.profile = { ...update.$set.profile };
    return found;
  };
  User.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
    users.push(doc);
    return doc;
  };

  Workout.countDocuments = async (q) =>
    workouts.filter((w) => String(w.userId) === String(q.userId)).length;
  Workout.create = async (data) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      ...data,
      save: async function save() { return this; },
      toObject: function toObject() {
        const { save, toObject, ...rest } = this;
        return rest;
      },
    };
    workouts.push(doc);
    return doc;
  };
  Workout.deleteMany = async (q) => {
    for (let i = workouts.length - 1; i >= 0; i -= 1) {
      if (String(workouts[i].userId) === String(q.userId)) workouts.splice(i, 1);
    }
  };
  SetLog.deleteMany = async (q) => {
    for (let i = setLogs.length - 1; i >= 0; i -= 1) {
      if (String(setLogs[i].userId) === String(q.userId)) setLogs.splice(i, 1);
    }
  };
  SetLog.insertMany = async (rows) => {
    const inserted = rows.map((r) => ({ _id: new mongoose.Types.ObjectId(), ...r }));
    setLogs.push(...inserted);
    return inserted;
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
    // 1. Demo login creates demo user + seeds gym and home history
    const demoRes = await reqJson("/api/auth/demo", { method: "POST" });
    assert.equal(demoRes.status, 200);
    assert.equal(demoRes.json.user.isDemo, true);
    assert.equal(demoRes.json.user.email, "demo@gymbuddy.app");
    assert.equal(demoRes.json.user.profile.isAdult, true);

    const demoCookie = demoRes.headers.get("set-cookie").split(";")[0];
    assert.equal(workouts.length, 2);
    assert.ok(workouts.some((w) => w.mode === "gym"));
    assert.ok(workouts.some((w) => w.mode === "home"));
    assert.ok(setLogs.some((s) => typeof s.durationSeconds === "number" && s.durationSeconds > 0));

    // 2. Normal user cannot call /api/auth/demo/reset
    const reg = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "normaluser@example.com", password: "Password123!" },
    });
    const normalCookie = reg.headers.get("set-cookie").split(";")[0];
    const forbiddenReset = await reqJson("/api/auth/demo/reset", {
      method: "POST",
      cookie: normalCookie,
    });
    assert.equal(forbiddenReset.status, 403);

    // 3. Demo user can reset safely without touching other users
    const resetRes = await reqJson("/api/auth/demo/reset", {
      method: "POST",
      cookie: demoCookie,
    });
    assert.equal(resetRes.status, 200);
    assert.equal(resetRes.json.ok, true);
    assert.equal(resetRes.json.seeded.workoutsCreated, 2);

    // 4. Demo AI rate limit enforces 10 requests/min
    let hit429 = false;
    for (let i = 0; i < 12; i += 1) {
      const r = await reqJson("/api/safety", {
        method: "POST",
        cookie: demoCookie,
        body: { text: "feeling good today" },
      });
      if (r.status === 429) {
        hit429 = true;
        assert.ok(r.json.error.includes("Demo AI limit"));
        break;
      }
    }
    assert.equal(hit429, true);
  } finally {
    Object.assign(User, {
      findOne: orig.userFindOne,
      findById: orig.userFindById,
      findByIdAndUpdate: orig.userFindByIdAndUpdate,
      create: orig.userCreate,
    });
    Object.assign(Workout, {
      countDocuments: orig.workoutCount,
      create: orig.workoutCreate,
      deleteMany: orig.workoutDeleteMany,
    });
    Object.assign(SetLog, {
      deleteMany: orig.setLogDeleteMany,
      insertMany: orig.setLogInsertMany,
    });
    server.close();
  }
});
