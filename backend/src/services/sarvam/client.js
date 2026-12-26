const { getConfig } = require("../../config/env");

const DEFAULT_TIMEOUT_MS = 10000;

function cleanMimeType(mimeType, fallback) {
  if (!mimeType || typeof mimeType !== "string") return fallback;
  return mimeType.split(";")[0].trim().toLowerCase() || fallback;
}

async function sarvamFetch(endpointPath, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const { sarvam } = getConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${sarvam.baseUrl}${endpointPath}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "api-subscription-key": sarvam.apiKey,
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      const err = new Error(`Sarvam request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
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
  }, 15000);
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
  }, 15000);
}

async function decisionCheck({ text }) {
  const { sarvam } = getConfig();
  return sarvamFetch("/v2/systemone", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: sarvam.decisionModel,
      input: String(text || "").slice(0, 500),
      instructions:
        'Classify workout safety risk. Reply JSON: {"severity":"none"|"modify"|"stop","reason":"short reason"}. Use "stop" for chest pain, sharp/stabbing pain, joint instability, dizziness, fainting, breathing trouble.',
    }),
  }, 6000);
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
  }, 20000);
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
  }, 12000);
}

module.exports = {
  transcribeAudio,
  chatCompletion,
  decisionCheck,
  analyzeEquipmentImage,
  synthesizeSpeech,
  cleanMimeType,
};
