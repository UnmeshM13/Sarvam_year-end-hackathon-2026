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

function parseOriginList(raw) {
  return String(raw || "")
    .split(",")
    .map((entry) => entry.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

const originEntrySchema = z.string().url();

const envSchema = z
  .object({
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
    FRONTEND_ORIGIN: z.string().optional(),
    FRONTEND_URL: z.string().optional(),
    PORT: z.coerce.number().int().min(1).max(65535),
    NODE_ENV: z.enum(["development", "test", "production"]).optional().default("development"),
    // Optional feature flags / overrides (missing values disable the feature, never block startup)
    SARVAM_TRANSLATE_ENABLED: z.string().optional(),
    SARVAM_TRANSLATE_MODEL: z.string().optional(),
    SARVAM_TRANSLATE_FALLBACK_MODEL: z.string().optional(),
    SARVAM_DICTATE_ENABLED: z.string().optional(),
    SARVAM_DICTATE_MODEL: z.string().optional(),
    SARVAM_DOC_AI_ENABLED: z.string().optional(),
    SARVAM_DUBBING_ENABLED: z.string().optional(),
    SARVAM_MANAGED_AGENTS_BASE_URL: z.string().url().optional(),
    SARVAM_WEEKLY_AGENT_ID: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const rawOrigin = data.FRONTEND_ORIGIN || data.FRONTEND_URL;
    if (!rawOrigin || !rawOrigin.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["FRONTEND_ORIGIN"],
        message: "FRONTEND_ORIGIN (or FRONTEND_URL) is required",
      });
      return;
    }
    const list = parseOriginList(rawOrigin);
    if (list.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["FRONTEND_ORIGIN"],
        message: "At least one valid frontend origin URL is required",
      });
      return;
    }
    for (const origin of list) {
      if (origin === "*") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["FRONTEND_ORIGIN"],
          message: "Wildcard '*' origin is not allowed with credentials",
        });
        continue;
      }
      if (!originEntrySchema.safeParse(origin).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["FRONTEND_ORIGIN"],
          message: `Invalid origin URL: ${origin}`,
        });
      }
    }
  });

function loadDotEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    // Never overwrite variables already provided by the host environment
    // and never log secret values.
    if (process.env[key] === undefined) {
      process.env[key] = value;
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
  const allowedOrigins = Object.freeze(
    Array.from(
      new Set([
        ...parseOriginList(data.FRONTEND_ORIGIN),
        ...parseOriginList(data.FRONTEND_URL),
      ])
    )
  );
  const frontendOrigin = allowedOrigins[0];

  // Optional per-language TTS voice overrides from env (e.g. SARVAM_TTS_VOICE_HI_IN),
  // falling back to SARVAM_TTS_VOICE so no voice ID is hardcoded in source.
  const ttsVoicesByLang = {};
  for (const [key, val] of Object.entries(envSource || {})) {
    if (key.startsWith("SARVAM_TTS_VOICE_") && typeof val === "string" && val.trim()) {
      const rawLang = key.slice("SARVAM_TTS_VOICE_".length).replace(/_/g, "-");
      const [langPart, regionPart] = rawLang.split("-");
      const langKey = regionPart
        ? `${langPart.toLowerCase()}-${regionPart.toUpperCase()}`
        : rawLang.toLowerCase();
      ttsVoicesByLang[langKey] = val.trim();
    }
  }

  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProd: data.NODE_ENV === "production",
    port: data.PORT,
    frontendOrigin,
    allowedOrigins,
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
      ttsVoicesByLang: Object.freeze(ttsVoicesByLang),
      ttsClipModel: data.SARVAM_TTS_CLIP_MODEL,
      ttsClipVoice: data.SARVAM_TTS_CLIP_VOICE,
      visionModel: data.SARVAM_VISION_MODEL,
      translateEnabled: String(data.SARVAM_TRANSLATE_ENABLED || "").toLowerCase() === "true" || Boolean(data.SARVAM_TRANSLATE_MODEL),
      translateModel: (data.SARVAM_TRANSLATE_MODEL || "mayura:v1").trim(),
      translateFallbackModel: (data.SARVAM_TRANSLATE_FALLBACK_MODEL || "sarvam-translate:v1").trim(),
      dictateEnabled: String(data.SARVAM_DICTATE_ENABLED || "").toLowerCase() === "true" || Boolean(data.SARVAM_DICTATE_MODEL),
      dictateModel: (data.SARVAM_DICTATE_MODEL || "").trim() || null,
      docAiEnabled: String(data.SARVAM_DOC_AI_ENABLED || "").toLowerCase() === "true",
      dubbingEnabled: String(data.SARVAM_DUBBING_ENABLED || "").toLowerCase() === "true",
      managedAgentsBaseUrl: (data.SARVAM_MANAGED_AGENTS_BASE_URL || "https://chat.sarvamclaw.sarvam.ai").replace(/\/+$/, ""),
      weeklyAgentId: (data.SARVAM_WEEKLY_AGENT_ID || "").trim() || null,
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
