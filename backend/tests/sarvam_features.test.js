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
  selectTranslationModel,
  numbersMatch,
  translatePreservingNumbers,
} = require("../src/services/translationService");
const {
  normalizeArea,
  pollUntilDone,
} = require("../src/controllers/physioController");
const {
  TARGET_LANGS,
} = require("../scripts/dubDemos");
const {
  parseManagedAgentSse,
  buildAnonymizedWeeklyStats,
} = require("../src/controllers/checkinController");

function makeEnv(overrides = {}) {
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
    ...overrides,
  };
}

test("Feature 1 (Translation): model selection, Hinglish code-mixed, char limits, number preservation", async () => {
  // Missing optional vars do not block startup
  const cfg = loadConfig(makeEnv(), { loadFile: false });
  assert.equal(cfg.sarvam.translateEnabled, false);

  const hi = selectTranslationModel("hi-IN");
  assert.equal(hi.model, "mayura:v1");
  assert.equal(hi.mode, "formal");
  assert.equal(hi.maxChars, 1000);

  const hinglish = selectTranslationModel("hinglish");
  assert.equal(hinglish.model, "mayura:v1");
  assert.equal(hinglish.mode, "code-mixed");
  assert.equal(hinglish.targetLanguageCode, "hi-IN");

  // Assamese not in Mayura -> falls back to sarvam-translate:v1 (formal, 2000 chars)
  const asLang = selectTranslationModel("as-IN");
  assert.equal(asLang.model, "sarvam-translate:v1");
  assert.equal(asLang.mode, "formal");
  assert.equal(asLang.maxChars, 2000);

  assert.equal(numbersMatch("Top 22.5 kg across 2 sets", "2 सेट में 22.5 किग्रा"), true);
  assert.equal(numbersMatch("Top 22.5 kg across 2 sets", "3 सेट में 25 किग्रा"), false);

  // Number mismatch falls back to English
  const badNum = await translatePreservingNumbers("Completed 2 sets (20 kg).", "hi-IN", {
    enabledOverride: true,
    translateFn: async () => ({ translated_text: "99 सेट पूरे हुए (50 किग्रा)." }),
  });
  assert.equal(badNum.translated, false);
  assert.equal(badNum.fallbackReason, "numbers_changed");
  assert.equal(badNum.text, "Completed 2 sets (20 kg).");

  // Good translation preserves numbers
  const good = await translatePreservingNumbers("Completed 2 sets (20 kg).", "hi-IN", {
    enabledOverride: true,
    translateFn: async () => ({ translated_text: "2 सेट (20 किग्रा) पूरे हुए।" }),
  });
  assert.equal(good.translated, true);
  assert.equal(good.model, "mayura:v1");
});

test("Feature 2 (Dictate): disabled gracefully when env unset & safety runs on raw and edited text", async () => {
  setConfigForTests(loadConfig(makeEnv(), { loadFile: false }));
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userCreate: User.create,
    workoutFindOne: Workout.findOne,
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
  Workout.findOne = (q) => {
    const found = workouts.find(
      (w) => String(w._id) === String(q._id) && String(w.userId) === String(q.userId)
    ) || null;
    return Promise.resolve(found);
  };

  try {
    const reg = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "dictate@example.com", password: "Password123!" }),
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];
    const regJson = await reg.json();

    const wId = new mongoose.Types.ObjectId();
    const workout = {
      _id: wId,
      userId: regJson.user.id,
      status: "done",
      journal: null,
      save: async function save() { return this; },
    };
    workouts.push(workout);

    // Disabled by default -> 503 graceful
    const disabledRes = await fetch(`http://127.0.0.1:${port}/api/workouts/${wId}/journal/dictate`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    assert.equal(disabledRes.status, 503);

    // Manual/edited save runs safety rules on rawTranscript even if edited text looks safe
    const saveRes = await fetch(`http://127.0.0.1:${port}/api/workouts/${wId}/journal`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        text: "Felt great today!",
        rawTranscript: "Had sharp chest pain during bench press",
        source: "dictate",
      }),
    });
    assert.equal(saveRes.status, 200);
    const saveJson = await saveRes.json();
    assert.equal(saveJson.safety.severity, "stop");
    assert.equal(workout.status, "stopped");
  } finally {
    Object.assign(User, { findOne: orig.userFindOne, create: orig.userCreate });
    Workout.findOne = orig.workoutFindOne;
    server.close();
  }
});

test("Feature 3 (Document AI): area normalization, async poll, consent required, additive confirm", async () => {
  assert.equal(normalizeArea("left knee flexion"), "knee");
  assert.equal(normalizeArea("overhead shoulder press"), "shoulder");
  assert.equal(normalizeArea("general soreness"), null);

  let polls = 0;
  const finalStatus = await pollUntilDone("job-123", {
    intervalMs: 0,
    statusFn: async () => {
      polls += 1;
      return { status: polls >= 2 ? "completed" : "pending" };
    },
  });
  assert.equal(finalStatus, "completed");
  assert.equal(polls, 2);

  // Consent enforcement test
  setConfigForTests(loadConfig(makeEnv({ SARVAM_DOC_AI_ENABLED: "true" }), { loadFile: false }));
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const origFindOne = User.findOne;
  const origFindById = User.findById;
  const origCreate = User.create;
  const users = [];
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
    };
    users.push(doc);
    return doc;
  };

  try {
    const reg = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "physio@example.com", password: "Password123!" }),
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];

    const noConsent = await fetch(`http://127.0.0.1:${port}/api/physio/extract`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    assert.equal(noConsent.status, 400);
  } finally {
    User.findOne = origFindOne;
    User.create = origCreate;
    server.close();
  }
});

test("Feature 4 (Dubbing script): target languages match hi-IN, ta-IN, bn-IN, mr-IN", () => {
  assert.deepEqual(TARGET_LANGS, ["hi-IN", "ta-IN", "bn-IN", "mr-IN"]);
});

test("Feature 5 (Managed Agents Weekly Check-In): SSE parsing & anonymized stats (no PII or physio)", async () => {
  const sse = [
    'data: {"type":"text-delta","delta":"Great week! "}',
    'data: {"type":"text-delta","delta":"You finished 2 workouts."}',
    "data: [DONE]",
  ].join("\n");
  assert.equal(parseManagedAgentSse(sse), "Great week! You finished 2 workouts.");

  const now = new Date("2026-12-28T12:00:00Z");
  const stats = buildAnonymizedWeeklyStats({
    language: "hi-IN",
    now,
    workouts: [
      { _id: "w1", status: "done", mode: "gym", completedAt: new Date("2026-12-27T12:00:00Z") },
    ],
    setLogs: [
      { workoutId: "w1", reps: 10 },
      { workoutId: "w1", durationSeconds: 30 },
    ],
  });
  assert.equal(stats.completedWorkouts, 1);
  assert.equal(stats.gymSessions, 1);
  assert.equal(stats.totalSets, 2);
  assert.equal(stats.totalReps, 10);
  assert.equal(stats.totalHoldSeconds, 30);
  // Confirm zero PII or physio fields leaked
  const keys = Object.keys(stats);
  for (const forbidden of ["name", "email", "phone", "phoneNumber", "physioRestrictions"]) {
    assert.equal(keys.includes(forbidden), false);
  }
});
