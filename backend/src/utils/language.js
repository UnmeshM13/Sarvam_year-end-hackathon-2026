// Verified against Sarvam AI docs:
// - Saaras v4 (STT): 23 languages (22 scheduled Indian languages + en-IN) + "unknown" auto-detect
// - Bulbul v4 (TTS): 11 languages (en-IN, hi-IN, bn-IN, gu-IN, kn-IN, ml-IN, mr-IN, od-IN, pa-IN, ta-IN, te-IN)

const SAARAS_V4_LANGUAGES = Object.freeze([
  { code: "en-IN", label: "English (India)", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "hi-IN", label: "Hindi (हिन्दी)", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "hinglish", label: "Hinglish", sttCode: "hi-IN", ttsCode: "en-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "en", label: "English", sttCode: "en-IN", ttsCode: "en-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "hi", label: "Hindi", sttCode: "hi-IN", ttsCode: "hi-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "bn-IN", label: "Bengali (বাংলা)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "gu-IN", label: "Gujarati (ગુજરાતી)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "kn-IN", label: "Kannada (ಕನ್ನಡ)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ml-IN", label: "Malayalam (മലയാളം)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "mr-IN", label: "Marathi (मराठी)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "od-IN", label: "Odia (ଓଡ଼ିଆ)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "pa-IN", label: "Punjabi (ਪੰਜਾਬੀ)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ta-IN", label: "Tamil (தமிழ்)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "te-IN", label: "Telugu (తెలుగు)", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "as-IN", label: "Assamese (অসমীয়া)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ur-IN", label: "Urdu (اردو)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ne-IN", label: "Nepali (नेपाली)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "kok-IN", label: "Konkani (कोंकणी)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ks-IN", label: "Kashmiri (कॉशुर)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sd-IN", label: "Sindhi (سنڌي)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sa-IN", label: "Sanskrit (संस्कृतम्)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sat-IN", label: "Santali (ᱥᱟᱱᱛᱟᱲᱤ)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "mni-IN", label: "Manipuri (মৈতৈলোন্)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "brx-IN", label: "Bodo (बड़ो)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "mai-IN", label: "Maithili (मैथिली)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "doi-IN", label: "Dogri (डोगरी)", bulbulSupported: false, voiceSafetyVerified: false },
  { code: "auto", label: "Auto-detect", sttCode: "unknown", ttsCode: "en-IN", bulbulSupported: false, voiceSafetyVerified: false },
]);

const BULBUL_V4_LANGUAGE_CODES = new Set(
  SAARAS_V4_LANGUAGES.filter((l) => l.bulbulSupported).map((l) => l.ttsCode || l.code)
);

const LANGUAGE_MAP = new Map(SAARAS_V4_LANGUAGES.map((l) => [l.code, l]));

function getLanguageMeta(code) {
  if (!code) return LANGUAGE_MAP.get("hinglish");
  const normalized = String(code).trim().replace(/_/g, "-");
  return LANGUAGE_MAP.get(normalized) || null;
}

function isBulbulSupported(code) {
  const meta = getLanguageMeta(code);
  if (meta) return Boolean(meta.bulbulSupported);
  return BULBUL_V4_LANGUAGE_CODES.has(String(code || "").trim().replace(/_/g, "-"));
}

function isVoiceSafetyVerified(code) {
  const meta = getLanguageMeta(code);
  return Boolean(meta && meta.voiceSafetyVerified);
}

function resolveSttLanguageCode(code) {
  const meta = getLanguageMeta(code);
  if (!meta) return "unknown";
  return meta.sttCode || meta.code;
}

function resolveTtsLanguageCode(code) {
  const meta = getLanguageMeta(code);
  if (!meta || !meta.bulbulSupported) return null;
  return meta.ttsCode || meta.code;
}

const ALL_PROFILE_LANGUAGE_CODES = SAARAS_V4_LANGUAGES.map((l) => l.code);

module.exports = {
  SAARAS_V4_LANGUAGES,
  BULBUL_V4_LANGUAGE_CODES,
  ALL_PROFILE_LANGUAGE_CODES,
  getLanguageMeta,
  isBulbulSupported,
  isVoiceSafetyVerified,
  resolveSttLanguageCode,
  resolveTtsLanguageCode,
};
