export interface LanguageOption {
  code: string;
  label: string;
  sttCode: string;
  ttsCode: string | null;
  bulbulSupported: boolean;
  voiceSafetyVerified: boolean;
}

/**
 * Verified against Sarvam AI docs:
 * - Saaras v4 (STT / Listen): 23 languages (22 scheduled Indian languages + en-IN) + auto ("unknown")
 * - Bulbul v4 (TTS / Speak): 11 languages (en-IN, hi-IN, bn-IN, gu-IN, kn-IN, ml-IN, mr-IN, od-IN, pa-IN, ta-IN, te-IN)
 * - Voice safety verified: ONLY languages whose pain & stop phrases are tested on both frontend and backend.
 */
export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "hinglish", label: "Hinglish", sttCode: "hi-IN", ttsCode: "en-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "en-IN", label: "English (India)", sttCode: "en-IN", ttsCode: "en-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "hi-IN", label: "Hindi (हिन्दी)", sttCode: "hi-IN", ttsCode: "hi-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "bn-IN", label: "Bengali (বাংলা)", sttCode: "bn-IN", ttsCode: "bn-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "gu-IN", label: "Gujarati (ગુજરાતી)", sttCode: "gu-IN", ttsCode: "gu-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "kn-IN", label: "Kannada (ಕನ್ನಡ)", sttCode: "kn-IN", ttsCode: "kn-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ml-IN", label: "Malayalam (മലയാളം)", sttCode: "ml-IN", ttsCode: "ml-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "mr-IN", label: "Marathi (मराठी)", sttCode: "mr-IN", ttsCode: "mr-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "od-IN", label: "Odia (ଓଡ଼ିଆ)", sttCode: "od-IN", ttsCode: "od-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "pa-IN", label: "Punjabi (ਪੰਜਾਬੀ)", sttCode: "pa-IN", ttsCode: "pa-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ta-IN", label: "Tamil (தமிழ்)", sttCode: "ta-IN", ttsCode: "ta-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "te-IN", label: "Telugu (తెలుగు)", sttCode: "te-IN", ttsCode: "te-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "as-IN", label: "Assamese (অসমীয়া)", sttCode: "as-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ur-IN", label: "Urdu (اردو)", sttCode: "ur-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ne-IN", label: "Nepali (नेपाली)", sttCode: "ne-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "kok-IN", label: "Konkani (कोंकणी)", sttCode: "kok-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "ks-IN", label: "Kashmiri (कॉशुर)", sttCode: "ks-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sd-IN", label: "Sindhi (سنڌي)", sttCode: "sd-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sa-IN", label: "Sanskrit (संस्कृतम्)", sttCode: "sa-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "sat-IN", label: "Santali (ᱥᱟᱱᱛᱟᱲᱤ)", sttCode: "sat-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "mni-IN", label: "Manipuri (মৈতৈলোন্)", sttCode: "mni-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "brx-IN", label: "Bodo (बड़ो)", sttCode: "brx-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "mai-IN", label: "Maithili (मैथिली)", sttCode: "mai-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "doi-IN", label: "Dogri (डोगरी)", sttCode: "doi-IN", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
  { code: "auto", label: "Auto-detect", sttCode: "unknown", ttsCode: null, bulbulSupported: false, voiceSafetyVerified: false },
];

const LEGACY_ALIASES: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
};

const OPTION_MAP = new Map(LANGUAGE_OPTIONS.map((o) => [o.code, o]));

export function getLanguageOption(code?: string | null): LanguageOption {
  const clean = String(code || "hinglish").trim().replace(/_/g, "-");
  const mapped = LEGACY_ALIASES[clean] || clean;
  return OPTION_MAP.get(mapped) || OPTION_MAP.get("hinglish")!;
}

export function isVoiceSafetyVerified(code?: string | null): boolean {
  return getLanguageOption(code).voiceSafetyVerified;
}

export function isBulbulSupported(code?: string | null): boolean {
  return getLanguageOption(code).bulbulSupported;
}

export interface ReviewedSafetyCopy {
  stopTitle: string;
  stopBody: string;
  stopButton: string;
  voiceSafetyUnavailable: string;
  textOnlyTts: string;
}

/**
 * Fixed, reviewed translations for safety messages.
 * Unverified languages intentionally use reviewed English rather than unreviewed translations.
 */
export function getReviewedSafetyCopy(code?: string | null): ReviewedSafetyCopy {
  const opt = getLanguageOption(code);
  if (opt.code === "hi-IN") {
    return {
      stopTitle: "तुरंत व्यायाम बंद करें",
      stopBody:
        "कृपया तुरंत व्यायाम बंद करें और डॉक्टर से संपर्क करें। जब तक डॉक्टर सुरक्षित न कहें, कोई और एक्सरसाइज न करें।",
      stopButton: "सेशन बंद करें (Stop)",
      voiceSafetyUnavailable:
        "इस भाषा में वॉइस सेफ्टी अभी उपलब्ध नहीं है। दर्द होने पर Stop बटन दबाएं।",
      textOnlyTts: "इस भाषा में ऑडियो उपलब्ध नहीं है — स्क्रीन पर निर्देश देखें।",
    };
  }
  if (opt.code === "hinglish") {
    return {
      stopTitle: "Exercise Turant Roko",
      stopBody:
        "Please turant exercise band karo aur doctor se check karwao. Jab tak doctor safe na kahe, koi aur exercise mat karo.",
      stopButton: "Stop / End session",
      voiceSafetyUnavailable:
        "Voice safety is unavailable in this language yet — use the Stop button anytime you feel pain or dizziness.",
      textOnlyTts: "Audio output unavailable for this language — follow on-screen text cues.",
    };
  }
  return {
    stopTitle: "Stop Exercising Now",
    stopBody:
      "Please stop exercising right away and seek medical help. Do not try another exercise until a doctor says it is safe.",
    stopButton: "End session",
    voiceSafetyUnavailable:
      "Voice safety is unavailable in this language yet. Use the visible Stop button if you feel pain or dizziness.",
    textOnlyTts: "Speech output is not supported for this language — on-screen text is shown instead.",
  };
}
