const fs = require("fs");
const path = require("path");
const { z } = require("zod");

const REQUIRED_MODEL_VARS = [
  "SARVAM_API_KEY",
  "SARVAM_BASE_URL",
  "SARVAM_STT_MODEL",
  "SARVAM_CHAT_MODEL",
  "SARVAM_INTENT_MODEL",
  "SARVAM_DECISION_MODEL",
  "SARVAM_TTS_MODEL",
  "SARVAM_TTS_VOICE",
  "SARVAM_TTS_CLIP_MODEL",
  "SARVAM_TTS_CLIP_VOICE",
  "SARVAM_VISION_MODEL",
];

const envSchema = z.object({
  SARVAM_API_KEY: z.string().min(1),
  SARVAM_BASE_URL: z.string().url(),
  SARVAM_STT_MODEL: z.string().min(1),
  SARVAM_CHAT_MODEL: z.string().min(1),
  SARVAM_INTENT_MODEL: z.string().min(1),
  SARVAM_DECISION_MODEL: z.string().min(1),
  SARVAM_TTS_MODEL: z.string().min(1),
  SARVAM_TTS_VOICE: z.string().min(1),
  SARVAM_TTS_CLIP_MODEL: z.string().min(1),
  SARVAM_TTS_CLIP_VOICE: z.string().min(1),
  SARVAM_VISION_MODEL: z.string().min(1),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().min(1),
  FRONTEND_ORIGIN: z.string().url(),
  PORT: z.coerce.number().int().min(1).max(65535),
  NODE_ENV: z.enum(["development", "test", "production"]).optional().default("development"),
});

function loadDotEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  console.log(`[env] Reading .env file from: ${filePath}`);
  // Split by newlines and process each line
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    // Remove surrounding quotes if present
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    console.log(`[env] Parsed: ${key}=${value}`);
    // Only set if not already set in process.env
    if (process.env[key] === undefined) {
      process.env[key] = value;
      console.log(`[env] loaded ${key} from .env file`);
    } else {
      console.log(`[env] skipping ${key} - already set to "${process.env[key].substring(0, 20)}..."`);
    }
  }
}

function loadConfig(envSource = process.env, { loadFile = true } = {}) {
  if (loadFile) {
    loadDotEnvFile(path.resolve(__dirname, "../../.env"));
  }
  const parsed = envSchema.safeParse(envSource);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
    const err = new Error(`Invalid or missing environment variables: ${missing.join("; ")}`);
    err.code = "ENV_CONFIG_ERROR";
    throw err;
  }

  const data = parsed.data;
  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProd: data.NODE_ENV === "production",
    port: data.PORT,
    frontendOrigin: data.FRONTEND_ORIGIN.replace(/\/+$/, ""),
    mongoUri: data.MONGODB_URI,
    jwtSecret: data.JWT_SECRET,
    jwtExpiresIn: data.JWT_EXPIRES_IN,
    sarvam: Object.freeze({
      apiKey: data.SARVAM_API_KEY,
      baseUrl: data.SARVAM_BASE_URL.replace(/\/+$/, ""),
      sttModel: data.SARVAM_STT_MODEL,
      chatModel: data.SARVAM_CHAT_MODEL,
      intentModel: data.SARVAM_INTENT_MODEL,
      decisionModel: data.SARVAM_DECISION_MODEL,
      ttsModel: data.SARVAM_TTS_MODEL,
      ttsVoice: data.SARVAM_TTS_VOICE,
      ttsClipModel: data.SARVAM_TTS_CLIP_MODEL,
      ttsClipVoice: data.SARVAM_TTS_CLIP_VOICE,
      visionModel: data.SARVAM_VISION_MODEL,
    }),
  });
}

let cachedConfig = null;

function getConfig() {
  if (!cachedConfig) {
    cachedConfig = loadConfig();
  }
  return cachedConfig;
}

function setConfigForTests(config) {
  cachedConfig = config;
}

module.exports = {
  REQUIRED_MODEL_VARS,
  loadConfig,
  getConfig,
  setConfigForTests,
};
