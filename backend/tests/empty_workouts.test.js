const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const { cleanupEmptyDoneWorkouts } = require("../src/services/workoutCleanup");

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

test("Empty workout rules: discard 0-set finish, delete workout on last set delete, rollback manual failure, cleanup job", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userCreate: User.create,
    workoutFind: Workout.find,
    workoutFindOne: Workout.findOne,
    workoutCreate: Workout.create,
    workoutFindOneAndDelete: Workout.findOneAndDelete,
    workoutDeleteOne: Workout.deleteOne,
    setLogFind: SetLog.find,
    setLogFindOne: SetLog.findOne,
    setLogCount: SetLog.countDocuments,
    setLogCreate: SetLog.create,
    setLogFindOneAndDelete: SetLog.findOneAndDelete,
  };

  const users = [];
  const workouts = [];
  const setLogs = [];
  let failNextSetCreate = false;

  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const res = found ? { ...found } : null;
    return { select: () => Promise.resolve(res), lean: () => Promise.resolve(res) };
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

  function wrapW(w) {
    w.save = async function save() { return this; };
    w.toObject = function toObject() { const { save, toObject, ...rest } = this; return rest; };
    return w;
  }

  Workout.find = (q) => {
    const filtered = workouts.filter((w) => {
      if (q.userId && String(w.userId) !== String(q.userId)) return false;
      if (q.status && w.status !== q.status) return false;
      if (q._id?.$ne && String(w._id) === String(q._id.$ne)) return false;
      if (q.updatedAt?.$lt && new Date(w.updatedAt).getTime() >= q.updatedAt.$lt.getTime()) return false;
      return true;
    });
    return {
      select() { return this; },
      sort() { return this; },
      limit() { return this; },
      lean: () => Promise.resolve(filtered.map((w) => w.toObject())),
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
    const doc = wrapW({
      _id: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    });
    workouts.push(doc);
    return doc;
  };
  Workout.findOneAndDelete = async (q) => {
    const idx = workouts.findIndex(
      (w) => String(w._id) === String(q._id) && String(w.userId) === String(q.userId)
    );
    return idx >= 0 ? workouts.splice(idx, 1)[0] : null;
  };
  Workout.deleteOne = async (q) => {
    const idx = workouts.findIndex(
      (w) => String(w._id) === String(w._id ? w._id : "") && String(w._id) === String(q._id) && (!q.status || w.status === q.status)
    );
    if (idx >= 0) {
      workouts.splice(idx, 1);
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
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
      limit() { return this; },
      lean: () => Promise.resolve(filtered.map((s) => ({ ...s }))),
    };
  };
  SetLog.findOne = (q) => {
    const found = setLogs.find(
      (s) => String(s.userId) === String(q.userId) && s.clientEventId === q.clientEventId
    ) || null;
    return { lean: () => Promise.resolve(found ? { ...found } : null) };
  };
  SetLog.countDocuments = async (q) =>
    setLogs.filter(
      (s) =>
        (!q.workoutId || String(s.workoutId) === String(q.workoutId)) &&
        (!q.userId || String(s.userId) === String(q.userId))
    ).length;
  SetLog.create = async (data) => {
    if (failNextSetCreate) {
      failNextSetCreate = false;
      throw new Error("Simulated SetLog failure");
    }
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
    return idx >= 0 ? setLogs.splice(idx, 1)[0] : null;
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
      body: { email: "empty@example.com", password: "Password123!" },
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];
    const userId = reg.json.user.id;

    // 1. Finishing a workout with 0 sets discards & deletes it
    const w0 = await reqJson("/api/workouts", {
      method: "POST",
      cookie,
      body: { minutesAvailable: 20, status: "active" },
    });
    const finish0 = await reqJson(`/api/workouts/${w0.json.workout._id}`, {
      method: "PATCH",
      cookie,
      body: { status: "done" },
    });
    assert.equal(finish0.status, 200);
    assert.equal(finish0.json.discarded, true);
    assert.equal(workouts.length, 0);

    // 2. Timed hold counts as a set -> finishing keeps it
    const wHold = await reqJson("/api/workouts", {
      method: "POST",
      cookie,
      body: { minutesAvailable: 20, status: "active" },
    });
    const sHold = await reqJson(`/api/workouts/${wHold.json.workout._id}/sets`, {
      method: "POST",
      cookie,
      body: { exerciseId: "plank", setNo: 1, weightKg: 0, durationSeconds: 30, clientEventId: "hold-only-1" },
    });
    const finishHold = await reqJson(`/api/workouts/${wHold.json.workout._id}`, {
      method: "PATCH",
      cookie,
      body: { status: "done" },
    });
    assert.equal(finishHold.status, 200);
    assert.equal(finishHold.json.workout.status, "done");

    // 3. Deleting the last set of a finished workout deletes the workout too
    const delLast = await reqJson(
      `/api/workouts/${wHold.json.workout._id}/sets/${sHold.json.set._id}`,
      { method: "DELETE", cookie }
    );
    assert.equal(delLast.status, 200);
    assert.equal(delLast.json.workoutDeleted, true);
    assert.equal(workouts.length, 0);

    // 4. POST /workouts/manual rolls back workout if SetLog.create fails
    failNextSetCreate = true;
    const manualFail = await reqJson("/api/workouts/manual", {
      method: "POST",
      cookie,
      body: {
        dateKey: new Date().toISOString().slice(0, 10),
        exerciseId: "push-up",
        weightKg: 0,
        reps: 10,
        clientEventId: "manual-fail-1",
      },
    });
    assert.equal(manualFail.status, 500);
    assert.equal(workouts.length, 0);

    // 5. Background cleanup deletes ONLY old empty "done" workouts
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const oldEmptyDone = await Workout.create({ userId, minutesAvailable: 20, status: "done", updatedAt: twoHoursAgo });
    const oldStopped = await Workout.create({ userId, minutesAvailable: 20, status: "stopped", updatedAt: twoHoursAgo });
    const oldActive = await Workout.create({ userId, minutesAvailable: 20, status: "active", updatedAt: twoHoursAgo });
    const oldPaused = await Workout.create({ userId, minutesAvailable: 20, status: "paused", updatedAt: twoHoursAgo });
    const recentEmptyDone = await Workout.create({ userId, minutesAvailable: 20, status: "done", updatedAt: new Date() });

    const cleanupRes = await cleanupEmptyDoneWorkouts();
    assert.equal(cleanupRes.deletedCount, 1);
    assert.equal(workouts.some((w) => w._id === oldEmptyDone._id), false);
    assert.equal(workouts.some((w) => w._id === oldStopped._id), true);
    assert.equal(workouts.some((w) => w._id === oldActive._id), true);
    assert.equal(workouts.some((w) => w._id === oldPaused._id), true);
    assert.equal(workouts.some((w) => w._id === recentEmptyDone._id), true);
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, findById: orig.userFindById, create: orig.userCreate });
    Object.assign(Workout, {
      find: orig.workoutFind,
      findOne: orig.workoutFindOne,
      create: orig.workoutCreate,
      findOneAndDelete: orig.workoutFindOneAndDelete,
      deleteOne: orig.workoutDeleteOne,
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
