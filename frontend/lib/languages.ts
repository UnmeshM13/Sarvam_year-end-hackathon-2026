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
  { code: "bn-IN", label: "Bengali (বাংলা)", sttCode: "bn-IN", ttsCode: "bn-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "gu-IN", label: "Gujarati (ગુજરાતી)", sttCode: "gu-IN", ttsCode: "gu-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "kn-IN", label: "Kannada (ಕನ್ನಡ)", sttCode: "kn-IN", ttsCode: "kn-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ml-IN", label: "Malayalam (മലയാളം)", sttCode: "ml-IN", ttsCode: "ml-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "mr-IN", label: "Marathi (मराठी)", sttCode: "mr-IN", ttsCode: "mr-IN", bulbulSupported: true, voiceSafetyVerified: true },
  { code: "od-IN", label: "Odia (ଓଡ଼ିଆ)", sttCode: "od-IN", ttsCode: "od-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "pa-IN", label: "Punjabi (ਪੰਜਾਬੀ)", sttCode: "pa-IN", ttsCode: "pa-IN", bulbulSupported: true, voiceSafetyVerified: false },
  { code: "ta-IN", label: "Tamil (தமிழ்)", sttCode: "ta-IN", ttsCode: "ta-IN", bulbulSupported: true, voiceSafetyVerified: true },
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
  if (opt.code === "ta-IN") {
    return {
      stopTitle: "உடனே பயிற்சியை நிறுத்துங்கள்",
      stopBody:
        "உடனடியாக உடற்பயிற்சியை நிறுத்தி மருத்துவ உதவி பெறுங்கள். மருத்துவர் பாதுகாப்பானது என கூறும் வரை வேறு பயிற்சி செய்ய வேண்டாம்.",
      stopButton: "பயிற்சியை முடி (Stop)",
      voiceSafetyUnavailable:
        "இந்த மொழியில் குரல் பாதுகாப்பு இன்னும் இல்லை. வலி இருந்தால் Stop பொத்தானை அழுத்தவும்.",
      textOnlyTts: "இந்த மொழியில் குரல் இல்லை — திரையில் உள்ள வழிகாட்டியைப் பார்க்கவும்.",
    };
  }
  if (opt.code === "bn-IN") {
    return {
      stopTitle: "এখনই ব্যায়াম বন্ধ করুন",
      stopBody:
        "অনুগ্রহ করে এখনই ব্যায়াম বন্ধ করুন এবং ডাক্তারের পরামর্শ নিন। ডাক্তার নিরাপদ না বলা পর্যন্ত আর কোনো ব্যায়াম করবেন না।",
      stopButton: "সেশন বন্ধ করুন (Stop)",
      voiceSafetyUnavailable:
        "এই ভাষায় ভয়েস সেফটি এখনো উপলব্ধ নয়। ব্যথা হলে Stop বোতাম চাপুন।",
      textOnlyTts: "এই ভাষায় অডিও নেই — স্ক্রিনের নির্দেশ দেখুন।",
    };
  }
  if (opt.code === "mr-IN") {
    return {
      stopTitle: "व्यायाम लगेच थांबवा",
      stopBody:
        "कृपया ताबडतोब व्यायाम थांबवा आणि डॉक्टरांचा सल्ला घ्या. डॉक्टर सुरक्षित म्हणेपर्यंत कोणताही व्यायाम करू नका.",
      stopButton: "सेशन बंद करा (Stop)",
      voiceSafetyUnavailable:
        "या भाषेत व्हॉइस सेफ्टी अद्याप उपलब्ध नाही. त्रास झाल्यास Stop बटण दाबा.",
      textOnlyTts: "या भाषेत ऑडिओ उपलब्ध नाही — स्क्रीनवरील सूचना पहा.",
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

export type CueTranslationLanguage =
  | "en-IN"
  | "hi-IN"
  | "hinglish"
  | "ta-IN"
  | "bn-IN"
  | "mr-IN";

export const CUE_TRANSLATION_LANGUAGES: readonly CueTranslationLanguage[] = [
  "en-IN",
  "hi-IN",
  "hinglish",
  "ta-IN",
  "bn-IN",
  "mr-IN",
];

/**
 * Translations for camera form cues.
 * Only languages with entries here are spoken; others show English text and stay silent.
 * NOTE: ta-IN, bn-IN and mr-IN entries are pending native-speaker review.
 */
export const REVIEWED_CUE_TRANSLATIONS: Record<
  string,
  Partial<Record<CueTranslationLanguage, string>>
> = {
  good: {
    "en-IN": "Good posture — keep moving smoothly.",
    "hi-IN": "सही पोस्चर है — आराम से रेप पूरा करें।",
    hinglish: "Sahi posture hai — aaram se rep poora karo.",
    "ta-IN": "நல்ல நிலை — மெதுவாகத் தொடருங்கள்.",
    "bn-IN": "ভালো ভঙ্গি — স্বাভাবিকভাবে চালিয়ে যান।",
    "mr-IN": "चांगली पोझिशन आहे — आरामात सुरू ठेवा.",
  },
  shallow_depth: {
    "en-IN": "Go a bit deeper — bend closer to knee height before standing up.",
    "hi-IN": "थोड़ा और नीचे जाएं, फिर खड़े हों।",
    hinglish: "Thoda aur neeche jaao, phir khade ho.",
    "ta-IN": "இன்னும் கொஞ்சம் கீழே போய், பிறகு எழுந்திருங்கள்.",
    "bn-IN": "আরও একটু নিচে নামুন, তারপর দাঁড়ান।",
    "mr-IN": "थोडे अजून खाली जा, मग वर उठा.",
  },
  forward_lean: {
    "en-IN": "Keep your chest up — avoid leaning too far forward.",
    "hi-IN": "सीना ऊपर रखें — ज़्यादा आगे न झुकें।",
    hinglish: "Seena upar rakho — zyada aage mat jhuko.",
    "ta-IN": "மார்பை நிமிர்த்தி வையுங்கள் — முன்னால் அதிகம் சாயாதீர்கள்.",
    "bn-IN": "বুক সোজা রাখুন — সামনে বেশি ঝুঁকবেন না।",
    "mr-IN": "छाती वर ठेवा — पुढे जास्त झुकू नका.",
  },
  knee_cave: {
    "en-IN": "Push your knees gently outward over your toes.",
    "hi-IN": "घुटने बाहर की तरफ रखें, अंदर न गिरने दें।",
    hinglish: "Ghutne bahar ki taraf rakho, andar mat girne do.",
    "ta-IN": "முழங்கால்களை வெளியே தள்ளுங்கள் — உள்ளே வளைக்காதீர்கள்.",
    "bn-IN": "হাঁটু দুটো বাইরের দিকে রাখুন — ভেতরে ঢুকতে দেবেন না।",
    "mr-IN": "गुडघे बाहेरच्या दिशेला ठेवा — आत झुकू देऊ नका.",
  },
  uneven_hips: {
    "en-IN": "Keep both hips level and share weight evenly on both feet.",
    "hi-IN": "दोनों पैरों पर बराबर वज़न रखें।",
    hinglish: "Dono pairon par barabar wazan rakho.",
    "ta-IN": "இரு கால்களிலும் எடையை சமமாக வையுங்கள்.",
    "bn-IN": "দুই পায়ে সমান ভর রাখুন।",
    "mr-IN": "दोन्ही पायांवर समान वजन ठेवा.",
  },
  shallow_lunge: {
    "en-IN": "Lower your back knee gently closer to the floor.",
    "hi-IN": "पिछला घुटना थोड़ा और नीचे लाएं।",
    hinglish: "Pichla ghutna thoda aur neeche lao.",
    "ta-IN": "பின் முழங்காலை இன்னும் கொஞ்சம் கீழே கொண்டு வாருங்கள்.",
    "bn-IN": "পেছনের হাঁটু আরও একটু নিচে নামান।",
    "mr-IN": "मागचा गुडघा थोडा अजून खाली आणा.",
  },
  lunge_lean: {
    "en-IN": "Keep your torso tall instead of leaning over the front knee.",
    "hi-IN": "कमर सीधी रखें, आगे न झुकें।",
    hinglish: "Seena seedha rakho, aage mat jhuko.",
    "ta-IN": "முதுகை நேராக வையுங்கள் — முன்னால் சாயாதீர்கள்.",
    "bn-IN": "পিঠ সোজা রাখুন — সামনে ঝুঁকবেন না।",
    "mr-IN": "पाठ सरळ ठेवा — पुढे झुकू नका.",
  },
  shallow_push: {
    "en-IN": "Bend elbows closer to 90 degrees for a full range rep.",
    "hi-IN": "कोहनी थोड़ा और मोड़ें, पूरा रेप करें।",
    hinglish: "Kohni thoda aur modo, full range mein jao.",
    "ta-IN": "முழங்கையை இன்னும் மடித்து, முழுதாகச் செய்யுங்கள்.",
    "bn-IN": "কনুই আরও একটু ভাঁজ করে পুরো রেপ করুন।",
    "mr-IN": "कोपर थोडे अजून वाकवा, पूर्ण रेप करा.",
  },
  shallow_press: {
    "en-IN": "Press fully overhead without arching your lower back.",
    "hi-IN": "हाथ पूरा ऊपर ले जाएं, कमर न झुकाएं।",
    hinglish: "Haath poora upar le jao, kamar mat jhukao.",
    "ta-IN": "கைகளை முழுதாக மேலே உயர்த்துங்கள் — இடுப்பை வளைக்காதீர்கள்.",
    "bn-IN": "হাত পুরো ওপরে তুলুন — কোমর বাঁকাবেন না।",
    "mr-IN": "हात पूर्ण वर न्या — कंबर वाकवू नका.",
  },
  shallow_row: {
    "en-IN": "Pull your elbow closer toward your ribs before extending.",
    "hi-IN": "कोहनी थोड़ा और पीछे खींचें।",
    hinglish: "Kohni thoda aur peeche kheencho.",
    "ta-IN": "முழங்கையை இன்னும் பின்னால் இழுங்கள்.",
    "bn-IN": "কনুই আরও একটু পেছনে টানুন।",
    "mr-IN": "कोपर थोडे अजून मागे ओढा.",
  },
  shallow_pulldown: {
    "en-IN": "Drive elbows further down toward your sides.",
    "hi-IN": "कोहनी थोड़ा और नीचे लाएं।",
    hinglish: "Kohni thoda aur neeche lao.",
    "ta-IN": "முழங்கைகளை இன்னும் கீழே கொண்டு வாருங்கள்.",
    "bn-IN": "কনুই আরও একটু নিচে নামান।",
    "mr-IN": "कोपर थोडे अजून खाली आणा.",
  },
  shallow_curl: {
    "en-IN": "Curl higher with elbows steady at your ribs.",
    "hi-IN": "हाथ पूरा ऊपर कर्ल करें, कोहनी स्थिर रखें।",
    hinglish: "Haath poora upar curl karo, kohni mat hilaao.",
    "ta-IN": "முழங்கையை நகர்த்தாமல் கையை முழுதாக மேலே மடியுங்கள்.",
    "bn-IN": "কনুই স্থির রেখে হাত পুরো ওপরে তুলুন।",
    "mr-IN": "कोपर स्थिर ठेवून हात पूर्ण वर आणा.",
  },
  curl_swing: {
    "en-IN": "Avoid swinging your back — keep torso tall.",
    "hi-IN": "कमर न झुलाएं, सीधे खड़े रहें।",
    hinglish: "Kamar mat jhulaao, seedhe khade raho.",
    "ta-IN": "உடலை ஆட்டாதீர்கள் — நேராக நில்லுங்கள்.",
    "bn-IN": "শরীর দোলাবেন না — সোজা হয়ে দাঁড়ান।",
    "mr-IN": "पाठ हलवू नका — सरळ उभे राहा.",
  },
  shallow_extension: {
    "en-IN": "Extend arms more fully while keeping upper arms steady.",
    "hi-IN": "कोहनी पूरी सीधी करें, ऊपरी बांह स्थिर रखें।",
    hinglish: "Kohni poori seedhi karo, upper arm steady rakho.",
    "ta-IN": "மேல் கையை அசைக்காமல் கையை முழுதாக நீட்டுங்கள்.",
    "bn-IN": "ওপরের হাত স্থির রেখে কনুই পুরো সোজা করুন।",
    "mr-IN": "वरचा हात स्थिर ठेवून कोपर पूर्ण सरळ करा.",
  },
  shallow_raise: {
    "en-IN": "Lift smoothly up to shoulder height.",
    "hi-IN": "हाथ कंधे की ऊंचाई तक उठाएं।",
    hinglish: "Haath kandhe ki height tak uthao.",
    "ta-IN": "தோள்பட்டை உயரம் வரை கையை உயர்த்துங்கள்.",
    "bn-IN": "কাঁধের উচ্চতা পর্যন্ত হাত তুলুন।",
    "mr-IN": "हात खांद्याच्या उंचीपर्यंत उचला.",
  },
  shallow_hinge: {
    "en-IN": "Push hips a bit further back with a flat back.",
    "hi-IN": "हिप्स थोड़ा और पीछे भेजें, पीठ सीधी रखें।",
    hinglish: "Hips thoda aur peeche bhejo, peeth seedhi rakho.",
    "ta-IN": "முதுகை நேராக வைத்து, இடுப்பை இன்னும் பின்னால் தள்ளுங்கள்.",
    "bn-IN": "পিঠ সোজা রেখে কোমর আরও একটু পেছনে নিন।",
    "mr-IN": "पाठ सरळ ठेवून कंबर थोडी अजून मागे घ्या.",
  },
  plank_sag: {
    "en-IN": "Align hips with shoulders and ankles — avoid sagging or piking.",
    "hi-IN": "हिप्स को कंधों और एड़ियों की सीध में रखें।",
    hinglish: "Hips seedhi line mein lao — neeche ya upar mat hone do.",
    "ta-IN": "இடுப்பை தோள்களும் கால்களும் ஒரே நேர்கோட்டில் வையுங்கள்.",
    "bn-IN": "কোমর কাঁধ আর গোড়ালির সাথে সোজা লাইনে রাখুন।",
    "mr-IN": "कंबर खांदे आणि टाचांशी एका सरळ रेषेत ठेवा.",
  },
};

export interface ResolvedCueSpeech {
  displayText: string;
  hasReviewedTranslation: boolean;
  shouldSpeak: boolean;
  ttsText: string | null;
  ttsLanguageCode: string | null;
}

const CUE_LANG_SET = new Set<string>(CUE_TRANSLATION_LANGUAGES);

export function resolveCueForLanguage(
  cue: { id: string; message: string; hinglish?: string; severity?: string },
  languageCode?: string | null
): ResolvedCueSpeech {
  const langOpt = getLanguageOption(languageCode);
  const reviewedMap = REVIEWED_CUE_TRANSLATIONS[cue.id];
  const reviewed =
    reviewedMap && CUE_LANG_SET.has(langOpt.code)
      ? reviewedMap[langOpt.code as CueTranslationLanguage]
      : undefined;

  if (reviewed) {
    const canSpeak =
      cue.severity !== "unknown" &&
      langOpt.bulbulSupported &&
      Boolean(langOpt.ttsCode);
    return {
      displayText: reviewed,
      hasReviewedTranslation: true,
      shouldSpeak: canSpeak,
      ttsText: canSpeak ? reviewed : null,
      ttsLanguageCode: canSpeak ? langOpt.ttsCode : null,
    };
  }

  // No translation for this language -> show English text and do NOT speak it as that language
  return {
    displayText: cue.message,
    hasReviewedTranslation: false,
    shouldSpeak: false,
    ttsText: null,
    ttsLanguageCode: null,
  };
}

export function resolveRepSpokenText(
  count: number,
  languageCode?: string | null
): { shouldSpeak: boolean; text: string | null; languageCode: string | null } {
  const langOpt = getLanguageOption(languageCode);
  if (!langOpt.bulbulSupported || !langOpt.ttsCode) {
    return { shouldSpeak: false, text: null, languageCode: null };
  }
  if (langOpt.code === "hi-IN") {
    return { shouldSpeak: true, text: `अच्छा रेप ${count}`, languageCode: langOpt.ttsCode };
  }
  if (langOpt.code === "hinglish") {
    return { shouldSpeak: true, text: `Badhiya rep ${count}`, languageCode: langOpt.ttsCode };
  }
  if (langOpt.code === "en-IN") {
    return { shouldSpeak: true, text: `Good rep ${count}`, languageCode: langOpt.ttsCode };
  }
  if (langOpt.code === "ta-IN") {
    return { shouldSpeak: true, text: `நல்ல ரெப் ${count}`, languageCode: langOpt.ttsCode };
  }
  if (langOpt.code === "bn-IN") {
    return { shouldSpeak: true, text: `ভালো রেপ ${count}`, languageCode: langOpt.ttsCode };
  }
  if (langOpt.code === "mr-IN") {
    return { shouldSpeak: true, text: `चांगला रेप ${count}`, languageCode: langOpt.ttsCode };
  }
  // No translation for this language -> do not speak English as that language
  return { shouldSpeak: false, text: null, languageCode: null };
}

