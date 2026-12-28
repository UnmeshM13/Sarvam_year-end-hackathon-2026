const { getConfig } = require("../config/env");
const { translateText } = require("./sarvam/client");

const MAYURA_LANGS = new Set([
  "en-IN",
  "hi-IN",
  "bn-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "od-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
]);

const SARVAM_TRANSLATE_LANGS = new Set([
  ...MAYURA_LANGS,
  "as-IN",
  "brx-IN",
  "doi-IN",
  "kok-IN",
  "ks-IN",
  "mai-IN",
  "mni-IN",
  "ne-IN",
  "sa-IN",
  "sat-IN",
  "sd-IN",
  "ur-IN",
]);

const SHORT_TO_BCP47 = {
  en: "en-IN",
  hi: "hi-IN",
  hinglish: "hi-IN",
  bn: "bn-IN",
  gu: "gu-IN",
  kn: "kn-IN",
  ml: "ml-IN",
  mr: "mr-IN",
  od: "od-IN",
  pa: "pa-IN",
  ta: "ta-IN",
  te: "te-IN",
  as: "as-IN",
  ur: "ur-IN",
  ne: "ne-IN",
  kok: "kok-IN",
  ks: "ks-IN",
  sd: "sd-IN",
  sa: "sa-IN",
  sat: "sat-IN",
  mni: "mni-IN",
  brx: "brx-IN",
  mai: "mai-IN",
  doi: "doi-IN",
};

function resolveTranslationTarget(langCode) {
  const raw = String(langCode || "en-IN").trim();
  const isHinglish = raw.toLowerCase() === "hinglish";
  const bcp47 = SHORT_TO_BCP47[raw.toLowerCase()] || raw;
  return { bcp47, isHinglish };
}

function selectTranslationModel(langCode, preferredModel = "mayura:v1", fallbackModel = "sarvam-translate:v1") {
  const { bcp47, isHinglish } = resolveTranslationTarget(langCode);
  if (bcp47 === "en-IN") {
    return null; // Already English
  }
  if (MAYURA_LANGS.has(bcp47)) {
    return {
      model: preferredModel,
      targetLanguageCode: bcp47,
      mode: isHinglish ? "code-mixed" : "formal",
      maxChars: 1000,
    };
  }
  if (SARVAM_TRANSLATE_LANGS.has(bcp47)) {
    return {
      model: fallbackModel,
      targetLanguageCode: bcp47,
      mode: "formal",
      maxChars: 2000,
    };
  }
  return null;
}

function extractNumericTokens(text) {
  const matches = String(text || "").match(/\d+(?:\.\d+)?/g) || [];
  return matches.map((m) => String(Number(m))).sort();
}

function numbersMatch(sourceText, translatedText) {
  const a = extractNumericTokens(sourceText);
  const b = extractNumericTokens(translatedText);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Translates non-safety English text (e.g. progress notes, diet explanations)
 * into the user's language using mayura:v1 (code-mixed for Hinglish) or
 * sarvam-translate:v1. Falls back quietly to English on missing config,
 * unsupported language, char limit overflow, error, or mismatched numbers.
 */
async function translatePreservingNumbers(
  englishText,
  targetLang,
  { translateFn = translateText, enabledOverride } = {}
) {
  const original = String(englishText || "").trim();
  if (!original) {
    return { text: original, translated: false, model: null, fallbackReason: "empty" };
  }

  let cfg = null;
  try {
    cfg = getConfig().sarvam;
  } catch {
    cfg = null;
  }

  const enabled = enabledOverride !== undefined ? enabledOverride : Boolean(cfg?.translateEnabled);
  if (!enabled) {
    return { text: original, translated: false, model: null, fallbackReason: "disabled" };
  }

  const selection = selectTranslationModel(
    targetLang,
    cfg?.translateModel || "mayura:v1",
    cfg?.translateFallbackModel || "sarvam-translate:v1"
  );
  if (!selection) {
    return { text: original, translated: false, model: null, fallbackReason: "not_needed_or_unsupported" };
  }

  if (original.length > selection.maxChars) {
    return { text: original, translated: false, model: selection.model, fallbackReason: "exceeds_char_limit" };
  }

  try {
    const res = await translateFn({
      input: original,
      sourceLanguageCode: "en-IN",
      targetLanguageCode: selection.targetLanguageCode,
      model: selection.model,
      mode: selection.mode,
    });
    const out = String(res?.translated_text || "").trim();
    if (!out) {
      return { text: original, translated: false, model: selection.model, fallbackReason: "empty_output" };
    }
    if (!numbersMatch(original, out)) {
      return { text: original, translated: false, model: selection.model, fallbackReason: "numbers_changed" };
    }
    return {
      text: out,
      translated: true,
      model: selection.model,
      mode: selection.mode,
      targetLanguageCode: selection.targetLanguageCode,
    };
  } catch {
    return { text: original, translated: false, model: selection.model, fallbackReason: "api_error" };
  }
}

module.exports = {
  MAYURA_LANGS,
  SARVAM_TRANSLATE_LANGS,
  selectTranslationModel,
  extractNumericTokens,
  numbersMatch,
  translatePreservingNumbers,
};
