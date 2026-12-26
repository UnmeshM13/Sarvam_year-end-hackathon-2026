const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { POOL_OPTIONS, checkDbHealth } = require("../src/config/db");
const { isOriginAllowed } = require("../src/middleware/originCheck");
const { createApp } = require("../src/app");

function makeValidEnv(overrides = {}) {
  return {
    SARVAM_API_KEY: "test-key",
    SARVAM_BASE_URL: "https://api.sarvam.ai",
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
    NODE_ENV: "development",
    ...overrides,
  };
}

test("env supports FRONTEND_URL fallback and rejects wildcard origin", () => {
  const envWithUrl = makeValidEnv();
  delete envWithUrl.FRONTEND_ORIGIN;
  envWithUrl.FRONTEND_URL = "https://gymbuddy.vercel.app/";
  const cfg = loadConfig(envWithUrl, { loadFile: false });
  assert.equal(cfg.frontendOrigin, "https://gymbuddy.vercel.app");
  assert.deepEqual(cfg.allowedOrigins, ["https://gymbuddy.vercel.app"]);

  assert.throws(
    () => loadConfig(makeValidEnv({ FRONTEND_ORIGIN: "*" }), { loadFile: false }),
    /Wildcard/
  );
});

test("isOriginAllowed enforces exact match and rejects suffix spoofing", () => {
  const prodCfg = loadConfig(
    makeValidEnv({
      NODE_ENV: "production",
      FRONTEND_ORIGIN: "https://gymbuddy.vercel.app",
    }),
    { loadFile: false }
  );

  assert.equal(isOriginAllowed("https://gymbuddy.vercel.app", prodCfg), true);
  assert.equal(isOriginAllowed("https://evil-gymbuddy.vercel.app", prodCfg), false);
  assert.equal(isOriginAllowed("https://evil.example.com", prodCfg), false);
  assert.equal(isOriginAllowed("http://localhost:3000", prodCfg), false);
  assert.equal(isOriginAllowed("null", prodCfg), false);

  const devCfg = loadConfig(
    makeValidEnv({
      NODE_ENV: "development",
      FRONTEND_ORIGIN: "http://localhost:3000",
    }),
    { loadFile: false }
  );
  assert.equal(isOriginAllowed("http://localhost:3000", devCfg), true);
  assert.equal(isOriginAllowed("http://127.0.0.1:3000", devCfg), true);
  assert.equal(isOriginAllowed("https://evil.example.com", devCfg), false);
});

test("MongoDB pool options are configured conservatively for Atlas M0", () => {
  assert.equal(POOL_OPTIONS.maxPoolSize, 10);
  assert.equal(POOL_OPTIONS.minPoolSize, 0);
  assert.ok(POOL_OPTIONS.serverSelectionTimeoutMS > 0);
  assert.ok(POOL_OPTIONS.socketTimeoutMS > 0);
});

test("CORS preflight, error CORS headers, disallowed origin 403, and /api/health", async () => {
  const cfg = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(cfg);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Valid OPTIONS preflight for /api/auth/login
    const preflight = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:3000",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type, Authorization",
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(preflight.headers.get("access-control-allow-credentials"), "true");
    assert.match(preflight.headers.get("access-control-allow-methods") || "", /POST/);
    assert.match(preflight.headers.get("access-control-allow-headers") || "", /Content-Type/i);

    // 2. Disallowed origin gets 403 and NO Access-Control-Allow-Origin
    const blocked = await fetch(`${baseUrl}/api/auth/login`, {
      method: "OPTIONS",
      headers: {
        Origin: "https://evil.example.com",
        "Access-Control-Request-Method": "POST",
      },
    });
    assert.equal(blocked.status, 403);
    assert.equal(blocked.headers.get("access-control-allow-origin"), null);

    // 3. Error response (401 on protected route) still carries CORS headers
    const unauth = await fetch(`${baseUrl}/api/me`, {
      headers: { Origin: "http://localhost:3000" },
    });
    assert.equal(unauth.status, 401);
    assert.equal(unauth.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(unauth.headers.get("access-control-allow-credentials"), "true");

    // 4. Health check returns 503 when disconnected (never hardcoded ok)
    const dbState = await checkDbHealth();
    assert.equal(dbState.connected, false);
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 503);
    const body = await health.json();
    assert.equal(body.status, "error");
    assert.equal(body.server, "running");
    assert.equal(body.database, "disconnected");
    assert.equal(JSON.stringify(body).includes("mongodb"), false);
  } finally {
    server.close();
  }
});
