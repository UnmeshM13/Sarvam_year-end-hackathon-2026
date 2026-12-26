const SUPPORTED_LANGUAGES = {
  en_IN: "English (India)",
  hi_IN: "Hindi",
  bn_IN: "Bengali",
  gu_IN: "Gujarati",
  kn_IN: "Kannada",
  ml_IN: "Malayalam",
  mr_IN: "Marathi",
  od_IN: "Odia",
  pa_IN: "Punjabi",
  ta_IN: "Tamil",
  te_IN: "Telugu",
};

// Helper to validate language code
const isValidLanguage = (lang) => {
  if (lang === "auto") return true; // Allow auto-detect
  // Normalize hyphen to underscore for lookup
  const normalizedLang = lang.replace(/-/g, "_");
  return !!SUPPORTED_LANGUAGES[normalizedLang];
};

// Get language display name for UI
const getLanguageDisplayName = (lang) => {
  if (!lang || lang === "auto") return "Auto-detect";
  // Normalize hyphen to underscore for lookup
  const normalizedLang = lang.replace(/-/g, "_");
  const displayName = SUPPORTED_LANGUAGES[normalizedLang] || lang;
  return displayName;
};

// Convert user input language code to database format (hyphen -> underscore)
const normalizeLanguageCode = (lang) => {
  if (!lang || lang === "auto") return lang;
  return lang.replace(/-/g, "_");
};

module.exports = {
  SUPPORTED_LANGUAGES,
  isValidLanguage,
  getLanguageDisplayName,
  normalizeLanguageCode,
};
