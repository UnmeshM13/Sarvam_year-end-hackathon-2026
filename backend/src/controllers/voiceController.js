const { z } = require("zod");
const {
  parseVoiceIntentDeterministic,
  parseStartWorkoutPrompt,
} = require("../services/sarvam/intentParser");
const { checkSafety } = require("../safety/rules");
const {
  transcribeAudio,
  chatCompletion,
  synthesizeSpeech,
} = require("../services/sarvam/client");
const { loadExerciseCatalog } = require("./planController");
const {
  ALL_PROFILE_LANGUAGE_CODES,
  isVoiceSafetyVerified,
  resolveSttLanguageCode,
  resolveTtsLanguageCode,
} = require("../utils/language");

const intentBodySchema = z.object({
  transcript: z.string().min(1).max(600),
  language: z.string().trim().min(2).max(20).optional(),
});

const explainBodySchema = z.object({
  exerciseId: z.string().trim().min(1).max(80),
  language: z.enum(ALL_PROFILE_LANGUAGE_CODES).optional().default("hinglish"),
});

const ttsBodySchema = z.object({
  text: z.string().trim().min(1).max(500),
  languageCode: z.string().trim().min(2).max(16).optional().default("en-IN"),
  clip: z.boolean().optional().default(false),
});

const aiIntentSchema = z.object({
  intent: z.enum(["log_set", "correct_last_set", "equipment_busy", "start_timer", "skip_timer", "unknown"]),
  exerciseHint: z.string().nullable().optional(),
  equipment: z.string().nullable().optional(),
  weightKg: z.number().min(0).max(500).nullable().optional(),
  reps: z.number().int().min(1).max(200).nullable().optional(),
});

async function handleStt(req, res) {
  if (!req.file || !req.file.buffer) {
    return res.status(400).json({ error: "Audio file is required" });
  }

  try {
    const rawLang = typeof req.body?.languageCode === "string"
      ? req.body.languageCode
      : "unknown";
    const languageCode = rawLang === "unknown" ? "unknown" : resolveSttLanguageCode(rawLang);
    const result = await transcribeAudio({
      buffer: req.file.buffer,
      filename: req.file.originalname || "recording.webm",
      mimeType: req.file.mimetype || "audio/webm",
      languageCode,
    });
    const transcript = result?.transcript || "";
    return res.status(200).json({
      transcript,
      languageCode: result?.language_code || languageCode,
    });
  } catch {
    return res.status(503).json({
      error: "Voice transcription is unavailable right now. Please type your set instead.",
    });
  }
}

async function handleIntent(req, res) {
  const parsed = intentBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Transcript is required" });
  }

  // Order: safety rules first, then language safety gate, then deterministic patterns, then model fallback.
  const deterministic = parseVoiceIntentDeterministic(parsed.data.transcript);
  if (deterministic.intent === "safety_stop" || deterministic.intent === "report_discomfort") {
    return res.status(200).json({ ...deterministic, source: "rules" });
  }

  if (parsed.data.language && !isVoiceSafetyVerified(parsed.data.language)) {
    return res.status(200).json({
      intent: "voice_safety_unavailable",
      voiceSafetyVerified: false,
      needsConfirmation: false,
      transcript: parsed.data.transcript,
      message:
        "Voice commands are unavailable for this language until its pain and stop phrases are tested. Use the Stop button or type your set.",
      source: "rules",
    });
  }

  if (deterministic.intent !== "unknown") {
    return res.status(200).json({ ...deterministic, source: "rules" });
  }

  try {
    const aiResp = await chatCompletion({
      useIntentModel: true,
      temperature: 0,
      maxTokens: 160,
      messages: [
        {
          role: "system",
          content:
            'Extract gym voice intent. Reply ONLY JSON: {"intent":"log_set"|"correct_last_set"|"equipment_busy"|"start_timer"|"skip_timer"|"unknown","exerciseHint":string|null,"equipment":string|null,"weightKg":number|null,"reps":number|null}. Never invent values.',
        },
        { role: "user", content: parsed.data.transcript },
      ],
    });
    const raw = aiResp?.choices?.[0]?.message?.content || "";
    const match = /\{[\s\S]*\}/.exec(raw);
    if (match) {
      const checked = aiIntentSchema.safeParse(JSON.parse(match[0]));
      if (checked.success) {
        return res.status(200).json({
          ...checked.data,
          needsConfirmation: true,
          confidence: 0.7,
          transcript: parsed.data.transcript,
          source: "model",
        });
      }
    }
  } catch {
    // Fall back to deterministic unknown result
  }

  return res.status(200).json({ ...deterministic, source: "rules" });
}

async function handleExplain(req, res, next) {
  try {
    const parsed = explainBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid explain request" });
    }

    const exercises = await loadExerciseCatalog();
    const exercise = exercises.find((e) => e.slug === parsed.data.exerciseId);
    if (!exercise) {
      return res.status(404).json({ error: "Exercise not found" });
    }

    const fallback = {
      exerciseId: exercise.slug,
      name: exercise.name,
      summary: `${exercise.name}: ${(exercise.cues || []).join(". ")}.`,
      cues: exercise.cues || [],
      source: "template",
    };

    try {
      const aiResp = await chatCompletion({
        maxTokens: 600,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "Give a short, beginner-friendly explanation of the exercise in 2-3 brief sentences using the requested language. No medical advice, no calorie numbers.",
          },
          {
            role: "user",
            content: `Exercise: ${exercise.name}. Muscles: ${(exercise.muscles || []).join(", ")}. Cues: ${(exercise.cues || []).join("; ")}. Language: ${parsed.data.language}.`,
          },
        ],
      });
      const text = aiResp?.choices?.[0]?.message?.content?.trim();
      if (text) {
        return res.status(200).json({ ...fallback, summary: text, source: "sarvam" });
      }
    } catch {
      // Return fallback cues
    }

    return res.status(200).json(fallback);
  } catch (err) {
    return next(err);
  }
}

async function handleTts(req, res) {
  const parsed = ttsBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid TTS request" });
  }

  const ttsLang = resolveTtsLanguageCode(parsed.data.languageCode);
  if (!ttsLang) {
    return res.status(200).json({
      audios: [],
      textOnly: true,
      reason: "Speech output is not supported for this language; show on-screen text.",
      requestId: null,
    });
  }

  try {
    const result = await synthesizeSpeech({
      text: parsed.data.text,
      languageCode: ttsLang,
      useClipModel: parsed.data.clip,
    });
    return res.status(200).json({
      audios: result?.audios || [],
      textOnly: false,
      languageCode: ttsLang,
      requestId: result?.request_id || null,
    });
  } catch {
    return res.status(503).json({ error: "Voice playback unavailable right now." });
  }
}

// Disabled to save tokens - comment out if needed in future
/*
async function handleTts(req, res) {
  const parsed = ttsBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid TTS request" });
  }

  const ttsLang = resolveTtsLanguageCode(parsed.data.languageCode);
  if (!ttsLang) {
    return res.status(200).json({
      audios: [],
      textOnly: true,
      reason: "Speech output is not supported for this language; show on-screen text.",
      requestId: null,
    });
  }

  try {
    const result = await synthesizeSpeech({
      text: parsed.data.text,
      languageCode: ttsLang,
      useClipModel: parsed.data.clip,
    });
    return res.status(200).json({
      audios: result?.audios || [],
      textOnly: false,
      languageCode: ttsLang,
      requestId: result?.request_id || null,
    });
  } catch {
    return res.status(503).json({ error: "Voice playback unavailable right now." });
  }
}
*/

const aiStartSchema = z.object({
  mode: z.enum(["gym", "home"]).nullable().optional(),
  minutesAvailable: z.number().int().min(10).max(180).nullable().optional(),
  equipment: z.array(z.string().trim().toLowerCase()).max(10).nullable().optional(),
  painNote: z.string().max(300).nullable().optional(),
});

async function handleVoiceStart(req, res) {
  const parsed = intentBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Transcript is required" });
  }

  // 1. Offline safety rules run FIRST. AI cannot override safety rules.
  const deterministic = parseStartWorkoutPrompt(parsed.data.transcript);
  if (deterministic.safety.severity === "stop") {
    return res.status(200).json({
      ...deterministic,
      source: "rules",
    });
  }

  let extracted = { ...deterministic.extracted };
  let source = "rules";

  // 2. If any key field is missing, use Sarvam intent model to extract structured fields
  if (!extracted.mode || !extracted.minutesAvailable || !extracted.equipment) {
    try {
      const aiResp = await chatCompletion({
        useIntentModel: true,
        temperature: 0,
        maxTokens: 200,
        messages: [
          {
            role: "system",
            content:
              'Extract workout start details. Reply ONLY JSON: {"mode":"gym"|"home"|null,"minutesAvailable":number|null,"equipment":["bodyweight"|"dumbbells"|"barbell"|"bench"|"cable"|"machine"|"pullup_bar"|"kettlebell"]|null,"painNote":string|null}. Never invent values not in user text.',
          },
          { role: "user", content: parsed.data.transcript },
        ],
      });
      const raw = aiResp?.choices?.[0]?.message?.content || "";
      const match = /\{[\s\S]*\}/.exec(raw);
      if (match) {
        const checked = aiStartSchema.safeParse(JSON.parse(match[0]));
        if (checked.success) {
          extracted = {
            mode: extracted.mode || checked.data.mode || null,
            minutesAvailable: extracted.minutesAvailable || checked.data.minutesAvailable || null,
            equipment: extracted.equipment || checked.data.equipment || null,
            painNote: extracted.painNote || checked.data.painNote || "",
          };
          source = "model";
        }
      }
    } catch {
      // Keep deterministic extraction
    }
  }

  // Re-run safety check on any AI-extracted painNote
  if (extracted.painNote) {
    const recheck = checkSafety(extracted.painNote);
    if (recheck.severity === "stop") {
      return res.status(200).json({
        safety: recheck,
        extracted: null,
        needsConfirmation: false,
        source: "rules",
      });
    }
  }

  return res.status(200).json({
    safety: deterministic.safety,
    extracted,
    needsConfirmation: true,
    transcript: parsed.data.transcript,
    source,
  });
}

module.exports = {
  handleStt,
  handleIntent,
  handleVoiceStart,
  handleExplain,
  handleTts,
};
