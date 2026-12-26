const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const {
  SAARAS_V4_LANGUAGES,
  BULBUL_V4_LANGUAGE_CODES,
  isBulbulSupported,
  isVoiceSafetyVerified,
  resolveSttLanguageCode,
  resolveTtsLanguageCode,
} = require("../src/utils/language");
const User = require("../src/models/User");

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

test("Language lists match Sarvam Saaras v4 (23) and Bulbul v4 (11) docs", () => {
  const bcp47Listen = SAARAS_V4_LANGUAGES.filter((l) => l.code.endsWith("-IN"));
  assert.equal(bcp47Listen.length, 23);
  assert.equal(BULBUL_V4_LANGUAGE_CODES.size, 11);

  assert.equal(isBulbulSupported("ta-IN"), true);
  assert.equal(isBulbulSupported("as-IN"), false);
  assert.equal(resolveTtsLanguageCode("as-IN"), null);
  assert.equal(resolveSttLanguageCode("as-IN"), "as-IN");
  assert.equal(resolveSttLanguageCode("auto"), "unknown");

  // Voice safety is verified ONLY for en, hi, hinglish
  assert.equal(isVoiceSafetyVerified("en-IN"), true);
  assert.equal(isVoiceSafetyVerified("hi-IN"), true);
  assert.equal(isVoiceSafetyVerified("hinglish"), true);
  assert.equal(isVoiceSafetyVerified("ta-IN"), false);
  assert.equal(isVoiceSafetyVerified("as-IN"), false);
});

test("env reads optional per-language TTS voice overrides from env", () => {
  const cfg = loadConfig(
    {
      ...makeValidEnv(),
      SARVAM_TTS_VOICE_HI_IN: "ishita_hi_devotional",
    },
    { loadFile: false }
  );
  assert.equal(cfg.sarvam.ttsVoicesByLang["hi-IN"], "ishita_hi_devotional");
});

test("Backend gates unverified-language voice commands and returns textOnly for non-Bulbul TTS", async () => {
  const cfg = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(cfg);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const orig = {
    findOne: User.findOne,
    create: User.create,
  };
  const users = new Map();

  User.findOne = (q) => {
    const found = Array.from(users.values()).find((u) => u.email === q.email) || null;
    return {
      select: () => Promise.resolve(found ? { ...found } : null),
      lean: () => Promise.resolve(found ? { ...found } : null),
    };
  };
  User.create = async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
    users.set(String(doc._id), doc);
    return doc;
  };

  try {
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "languser@example.com", password: "Password123!" }),
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];

    // 1. Unverified language (ta-IN) blocks normal voice commands
    const blockedIntent = await fetch(`${baseUrl}/api/intent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ transcript: "Bench 40 kilo 10 reps", language: "ta-IN" }),
    });
    assert.equal(blockedIntent.status, 200);
    const blockedJson = await blockedIntent.json();
    assert.equal(blockedJson.intent, "voice_safety_unavailable");
    assert.equal(blockedJson.voiceSafetyVerified, false);

    // 2. Safety stop STILL triggers even when language is unverified
    const stopEvenIfUnverified = await fetch(`${baseUrl}/api/intent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ transcript: "chest pain", language: "ta-IN" }),
    });
    assert.equal(stopEvenIfUnverified.status, 200);
    const stopJson = await stopEvenIfUnverified.json();
    assert.equal(stopJson.intent, "safety_stop");

    // 3. Non-Bulbul language (as-IN) on /api/tts returns textOnly: true without calling Sarvam
    const ttsRes = await fetch(`${baseUrl}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ text: "Good rep", languageCode: "as-IN" }),
    });
    assert.equal(ttsRes.status, 200);
    const ttsJson = await ttsRes.json();
    assert.equal(ttsJson.textOnly, true);
    assert.deepEqual(ttsJson.audios, []);
  } finally {
    User.findOne = orig.findOne;
    User.create = orig.create;
    server.close();
  }
});
