const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const SetLog = require("../src/models/SetLog");
const { DEMO_EMAIL } = require("../src/services/demoService");

function makeValidEnv(dbName) {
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
    MONGODB_URI: `mongodb://127.0.0.1:27017/${dbName}`,
    JWT_SECRET: "test-jwt-secret-key-at-least-16-chars",
    JWT_EXPIRES_IN: "7d",
    FRONTEND_ORIGIN: "http://localhost:3000",
    PORT: "4000",
    NODE_ENV: "test",
  };
}

test("Demo flow on temporary MongoDB: first login, second login, and reset with no duplicate history", async () => {
  const dbName = `gym_buddy_demo_tmp_${Date.now()}`;
  const env = makeValidEnv(dbName);
  const config = loadConfig(env, { loadFile: false });
  setConfigForTests(config);

  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 4000 });
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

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
    // 1. First demo login
    const first = await reqJson("/api/auth/demo", { method: "POST" });
    assert.equal(first.status, 200);
    assert.equal(first.json.user.email, DEMO_EMAIL);
    assert.equal(first.json.user.isDemo, true);
    const cookie = first.headers.get("set-cookie").split(";")[0];

    const userId = first.json.user.id;
    const workouts1 = await Workout.find({ userId }).lean();
    const sets1 = await SetLog.find({ userId }).lean();
    assert.equal(workouts1.length, 2);
    assert.equal(sets1.length, 8);
    assert.ok(workouts1.every((w) => w.status === "done"));
    assert.ok(workouts1.every((w) => w.progressStats && w.progressNote?.text));

    const plankSet = sets1.find((s) => s.exerciseId === "plank");
    assert.ok(plankSet);
    assert.equal(plankSet.reps, undefined);
    assert.equal(plankSet.durationSeconds, 35);

    // 2. Second demo login must NOT duplicate workouts or sets
    const second = await reqJson("/api/auth/demo", { method: "POST" });
    assert.equal(second.status, 200);
    assert.equal(await User.countDocuments({ email: DEMO_EMAIL }), 1);
    assert.equal(await Workout.countDocuments({ userId }), 2);
    assert.equal(await SetLog.countDocuments({ userId }), 8);

    // 3. Demo reset succeeds and leaves exactly 2 workouts and 8 sets (no duplicates)
    const reset = await reqJson("/api/auth/demo/reset", { method: "POST", cookie });
    assert.equal(reset.status, 200);
    assert.equal(reset.json.ok, true);
    assert.equal(await Workout.countDocuments({ userId }), 2);
    assert.equal(await SetLog.countDocuments({ userId }), 8);

    // 4. Progression endpoint returns timed-hold seconds for plank (not 8-12 reps)
    const prog = await reqJson("/api/progression", { cookie });
    assert.equal(prog.status, 200);
    const plankProg = prog.json.exercises.find((e) => e.exerciseId === "plank");
    assert.ok(plankProg);
    assert.equal(plankProg.isTimed, true);
    assert.equal(plankProg.lastDurationSeconds, 35);
    assert.equal(plankProg.targetRepRange, null);
    assert.ok(plankProg.reason.includes("s"));
    assert.ok(!plankProg.reason.includes("reps"));
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
});
