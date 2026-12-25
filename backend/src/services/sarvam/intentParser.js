const { checkSafety } = require("../../safety/rules");

const NUMBER_WORDS = {
  zero: 0,
  one: 1, ek: 1,
  two: 2, do: 2,
  three: 3, teen: 3,
  four: 4, char: 4, chaar: 4,
  five: 5, paanch: 5, panch: 5,
  six: 6, chhe: 6, che: 6,
  seven: 7, saat: 7,
  eight: 8, aath: 8,
  nine: 9, nau: 9,
  ten: 10, das: 10, dus: 10,
  eleven: 11, gyarah: 11,
  twelve: 12, barah: 12, baarah: 12,
  thirteen: 13, terah: 13,
  fourteen: 14, chaudah: 14,
  fifteen: 15, pandrah: 15,
  sixteen: 16, solah: 16,
  seventeen: 17, satrah: 17,
  eighteen: 18, atharah: 18,
  nineteen: 19, unnees: 19,
  twenty: 20, bees: 20,
  twentyfive: 25, pachees: 25, pachchis: 25,
  thirty: 30, tees: 30,
  forty: 40, chalis: 40, chaalis: 40,
  fifty: 50, pachas: 50, pachaas: 50,
  sixty: 60, saath: 60,
  seventy: 70, sattar: 70,
  eighty: 80, assi: 80,
  ninety: 90, nabbe: 90,
  hundred: 100, sau: 100,
};

function replaceNumberWords(text) {
  let out = text.toLowerCase();
  // Sort longest first to match multi-char tokens cleanly
  const keys = Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length);
  for (const word of keys) {
    const re = new RegExp(`\\b${word}\\b`, "gi");
    out = out.replace(re, String(NUMBER_WORDS[word]));
  }
  return out;
}

const AMBIGUOUS_NUMBER_PAIRS = [
  [/\bfifteen\b/i, 15, 50],
  [/\bfifty\b/i, 50, 15],
  [/\bthirteen\b/i, 13, 30],
  [/\bthirty\b/i, 30, 13],
  [/\bfourteen\b/i, 14, 40],
  [/\bforty\b/i, 40, 14],
];

const EQUIPMENT_ALIASES = [
  { key: "bench", pattern: /\b(bench|banch)\b/i },
  { key: "barbell", pattern: /\b(barbell|rod|squat\s*rack|rack)\b/i },
  { key: "dumbbells", pattern: /\b(dumbbell(s)?|dumble(s)?|dumbell(s)?)\b/i },
  { key: "cable", pattern: /\b(cable|pulley|lat\s*pulldown)\b/i },
  { key: "machine", pattern: /\b(machine|leg\s*press|chest\s*press)\b/i },
  { key: "pullup_bar", pattern: /\b(pull[\s-]?up\s*bar|chin[\s-]?up\s*bar)\b/i },
  { key: "kettlebell", pattern: /\b(kettlebell|kettle\s*bell)\b/i },
];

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

  // 2. Equipment busy intent
  if (/\b(busy|occupied|taken|in\s*use|not\s*available|unavailable|khali\s*nahi|nahi\s*hai|bhara|use\s*ho\s*raha)\b/i.test(text)) {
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
  if (/\b(nahi|no|sorry|wrong|correct\s*kar|change|update|fix|galti)\b/i.test(text)) {
    const normalized = replaceNumberWords(text);
    const weightMatch = /(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms)\b/i.exec(normalized);
    const repsMatch = /(\d+)\s*(reps?|rep|baar|bar|the)\b/i.exec(normalized);
    return {
      intent: "correct_last_set",
      weightKg: weightMatch ? Number(weightMatch[1]) : undefined,
      reps: repsMatch ? Number(repsMatch[1]) : undefined,
      needsConfirmation: true,
      confidence: weightMatch || repsMatch ? 0.85 : 0.5,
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

  // 5. Log set intent (e.g. "Bench 40 kilo 10 reps", "Dus kilo ke 12")
  const normalized = replaceNumberWords(text);
  const weightMatch = /(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|kilogram|kilograms)\b/i.exec(normalized);
  const repsMatch =
    /(\d+)\s*(reps?|rep|baar|bar)\b/i.exec(normalized) ||
    /\bke\s+(\d+)\b/i.exec(normalized);
  const rirMatch = /\brir\s*(\d+)\b/i.exec(normalized);
  const rpeMatch = /\brpe\s*(\d+(?:\.\d+)?)\b/i.exec(normalized);

  if (weightMatch || repsMatch) {
    const weightKg = weightMatch ? Number(weightMatch[1]) : 0;
    let reps = repsMatch ? Number(repsMatch[1]) : null;
    if (reps === null) {
      // Check if there's a standalone trailing number after weight
      const afterWeight = normalized.slice(weightMatch.index + weightMatch[0].length);
      const trailingNum = /\b(\d{1,3})\b/.exec(afterWeight);
      if (trailingNum) {
        reps = Number(trailingNum[1]);
      }
    }

    const ambiguousMatch = AMBIGUOUS_NUMBER_PAIRS.some(([re]) => re.test(text));
    // Extract possible exercise phrase before weight
    const exerciseHint = weightMatch
      ? text.slice(0, weightMatch.index).replace(/\b(set|logged|log|kar|kiya|ke)\b/gi, "").trim()
      : null;

    return {
      intent: "log_set",
      exerciseHint: exerciseHint || null,
      weightKg: Number.isFinite(weightKg) ? weightKg : null,
      reps: Number.isFinite(reps) ? reps : null,
      rir: rirMatch ? Number(rirMatch[1]) : undefined,
      rpe: rpeMatch ? Number(rpeMatch[1]) : undefined,
      // Always confirm before saving sets per acceptance criteria
      needsConfirmation: true,
      ambiguous: ambiguousMatch,
      confidence: reps !== null ? (ambiguousMatch ? 0.65 : 0.9) : 0.5,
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

module.exports = {
  parseVoiceIntentDeterministic,
  replaceNumberWords,
};
