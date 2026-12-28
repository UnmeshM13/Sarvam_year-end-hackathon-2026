const { getConfig } = require("../../config/env");

const DEFAULT_TIMEOUT_MS = 10000;
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);

function parseRetryAfterMs(headerVal) {
  if (!headerVal) return null;
  const secs = Number(headerVal);
  if (Number.isFinite(secs) && secs >= 0) return Math.min(secs * 1000, 5000);
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) return Math.max(0, Math.min(dateMs - Date.now(), 5000));
  return null;
}

function cleanMimeType(mimeType, fallback) {
  if (!mimeType || typeof mimeType !== "string") return fallback;
  return mimeType.split(";")[0].trim().toLowerCase() || fallback;
}

async function sarvamFetch(
  endpointPath,
  options = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  { maxRetries = 2, baseDelayMs = 250, totalBudgetMs = 20000, fetchFn = fetch, sleepFn } = {}
) {
  const { sarvam } = getConfig();
  const sleep = sleepFn || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const deadline = Date.now() + totalBudgetMs;

  let lastErr;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      throw lastErr || new Error("Sarvam request timed out");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(timeoutMs, remainingMs));

    try {
      const response = await fetchFn(`${sarvam.baseUrl}${endpointPath}`, {
        ...options,
        signal: controller.signal,
        headers: {
          "api-subscription-key": sarvam.apiKey,
          ...(options.headers || {}),
        },
      });
      if (!response.ok) {
        const errorBody =
          typeof response.text === "function"
            ? (await response.text().catch(() => "")).slice(0, 500)
            : "";
        const err = new Error(`Sarvam request failed (${response.status})`);
        err.status = response.status;
        if (errorBody) err.body = errorBody;
        lastErr = err;
        if (RETRYABLE_STATUSES.has(response.status) && attempt < maxRetries) {
          const retryAfter = parseRetryAfterMs(response.headers?.get?.("retry-after"));
          const jitter = Math.floor(Math.random() * 120);
          const delay = retryAfter ?? baseDelayMs * 2 ** attempt + jitter;
          if (Date.now() + delay < deadline) {
            await sleep(delay);
            continue;
          }
        }
        throw err;
      }
      return await response.json();
    } catch (err) {
      lastErr = err;
      const isNetworkOrAbort = !err?.status;
      if (isNetworkOrAbort && attempt < maxRetries) {
        const jitter = Math.floor(Math.random() * 120);
        const delay = baseDelayMs * 2 ** attempt + jitter;
        if (Date.now() + delay < deadline) {
          await sleep(delay);
          continue;
        }
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error("Sarvam request failed");
}

async function transcribeAudio({ buffer, filename, mimeType, languageCode, mode = "transcribe" }) {
  const { sarvam } = getConfig();
  const cleanType = cleanMimeType(mimeType, "audio/wav");
  const safeName = filename || (cleanType.includes("wav") ? "audio.wav" : "audio.webm");

  const form = new FormData();
  const blob = new Blob([buffer], { type: cleanType });
  form.append("file", blob, safeName);
  form.append("model", sarvam.sttModel);
  if (mode) {
    form.append("mode", mode);
  }
  if (languageCode && languageCode !== "unknown") {
    form.append("language_code", languageCode);
  }

  return sarvamFetch("/speech-to-text", {
    method: "POST",
    body: form,
  }, 15000, { maxRetries: 2, totalBudgetMs: 20000 });
}

async function chatCompletion({
  messages,
  useIntentModel = false,
  temperature = 0.2,
  maxTokens,
}) {
  const { sarvam } = getConfig();
  const model = useIntentModel ? sarvam.intentModel : sarvam.chatModel;
  // sarvam-105b uses reasoning tokens, so allocate enough room for final content.
  const tokens = maxTokens ?? (useIntentModel ? 200 : 700);
  return sarvamFetch("/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: tokens,
    }),
  }, 15000, { maxRetries: 2, totalBudgetMs: 20000 });
}

async function decisionCheck({ text }) {
  const { sarvam } = getConfig();
  // Safety checks must fail fast to local deterministic rules without waiting on retries.
  return sarvamFetch("/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: sarvam.decisionModel,
      state: String(text || "").slice(0, 500),
      questions: {
        severity: {
          type: "choice",
          instructions: "What is the workout safety risk in this note?",
          criteria: {
            none: "No safety concern",
            modify: "Mild discomfort; the exercise should be adjusted",
            stop: "Chest pain, sharp or stabbing pain, joint instability, dizziness, fainting or breathing trouble",
          },
        },
      },
    }),
  }, 6000, { maxRetries: 0, totalBudgetMs: 6000 });
}

async function analyzeEquipmentImage({ buffer, mimeType }) {
  const { sarvam } = getConfig();
  const cleanType = cleanMimeType(mimeType, "image/jpeg");
  const base64 = buffer.toString("base64");
  const dataUri = `data:${cleanType};base64,${base64}`;

  return sarvamFetch("/v2/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: sarvam.visionModel,
      temperature: 0.1,
      max_tokens: 350,
      messages: [
        {
          role: "system",
          content:
            'Identify gym equipment visible in the photo. Allowed IDs: "dumbbells", "barbell", "bench", "cable", "machine", "pullup_bar", "kettlebell", "bodyweight". Reply ONLY JSON: {"items":[{"equipment":"allowed_id_or_other","label":"short name","confidence":0.0_to_1.0,"supported":true_or_false}],"note":"short note"}. If blurry or not gym equipment, return empty items or supported:false with low confidence.',
        },
        {
          role: "user",
          content: [
            { type: "text", text: "What gym equipment is in this photo?" },
            { type: "image_url", image_url: { url: dataUri } },
          ],
        },
      ],
    }),
  }, 20000, { maxRetries: 1, totalBudgetMs: 25000 });
}

async function synthesizeSpeech({ text, languageCode = "en-IN", useClipModel = false }) {
  const { sarvam } = getConfig();
  const model = useClipModel ? sarvam.ttsClipModel : sarvam.ttsModel;
  const langVoice = sarvam.ttsVoicesByLang && sarvam.ttsVoicesByLang[languageCode];
  const speaker = useClipModel ? sarvam.ttsClipVoice : (langVoice || sarvam.ttsVoice);

  return sarvamFetch("/text-to-speech", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: String(text || "").slice(0, 500),
      target_language_code: languageCode,
      model,
      speaker,
    }),
  }, 12000, { maxRetries: 2, totalBudgetMs: 15000 });
}

/**
 * Translate short text via POST /translate.
 * - mayura:v1: max 1000 chars, 11-lang set, supports code-mixed mode
 * - sarvam-translate:v1: max 2000 chars, 23-lang set, formal mode only
 */
async function translateText({
  input,
  sourceLanguageCode = "en-IN",
  targetLanguageCode,
  model = "mayura:v1",
  mode = "formal",
}) {
  const maxChars = model === "mayura:v1" ? 1000 : 2000;
  const trimmed = String(input || "").slice(0, maxChars);
  const effectiveMode = model === "mayura:v1" ? mode : "formal";
  return sarvamFetch("/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: trimmed,
      source_language_code: sourceLanguageCode,
      target_language_code: targetLanguageCode,
      model,
      mode: effectiveMode,
    }),
  }, 10000);
}

/**
 * Dictate a clip via POST /v2/dictate (no trailing slash!).
 * Empty optional form fields return 400 per docs, so omit them when unset.
 */
async function dictateAudioClip({ buffer, filename, mimeType, languageCode, style, outputRules, model }) {
  const cleanType = cleanMimeType(mimeType, "audio/wav");
  const safeName = filename || (cleanType.includes("wav") ? "journal.wav" : "journal.webm");
  // Dictate uses or-IN for Odia instead of od-IN
  const normalizedLang = languageCode === "od-IN" ? "or-IN" : languageCode;

  const form = new FormData();
  const blob = new Blob([buffer], { type: cleanType });
  form.append("file", blob, safeName);
  if (normalizedLang && normalizedLang !== "unknown" && normalizedLang !== "auto") {
    form.append("language_code", normalizedLang);
  }
  if (model) {
    form.append("model", String(model).trim());
  }
  if (style && typeof style === "object") {
    form.append("style", JSON.stringify(style));
  }
  if (outputRules && String(outputRules).trim()) {
    form.append("output_rules", String(outputRules).trim());
  }

  return sarvamFetch("/v2/dictate", {
    method: "POST",
    body: form,
  }, 20000, { maxRetries: 1, totalBudgetMs: 25000 });
}

/**
 * Document AI Extract (async): submit -> poll status -> fetch results.
 * Never stores the uploaded file.
 */
async function submitDocAiExtract({ buffer, filename, mimeType, schema, language = "en-IN", idempotencyKey }) {
  const cleanType = cleanMimeType(mimeType, "application/pdf");
  const safeName = filename || (cleanType.includes("pdf") ? "physio.pdf" : "physio.jpg");
  const form = new FormData();
  const blob = new Blob([buffer], { type: cleanType });
  form.append("file", blob, safeName);
  form.append("schema", JSON.stringify(schema));
  if (language) {
    form.append("language", language);
  }

  const headers = {};
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  return sarvamFetch("/doc-ai/v1/job/extract", {
    method: "POST",
    headers,
    body: form,
  }, 20000, { maxRetries: 1, totalBudgetMs: 25000 });
}

async function getDocAiJobStatus(jobId) {
  return sarvamFetch(`/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`, {
    method: "GET",
  }, 10000);
}

async function getDocAiJobResults(jobId) {
  return sarvamFetch(`/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`, {
    method: "GET",
  }, 15000);
}

/**
 * Managed Agents (different base URL and auth headers!):
 * Base URL: https://chat.sarvamclaw.sarvam.ai
 * Headers: Authorization: Bearer <key>, X-Panja-Origin: managed_agents
 */
async function managedAgentFetch(endpointPath, options = {}, timeoutMs = 15000) {
  const { sarvam } = getConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${sarvam.managedAgentsBaseUrl}${endpointPath}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${sarvam.apiKey}`,
        "X-Panja-Origin": "managed_agents",
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const err = new Error(`Managed Agent request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function createManagedAgentSession(agentId) {
  const res = await managedAgentFetch("/v1/conversations", {
    method: "POST",
    body: JSON.stringify({ agentId }),
  });
  return res.json();
}

async function sendManagedAgentMessage({ sessionId, agentId, messageId, text }) {
  const res = await managedAgentFetch("/v1/responses", {
    method: "POST",
    body: JSON.stringify({
      id: sessionId,
      agentId,
      message: {
        id: messageId,
        role: "user",
        parts: [{ type: "text", text }],
      },
    }),
  }, 25000);
  return res.text();
}

module.exports = {
  transcribeAudio,
  chatCompletion,
  decisionCheck,
  analyzeEquipmentImage,
  synthesizeSpeech,
  translateText,
  dictateAudioClip,
  submitDocAiExtract,
  getDocAiJobStatus,
  getDocAiJobResults,
  createManagedAgentSession,
  sendManagedAgentMessage,
  sarvamFetch,
  cleanMimeType,
};
