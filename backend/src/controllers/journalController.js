const { z } = require("zod");
const Workout = require("../models/Workout");
const User = require("../models/User");
const { getConfig } = require("../config/env");
const { checkSafety } = require("../safety/rules");
const { dictateAudioClip } = require("../services/sarvam/client");

const saveJournalSchema = z.object({
  text: z.string().trim().min(1, "Journal text cannot be empty").max(2000),
  rawTranscript: z.string().max(2000).optional(),
  source: z.enum(["dictate", "manual"]).optional().default("manual"),
});

async function dictateJournal(req, res, next) {
  try {
    const cfg = getConfig().sarvam;
    if (!cfg.dictateEnabled) {
      return res.status(503).json({
        disabled: true,
        error: "Voice journal dictation is not enabled on this server. You can type your note instead.",
      });
    }

    const workout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({ error: "Audio clip is required" });
    }

    const user = await User.findById(req.user.id).lean();
    const rawLang = String(req.body?.languageCode || user?.profile?.language || "en-IN").trim();

    let result;
    try {
      result = await dictateAudioClip({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimeType: req.file.mimetype,
        languageCode: rawLang === "hinglish" ? "hi-IN" : rawLang,
        model: cfg.dictateModel || undefined,
      });
    } catch {
      return res.status(200).json({
        degraded: true,
        rawTranscript: "",
        cleanedText: "",
        safety: checkSafety(""),
        message: "Dictation unavailable right now. You can type your workout journal below.",
      });
    }

    const rawTranscript = String(result?.transcript || "").trim();
    const cleanedText = String(result?.text || rawTranscript).trim();

    // Always run deterministic safety rules on BOTH raw transcript and cleaned text.
    const rawSafety = checkSafety(rawTranscript);
    const cleanedSafety = checkSafety(cleanedText);
    const safety =
      rawSafety.severity === "stop"
        ? rawSafety
        : cleanedSafety.severity === "stop"
          ? cleanedSafety
          : rawSafety.severity === "modify"
            ? rawSafety
            : cleanedSafety;

    if (safety.severity === "stop") {
      workout.status = "stopped";
      workout.stoppedReason = safety.reason;
      workout.completedAt = new Date();
      workout.restEndsAt = null;
      await workout.save();
    }

    return res.status(200).json({
      rawTranscript,
      cleanedText,
      model: result?.model || null,
      degraded: Boolean(result?.degraded),
      safety,
    });
  } catch (err) {
    return next(err);
  }
}

async function saveJournal(req, res, next) {
  try {
    const parsed = saveJournalSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid journal text" });
    }

    const workout = await Workout.findOne({ _id: req.params.id, userId: req.user.id });
    if (!workout) {
      return res.status(404).json({ error: "Workout not found" });
    }

    // Run safety rules on both rawTranscript (if supplied) and user-edited final text
    const rawSafety = parsed.data.rawTranscript ? checkSafety(parsed.data.rawTranscript) : null;
    const textSafety = checkSafety(parsed.data.text);
    const safety =
      rawSafety?.severity === "stop"
        ? rawSafety
        : textSafety.severity === "stop"
          ? textSafety
          : rawSafety?.severity === "modify"
            ? rawSafety
            : textSafety;

    workout.journal = {
      text: parsed.data.text,
      rawTranscript: parsed.data.rawTranscript || null,
      source: parsed.data.source,
      updatedAt: new Date(),
    };

    if (safety.severity === "stop") {
      workout.status = "stopped";
      workout.stoppedReason = safety.reason;
      workout.completedAt = new Date();
      workout.restEndsAt = null;
    }

    await workout.save();
    return res.status(200).json({ journal: workout.journal, safety, workout });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  dictateJournal,
  saveJournal,
};
