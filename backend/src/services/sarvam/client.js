const { getConfig } = require("../../config/env");

const DEFAULT_TIMEOUT_MS = 10000;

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

async function transcribeAudio({ buffer, filename, mimeType, languageCode }) {
  const { sarvam } = getConfig();
  const form = new FormData();
  const blob = new Blob([buffer], { type: mimeType || "audio/webm" });
  form.append("file", blob, filename || "audio.webm");
  form.append("model", sarvam.sttModel);
  if (languageCode) {
    form.append("language_code", languageCode);
  }

  return sarvamFetch("/speech-to-text", {
    method: "POST",
    body: form,
  }, 15000);
}

async function chatCompletion({ messages, useIntentModel = false, temperature = 0.2, maxTokens = 512 }) {
  const { sarvam } = getConfig();
  const model = useIntentModel ? sarvam.intentModel : sarvam.chatModel;
  return sarvamFetch("/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  }, 12000);
}

async function decisionCheck({ text }) {
  const { sarvam } = getConfig();
  return sarvamFetch("/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: sarvam.decisionModel,
      temperature: 0,
      max_tokens: 150,
      messages: [
        {
          role: "system",
          content:
            'Classify workout safety risk. Reply ONLY JSON: {"severity":"none"|"modify"|"stop","reason":"short reason"}. Use "stop" for chest pain, sharp/stabbing pain, joint instability, dizziness, fainting, breathing trouble.',
        },
        { role: "user", content: String(text || "").slice(0, 500) },
      ],
    }),
  }, 6000);
}

async function synthesizeSpeech({ text, languageCode = "en-IN", useClipModel = false }) {
  const { sarvam } = getConfig();
  const model = useClipModel ? sarvam.ttsClipModel : sarvam.ttsModel;
  const speaker = useClipModel ? sarvam.ttsClipVoice : sarvam.ttsVoice;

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
  synthesizeSpeech,
};
