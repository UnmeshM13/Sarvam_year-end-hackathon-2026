const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const { sarvamFetch, decisionCheck } = require("../src/services/sarvam/client");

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

test("Audit A: PUT /api/diet/prices rejects unknown food IDs and invalid values", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address();

  const orig = { findOne: User.findOne, findById: User.findById, create: User.create };
  const users = [];
  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const res = found ? { ...found } : null;
    return { select: () => Promise.resolve(res), lean: () => Promise.resolve(res) };
  };
  User.findById = async (id) => users.find((u) => String(u._id) === String(id)) || null;
  User.create = async (data) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      role: "user",
      ...data,
      profile: { ...(data.profile || {}), isAdult: true },
      save: async function save() { return this; },
    };
    users.push(doc);
    return doc;
  };

  try {
    const reg = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "audita@example.com", password: "Password123!" }),
    });
    const cookie = reg.headers.get("set-cookie").split(";")[0];

    const unknown = await fetch(`http://127.0.0.1:${port}/api/diet/prices`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ prices: { unicorn_protein: 500 } }),
    });
    assert.equal(unknown.status, 400);

    const negative = await fetch(`http://127.0.0.1:${port}/api/diet/prices`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ prices: { paneer: -10 } }),
    });
    assert.equal(negative.status, 400);

    const valid = await fetch(`http://127.0.0.1:${port}/api/diet/prices`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ prices: { paneer: 380 } }),
    });
    assert.equal(valid.status, 200);
  } finally {
    Object.assign(User, orig);
    server.close();
  }
});

test("Audit D: sarvamFetch retries transient 429/503 up to 2 times and respects Retry-After", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));

  let attempts = 0;
  const slept = [];
  const data = await sarvamFetch(
    "/translate",
    { method: "POST" },
    5000,
    {
      maxRetries: 2,
      baseDelayMs: 10,
      sleepFn: async (ms) => { slept.push(ms); },
      fetchFn: async () => {
        attempts += 1;
        if (attempts === 1) {
          return {
            ok: false,
            status: 429,
            headers: { get: (h) => (h.toLowerCase() === "retry-after" ? "0" : null) },
          };
        }
        if (attempts === 2) {
          return { ok: false, status: 503, headers: { get: () => null } };
        }
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      },
    }
  );
  assert.equal(attempts, 3);
  assert.equal(slept.length, 2);
  assert.equal(slept[0], 0); // respected Retry-After: 0
  assert.deepEqual(data, { ok: true });

  // Non-retryable 400 fails immediately without retrying
  let badAttempts = 0;
  await assert.rejects(
    sarvamFetch(
      "/translate",
      { method: "POST" },
      5000,
      {
        maxRetries: 2,
        sleepFn: async () => {},
        fetchFn: async () => {
          badAttempts += 1;
          return { ok: false, status: 400, headers: { get: () => null } };
        },
      }
    )
  );
  assert.equal(badAttempts, 1);
});

test("Audit D: decisionCheck makes exactly one attempt on 503 or network error", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));
  const origFetch = global.fetch;
  let calls = 0;

  try {
    global.fetch = async () => {
      calls += 1;
      return { ok: false, status: 503, headers: { get: () => "0" } };
    };
    await assert.rejects(() => decisionCheck({ text: "mild ache" }));
    assert.equal(calls, 1);

    calls = 0;
    global.fetch = async () => {
      calls += 1;
      throw new Error("ECONNRESET");
    };
    await assert.rejects(() => decisionCheck({ text: "mild ache" }));
    assert.equal(calls, 1);
  } finally {
    global.fetch = origFetch;
  }
});

test("Sarvam Prism: decisionCheck sends Decisions API body and evaluateSafety escalates on stop", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));
  const { evaluateSafety } = require("../src/controllers/safetyController");
  const origFetch = global.fetch;
  let capturedUrl = null;
  let capturedBody = null;

  try {
    global.fetch = async (url, init) => {
      capturedUrl = url;
      capturedBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          model: "sarvam-prism",
          answers: {
            severity: {
              choice: "stop",
              probabilities: { none: 0.02, modify: 0.08, stop: 0.9 },
            },
          },
        }),
      };
    };

    const res = {
      statusCode: 200,
      body: null,
      status(code) { this.statusCode = code; return this; },
      json(data) { this.body = data; return this; },
    };

    await evaluateSafety({ body: { text: "my heart feels weird during bench press" } }, res);

    assert.ok(capturedUrl.endsWith("/v2/systemone"));
    assert.equal(capturedBody.model, "sarvam-prism");
    assert.equal(capturedBody.state, "my heart feels weird during bench press");
    assert.deepEqual(capturedBody.questions, {
      severity: {
        type: "choice",
        instructions: "What is the workout safety risk in this note?",
        criteria: {
          none: "No safety concern",
          modify: "Mild discomfort; the exercise should be adjusted",
          stop: "Chest pain, sharp or stabbing pain, joint instability, dizziness, fainting or breathing trouble",
        },
      },
    });
    assert.equal("messages" in capturedBody, false);
    assert.equal("input" in capturedBody, false);
    assert.equal("temperature" in capturedBody, false);
    assert.equal("max_tokens" in capturedBody, false);
    assert.equal("stream" in capturedBody, false);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.severity, "stop");
    assert.equal(res.body.reason, "Potential safety risk detected");
    assert.equal(res.body.matchedRule, "sarvam_decision");
    assert.equal(res.body.source, "model");
  } finally {
    global.fetch = origFetch;
  }
});

test("evaluateSafetyWithPrism: handles model stop, logs decision, and falls back on Prism failure", async () => {
  setConfigForTests(loadConfig(makeValidEnv(), { loadFile: false }));
  const { evaluateSafetyWithPrism } = require("../src/safety/evaluate");
  const origFetch = global.fetch;
  const origLog = console.log;
  const logged = [];
  console.log = (...args) => logged.push(args.join(" "));

  try {
    // 1. Model returns "stop" -> escalates to stop and logs "Prism decision: stop"
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        answers: { severity: { choice: "stop" } },
      }),
    });
    const stopResult = await evaluateSafetyWithPrism("my jaw feels tight when pushing");
    assert.equal(stopResult.severity, "stop");
    assert.equal(stopResult.source, "model");
    assert.equal(stopResult.matchedRule, "sarvam_decision");
    assert.ok(logged.includes("Prism decision: stop"));
    // Never log the user's note
    assert.equal(logged.some((l) => l.includes("jaw")), false);

    // 2. Prism fails (500 / network error) -> falls back to local deterministic result
    global.fetch = async () => ({
      ok: false,
      status: 500,
      text: async () => "internal error",
    });
    const fallbackResult = await evaluateSafetyWithPrism("slight knee soreness");
    assert.equal(fallbackResult.severity, "modify");
    assert.equal(fallbackResult.source, "rules");
    assert.ok(fallbackResult.affectedAreas.includes("knee"));
  } finally {
    global.fetch = origFetch;
    console.log = origLog;
  }
});
