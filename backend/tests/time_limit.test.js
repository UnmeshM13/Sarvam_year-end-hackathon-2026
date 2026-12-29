const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const ReminderLog = require("../src/models/ReminderLog");
const Feedback = require("../src/models/Feedback");
const { getEditWindowStatus, getLocalDateParts } = require("../src/services/consistencyService");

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

test("Phase 3 Time Limit: timezone boundary, just before/after 11:59 pm next day, future dates, and 48h offline sync", () => {
  // Workout day = 2026-12-20 in Asia/Kolkata (UTC+05:30).
  // Deadline = 2026-12-21 23:59:59 IST = 2026-12-21T18:29:59Z.
  const justBefore = new Date("2026-12-21T18:28:00Z"); // 23:58 IST on Dec 21
  const justAfter = new Date("2026-12-21T18:31:00Z"); // 00:01 IST on Dec 22

  const ok = getEditWindowStatus({
    dateKey: "2026-12-20",
    timezone: "Asia/Kolkata",
    now: justBefore,
  });
  assert.equal(ok.allowed, true);
  assert.ok(ok.deadlineText.includes("2026-12-21 23:59"));

  const locked = getEditWindowStatus({
    dateKey: "2026-12-20",
    timezone: "Asia/Kolkata",
    now: justAfter,
  });
  assert.equal(locked.allowed, false);
  assert.equal(locked.reason, "locked_after_deadline");

  // Same UTC instant in America/New_York (UTC-5) is Dec 21 13:31 -> STILL editable!
  const nyEditable = getEditWindowStatus({
    dateKey: "2026-12-20",
    timezone: "America/New_York",
    now: justAfter,
  });
  assert.equal(nyEditable.allowed, true);

  // Future date rejected
  const future = getEditWindowStatus({
    dateKey: "2026-12-22",
    timezone: "Asia/Kolkata",
    now: justBefore,
  });
  assert.equal(future.allowed, false);
  assert.equal(future.reason, "future_date");

  // Offline sync: logged on time (Dec 21 10:00 IST) and synced 36h later (Dec 22 22:00 IST) -> allowed
  const loggedOnTime = new Date("2026-12-21T04:30:00Z");
  const syncAt36h = new Date("2026-12-22T16:30:00Z");
  const offlineOk = getEditWindowStatus({
    dateKey: "2026-12-20",
    timezone: "Asia/Kolkata",
    now: syncAt36h,
    isOfflineSync: true,
    loggedAt: loggedOnTime.toISOString(),
  });
  assert.equal(offlineOk.allowed, true);
  assert.equal(offlineOk.reason, "offline_sync_grace");

  // Synced 50h late -> rejected
  const syncAt50h = new Date("2026-12-23T06:30:00Z");
  const offlineExpired = getEditWindowStatus({
    dateKey: "2026-12-20",
    timezone: "Asia/Kolkata",
    now: syncAt50h,
    isOfflineSync: true,
    loggedAt: loggedOnTime.toISOString(),
  });
  assert.equal(offlineExpired.allowed, false);
  assert.equal(offlineExpired.reason, "offline_sync_expired");
});

test("Phase 3 API: manual workout, locked day 403, future 400, 48h offline sync, isolation, and account deletion", async () => {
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
    userDelete: User.findByIdAndDelete,
    workoutFind: Workout.find,
    workoutFindOne: Workout.findOne,
    workoutCreate: Workout.create,
    workoutDeleteMany: Workout.deleteMany,
    setLogFind: SetLog.find,
    setLogFindOne: SetLog.findOne,
    setLogCreate: SetLog.create,
    setLogFindOneAndDelete: SetLog.findOneAndDelete,
    setLogDeleteMany: SetLog.deleteMany,
    remDeleteMany: ReminderLog.deleteMany,
    feedbackDeleteMany: Feedback.deleteMany,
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
  User.findByIdAndDelete = async (id) => {
    const idx = users.findIndex((u) => String(u._id) === String(id));
    if (idx >= 0) users.splice(idx, 1);
  };

  function wrapW(w) {
    w.save = async function save() { return this; };
    w.toObject = function toObject() { const { save, toObject, ...rest } = this; return rest; };
    return w;
  }
  Workout.find = (q) => {
    const filtered = workouts.filter((w) => {
      if (String(w.userId) !== String(q.userId)) return false;
      if (q.status && w.status !== q.status) return false;
      if (q._id?.$ne && String(w._id) === String(q._id.$ne)) return false;
      return true;
    });
    return {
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
  Workout.deleteMany = async (q) => {
    for (let i = workouts.length - 1; i >= 0; i -= 1) {
      if (String(workouts[i].userId) === String(q.userId)) workouts.splice(i, 1);
    }
  };

  SetLog.find = (q) => {
    const filtered = setLogs.filter((s) => {
      if (String(s.userId) !== String(q.userId)) return false;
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
    return idx >= 0 ? setLogs.splice(idx, 1)[0] : null;
  };
  SetLog.deleteMany = async (q) => {
    for (let i = setLogs.length - 1; i >= 0; i -= 1) {
      if (String(setLogs[i].userId) === String(q.userId)) setLogs.splice(i, 1);
    }
  };
  ReminderLog.deleteMany = async () => {};
  Feedback.deleteMany = async () => {};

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
      body: { email: "tl-a@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];
    const userAId = regA.json.user.id;

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "tl-b@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    const todayKey = getLocalDateParts(new Date(), "Asia/Kolkata").dateKey;

    // 1. Add manual workout today -> labelled addedManually, counts toward streak
    const man = await reqJson("/api/workouts/manual", {
      method: "POST",
      cookie: cookieA,
      body: {
        dateKey: todayKey,
        exerciseId: "push-up",
        weightKg: 0,
        reps: 15,
        clientEventId: "manual-today-1",
      },
    });
    assert.equal(man.status, 201);
    assert.equal(man.json.workout.addedManually, true);
    assert.equal(man.json.set.addedManually, true);
    assert.ok(man.json.workout.progressNote?.text);

    const cons = await reqJson("/api/consistency", { cookie: cookieA });
    assert.equal(cons.json.streakWorkouts, 1);

    // 2. Future date rejected (400)
    const futureRes = await reqJson("/api/workouts/manual", {
      method: "POST",
      cookie: cookieA,
      body: {
        dateKey: "2099-01-01",
        exerciseId: "push-up",
        weightKg: 0,
        reps: 10,
        clientEventId: "manual-future-1",
      },
    });
    assert.equal(futureRes.status, 400);

    // 3. Old locked date rejected (403)
    const lockedRes = await reqJson("/api/workouts/manual", {
      method: "POST",
      cookie: cookieA,
      body: {
        dateKey: "2020-01-01",
        exerciseId: "push-up",
        weightKg: 0,
        reps: 10,
        clientEventId: "manual-old-1",
      },
    });
    assert.equal(lockedRes.status, 403);

    // 4. Direct set add on locked workout rejected (403), EXCEPT valid 48h offline sync
    const oldDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const oldDateKey = getLocalDateParts(oldDate, "Asia/Kolkata").dateKey;
    const oldWorkout = await Workout.create({
      userId: userAId,
      minutesAvailable: 20,
      status: "done",
      dateKey: oldDateKey,
      completedAt: oldDate,
      createdAt: oldDate,
    });

    const lockedSetAdd = await reqJson(`/api/workouts/${oldWorkout._id}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "push-up",
        setNo: 1,
        weightKg: 0,
        reps: 10,
        clientEventId: "locked-set-1",
      },
    });
    assert.equal(lockedSetAdd.status, 403);

    // Logged on time (next day of oldWorkout, 36h ago -> within 48h) -> succeeds without duplicates
    const loggedOnTime = new Date(oldDate.getTime() + 12 * 60 * 60 * 1000);
    const offlineSync1 = await reqJson(`/api/workouts/${oldWorkout._id}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "push-up",
        setNo: 1,
        weightKg: 0,
        reps: 10,
        clientEventId: "offline-sync-1",
        isOfflineSync: true,
        loggedAt: loggedOnTime.toISOString(),
      },
    });
    // Note: oldDate was 72h ago, +12h = 60h ago (>48h), so let's verify 48h boundary with a 2-day-old workout
    assert.equal(offlineSync1.status, 403);

    const twoDaysAgo = new Date(Date.now() - 49 * 60 * 60 * 1000);
    const twoDaysKey = getLocalDateParts(twoDaysAgo, "Asia/Kolkata").dateKey;
    const syncableW = await Workout.create({
      userId: userAId,
      minutesAvailable: 20,
      status: "done",
      dateKey: twoDaysKey,
      completedAt: twoDaysAgo,
      createdAt: twoDaysAgo,
    });
    const loggedAt36hAgo = new Date(Date.now() - 36 * 60 * 60 * 1000);
    const syncOk = await reqJson(`/api/workouts/${syncableW._id}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "push-up",
        setNo: 1,
        weightKg: 0,
        reps: 12,
        clientEventId: "offline-sync-ok",
        isOfflineSync: true,
        loggedAt: loggedAt36hAgo.toISOString(),
      },
    });
    assert.equal(syncOk.status, 201);

    // Duplicate offline sync with same clientEventId does not duplicate
    const syncDup = await reqJson(`/api/workouts/${syncableW._id}/sets`, {
      method: "POST",
      cookie: cookieA,
      body: {
        exerciseId: "push-up",
        setNo: 1,
        weightKg: 0,
        reps: 12,
        clientEventId: "offline-sync-ok",
        isOfflineSync: true,
        loggedAt: loggedAt36hAgo.toISOString(),
      },
    });
    assert.equal(syncDup.status, 200);
    assert.equal(syncDup.json.duplicate, true);

    // 5. User B cannot access/delete User A's workout
    const crossDel = await reqJson(`/api/workouts/${man.json.workout._id}/sets/${man.json.set._id}`, {
      method: "DELETE",
      cookie: cookieB,
    });
    assert.equal(crossDel.status, 404);

    // 6. Account deletion always works even with locked workouts
    const delMe = await reqJson("/api/me", { method: "DELETE", cookie: cookieA });
    assert.equal(delMe.status, 200);
    assert.equal(delMe.json.ok, true);
    assert.equal(workouts.filter((w) => String(w.userId) === String(userAId)).length, 0);
  } finally {
    Object.assign(User, {
      findOne: orig.userFindOne,
      findById: orig.userFindById,
      create: orig.userCreate,
      findByIdAndDelete: orig.userDelete,
    });
    Object.assign(Workout, {
      find: orig.workoutFind,
      findOne: orig.workoutFindOne,
      create: orig.workoutCreate,
      deleteMany: orig.workoutDeleteMany,
    });
    Object.assign(SetLog, {
      find: orig.setLogFind,
      findOne: orig.setLogFindOne,
      create: orig.setLogCreate,
      findOneAndDelete: orig.setLogFindOneAndDelete,
      deleteMany: orig.setLogDeleteMany,
    });
    ReminderLog.deleteMany = orig.remDeleteMany;
    Feedback.deleteMany = orig.feedbackDeleteMany;
    server.close();
  }
});
