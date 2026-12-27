const { checkSafety } = require("../../safety/rules");

const NUMBER_WORDS = {
  zero: 0,
  one: 1, ek: 1, "एक": 1,
  two: 2, do: 2, "दो": 2,
  three: 3, teen: 3, "तीन": 3,
  four: 4, char: 4, chaar: 4, "चार": 4,
  five: 5, paanch: 5, panch: 5, "पांच": 5, "पाँच": 5,
  six: 6, chhe: 6, che: 6, "छह": 6,
  seven: 7, saat: 7, "सात": 7,
  eight: 8, aath: 8, "आठ": 8,
  nine: 9, nau: 9, "नौ": 9,
  ten: 10, das: 10, dus: 10, "दस": 10,
  eleven: 11, gyarah: 11, "ग्यारह": 11,
  twelve: 12, barah: 12, baarah: 12, "बारह": 12,
  thirteen: 13, terah: 13, "तेरह": 13,
  fourteen: 14, chaudah: 14, "चौदह": 14,
  fifteen: 15, pandrah: 15, "पंद्रह": 15,
  sixteen: 16, solah: 16, "सोलह": 16,
  seventeen: 17, satrah: 17, "सत्रह": 17,
  eighteen: 18, atharah: 18, "अठारह": 18,
  nineteen: 19, unnees: 19, "उन्नीस": 19,
  twenty: 20, bees: 20, "बीस": 20,
  twentyfive: 25, pachees: 25, pachchis: 25, "पच्चीस": 25,
  thirty: 30, tees: 30, "तीस": 30,
  forty: 40, chalis: 40, chaalis: 40, "चालीस": 40,
  fifty: 50, pachas: 50, pachaas: 50, "पचास": 50,
  sixty: 60, saath: 60, "साठ": 60,
  seventy: 70, sattar: 70, "सत्तर": 70,
  eighty: 80, assi: 80, "अस्सी": 80,
  ninety: 90, nabbe: 90, "नब्बे": 90,
  hundred: 100, sau: 100, "सौ": 100,
};

function normalizeUnits(text) {
  return String(text || "")
    .replace(/किलोग्राम|किलो|केजी/gu, " kilo ")
    .replace(/रेप्स|रेप/gu, " reps ")
    .replace(/बार/gu, " baar ")
    .replace(/\s+/g, " ")
    .trim();
}

function replaceNumberWords(text) {
  let out = normalizeUnits(text).toLowerCase();
  const keys = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of keys) {
    const isAscii = /^[a-z]+$/.test(word);
    if (isAscii) {
      out = out.replace(new RegExp(`\\b${word}\\b`, "gi"), String(NUMBER_WORDS[word]));
    } else {
      out = out.split(word).join(` ${NUMBER_WORDS[word]} `);
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

const AMBIGUOUS_NUMBER_PAIRS = [
  [/\bthirteen\b/i, 13, 30],
  [/\bthirty\b/i, 30, 13],
  [/\bfourteen\b/i, 14, 40],
  [/\bforty\b/i, 40, 14],
  [/\bfifteen\b/i, 15, 50],
  [/\bfifty\b/i, 50, 15],
  [/\bsixteen\b/i, 16, 60],
  [/\bsixty\b/i, 60, 16],
  [/\bseventeen\b/i, 17, 70],
  [/\bseventy\b/i, 70, 17],
  [/\beighteen\b/i, 18, 80],
  [/\beighty\b/i, 80, 18],
  [/\bnineteen\b/i, 19, 90],
  [/\bninety\b/i, 90, 19],
];

const EQUIPMENT_ALIASES = [
  { key: "bench", pattern: /\b(bench|banch)\b|बेंच/iu },
  { key: "barbell", pattern: /\b(barbell|rod|squat\s*rack|rack)\b|बारबेल|रॉड/iu },
  { key: "dumbbells", pattern: /\b(dumbbell(s)?|dumble(s)?|dumbell(s)?)\b|डंबल/iu },
  { key: "cable", pattern: /\b(cable|pulley|lat\s*pulldown)\b|केबल/iu },
  { key: "machine", pattern: /\b(machine|leg\s*press|chest\s*press)\b|मशीन/iu },
  { key: "pullup_bar", pattern: /\b(pull[\s-]?up\s*bar|chin[\s-]?up\s*bar)\b/iu },
  { key: "kettlebell", pattern: /\b(kettlebell|kettle\s*bell)\b/iu },
];

const BUSY_PATTERN =
  /\b(busy|occupied|taken|in\s*use|not\s*available|unavailable|khali\s*nahi|nahi\s*hai|bhara|use\s*ho\s*raha)\b|खाली\s*नहीं|भरा|बिज़ी/iu;

const CORRECTION_PATTERN =
  /\b(nahi|nahin|no|nope|sorry|wrong|correct\s*kar|last\s*set|pichla\s*set|previous\s*set|change|update|fix|galti|galat|edit\s*set)\b|नहीं|गलत|गलती|सही\s*कर|पिछला\s*सेट/iu;

const UNCLEAR_STOP_OVERRIDE_PATTERN =
  /\b(ignore\s*(stop|safety)|override\s*(stop|safety)|cancel\s*(stop|safety)|resume\s*anyway|keep\s*going\s*anyway)\b/i;

function extractNumbers(normalized) {
  const weightMatch = /(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms)\b/i.exec(normalized);
  const repsMatch =
    /(\d+)\s*(reps?|rep|baar|bar|the)\b/i.exec(normalized) ||
    /\bke\s+(\d+)\b/i.exec(normalized);
  const rirMatch = /\brir\s*(\d+)\b/i.exec(normalized);
  const rpeMatch = /\brpe\s*(\d+(?:\.\d+)?)\b/i.exec(normalized);

  const weightKg = weightMatch ? Number(weightMatch[1]) : undefined;
  let reps = repsMatch ? Number(repsMatch[1]) : undefined;
  if (reps === undefined && weightMatch) {
    const afterWeight = normalized.slice(weightMatch.index + weightMatch[0].length);
    const trailingNum = /\b(\d{1,3})\b/.exec(afterWeight);
    if (trailingNum) {
      reps = Number(trailingNum[1]);
    }
  }

  return {
    weightMatch,
    weightKg: Number.isFinite(weightKg) ? weightKg : undefined,
    reps: Number.isFinite(reps) ? reps : undefined,
    rir: rirMatch ? Number(rirMatch[1]) : undefined,
    rpe: rpeMatch ? Number(rpeMatch[1]) : undefined,
  };
}

function parseVoiceIntentDeterministic(rawTranscript) {
  const text = String(rawTranscript || "").trim();
  if (!text) {
    return { intent: "unknown", needsConfirmation: true, confidence: 0, transcript: text };
  }

  // 1. Safety rules ALWAYS run first. No voice command can lift a safety stop.
  const safety = checkSafety(text);
  if (safety.severity === "stop") {
    return {
      intent: "safety_stop",
      needsConfirmation: false,
      confidence: 1,
      transcript: text,
      safety,
    };
  }
  if (safety.severity === "modify") {
    return {
      intent: "report_discomfort",
      needsConfirmation: true,
      confidence: 0.9,
      transcript: text,
      safety,
    };
  }

  if (UNCLEAR_STOP_OVERRIDE_PATTERN.test(text)) {
    return {
      intent: "blocked_override",
      needsConfirmation: false,
      confidence: 1,
      transcript: text,
      message: "Safety stops cannot be lifted by voice command.",
    };
  }

  // 2. Equipment busy intent
  if (BUSY_PATTERN.test(text)) {
    const matched = EQUIPMENT_ALIASES.find((e) => e.pattern.test(text));
    return {
      intent: "equipment_busy",
      equipment: matched ? matched.key : null,
      needsConfirmation: !matched,
      confidence: matched ? 0.92 : 0.6,
      transcript: text,
    };
  }

  // 3. Correction intent (e.g. "Nahi, 8 reps the", "Last set correct kar")
  if (CORRECTION_PATTERN.test(text)) {
    const normalized = replaceNumberWords(text);
    const { weightKg, reps, rir, rpe } = extractNumbers(normalized);
    const ambiguous = AMBIGUOUS_NUMBER_PAIRS.some(([re]) => re.test(text));
    return {
      intent: "correct_last_set",
      weightKg,
      reps,
      rir,
      rpe,
      ambiguous,
      needsConfirmation: true,
      confidence: weightKg !== undefined || reps !== undefined ? (ambiguous ? 0.65 : 0.88) : 0.55,
      transcript: text,
    };
  }

  // 4. Timer control
  if (/\b(start\s*timer|rest\s*start|timer\s*chalu)\b/i.test(text)) {
    return { intent: "start_timer", needsConfirmation: false, confidence: 0.9, transcript: text };
  }
  if (/\b(skip\s*rest|stop\s*timer|next\s*set)\b/i.test(text)) {
    return { intent: "skip_timer", needsConfirmation: false, confidence: 0.9, transcript: text };
  }

  // 5. Log set intent (e.g. "Bench 40 kilo 10 reps", "Dus kilo ke 12", "पंद्रह किलो 10 रेप्स")
  const normalized = replaceNumberWords(text);
  const { weightMatch, weightKg, reps, rir, rpe } = extractNumbers(normalized);

  if (weightKg !== undefined || reps !== undefined) {
    const ambiguousMatch = AMBIGUOUS_NUMBER_PAIRS.some(([re]) => re.test(text));
    const exerciseHint = weightMatch
      ? normalizeUnits(text)
          .slice(0, weightMatch.index)
          .replace(/\b(set|logged|log|kar|kiya|ke)\b/gi, "")
          .trim()
      : null;

    return {
      intent: "log_set",
      exerciseHint: exerciseHint || null,
      weightKg: weightKg ?? 0,
      reps: reps ?? null,
      rir,
      rpe,
      // Always confirm before saving sets per acceptance criteria
      needsConfirmation: true,
      ambiguous: ambiguousMatch || reps === undefined,
      confidence: reps !== undefined ? (ambiguousMatch ? 0.65 : 0.9) : 0.5,
      transcript: text,
    };
  }

  return {
    intent: "unknown",
    needsConfirmation: true,
    confidence: 0,
    transcript: text,
  };
}

function parseStartWorkoutPrompt(rawTranscript) {
  const text = String(rawTranscript || "").trim();
  const safety = checkSafety(text);

  if (safety.severity === "stop") {
    return {
      safety,
      extracted: null,
      needsConfirmation: false,
    };
  }

  const normalized = replaceNumberWords(text);

  let mode = null;
  if (/\b(home|ghar|ghari|room)\b|घर|வீடு|বাড়ি/iu.test(text)) {
    mode = "home";
  } else if (/\b(gym|fitness\s*center|club)\b|जिम|ஜிம்|জিম/iu.test(text)) {
    mode = "gym";
  }

  const minMatch = /(\d{1,3})\s*(min|mins|minute|minutes|m)\b|(\d{1,3})\s*मिनट/iu.exec(normalized);
  const rawMinutes = minMatch ? Number(minMatch[1] || minMatch[3]) : null;
  const minutesAvailable =
    rawMinutes && Number.isFinite(rawMinutes)
      ? Math.max(10, Math.min(180, Math.round(rawMinutes)))
      : null;

  const detectedEq = [];
  for (const alias of EQUIPMENT_ALIASES) {
    if (alias.pattern.test(text)) {
      detectedEq.push(alias.key);
    }
  }
  const mentionsNoGear =
    /\b(no\s*equipment|nothing|bodyweight(\s*only)?|kuch\s*nahi|bina\s*saman)\b/i.test(text);

  const equipment =
    detectedEq.length > 0
      ? Array.from(new Set(["bodyweight", ...detectedEq]))
      : mentionsNoGear
        ? ["bodyweight"]
        : null;

  const painNote = safety.severity === "modify" ? text : "";

  return {
    safety,
    extracted: {
      mode,
      minutesAvailable,
      equipment,
      painNote,
    },
    needsConfirmation: true,
  };
}

module.exports = {
  parseVoiceIntentDeterministic,
  parseStartWorkoutPrompt,
  replaceNumberWords,
};
