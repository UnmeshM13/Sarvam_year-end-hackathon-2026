const crypto = require("crypto");
const { z } = require("zod");
const User = require("../models/User");
const { getConfig } = require("../config/env");
const {
  submitDocAiExtract,
  getDocAiJobStatus,
  getDocAiJobResults,
} = require("../services/sarvam/client");

const PHYSIO_EXTRACT_SCHEMA = {
  type: "object",
  properties: {
    movementsToAvoid: {
      type: "array",
      description: "Specific exercises, movements, or activities the physiotherapist or doctor advises avoiding.",
      items: {
        type: "object",
        properties: {
          area: {
            type: "string",
            description: "Body area involved (e.g. knee, shoulder, back, wrist, ankle, hip, elbow, neck).",
          },
          movementToAvoid: {
            type: "string",
            description: "Short description of movement or exercise to avoid.",
          },
        },
      },
    },
  },
};

const VALID_AREAS = new Set([
  "shoulder",
  "knee",
  "back",
  "wrist",
  "elbow",
  "ankle",
  "hip",
  "neck",
]);

function normalizeArea(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  for (const area of VALID_AREAS) {
    if (clean.includes(area)) return area;
  }
  return null;
}

const confirmRestrictionsSchema = z.object({
  restrictions: z
    .array(
      z.object({
        area: z.string().trim().max(40).nullable().optional(),
        movementToAvoid: z.string().trim().min(2).max(160),
      })
    )
    .max(30),
});

async function pollUntilDone(jobId, { statusFn = getDocAiJobStatus, maxAttempts = 12, intervalMs = 1500 } = {}) {
  for (let i = 0; i < maxAttempts; i += 1) {
    const statusRes = await statusFn(jobId);
    const st = String(statusRes?.status || statusRes?.data?.status || "").toLowerCase();
    if (st === "completed" || st === "partially_completed") return st;
    if (st === "failed" || st === "rejected") return st;
    if (intervalMs > 0) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  return "timeout";
}

async function extractPhysioNote(req, res, next) {
  try {
    const cfg = getConfig().sarvam;
    if (!cfg.docAiEnabled) {
      return res.status(503).json({
        disabled: true,
        error: "Physio note upload (Document AI) is not enabled on this server.",
      });
    }

    const consent = String(req.body?.consent || "").toLowerCase();
    if (consent !== "true") {
      return res.status(400).json({
        error: "Explicit consent is required before uploading a physio note. Files are processed in memory and never stored.",
      });
    }

    if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
      return res.status(400).json({ error: "Please upload a PDF or image of your physio note." });
    }

    const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
    const mime = String(req.file.mimetype || "").split(";")[0].trim().toLowerCase();
    if (!allowedTypes.has(mime)) {
      return res.status(400).json({ error: "Only PDF, JPEG, PNG, or WebP files are allowed." });
    }

    try {
      const submitRes = await submitDocAiExtract({
        buffer: req.file.buffer,
        filename: req.file.originalname,
        mimeType: mime,
        schema: PHYSIO_EXTRACT_SCHEMA,
        language: "en-IN",
        idempotencyKey: crypto.randomUUID(),
      });
      const jobId = submitRes?.job_id || submitRes?.data?.job_id;
      if (!jobId) {
        return res.status(200).json({ candidates: [], note: "Could not start extraction job. Add restrictions manually below." });
      }

      const finalStatus = await pollUntilDone(jobId);
      if (finalStatus !== "completed" && finalStatus !== "partially_completed") {
        return res.status(200).json({
          candidates: [],
          note: "Document extraction did not finish. You can add restrictions manually below.",
        });
      }

      const resultsRes = await getDocAiJobResults(jobId);
      const rawItems = resultsRes?.result?.movementsToAvoid || [];
      const candidates = (Array.isArray(rawItems) ? rawItems : [])
        .map((item) => ({
          area: normalizeArea(item?.area || item?.movementToAvoid),
          movementToAvoid: String(item?.movementToAvoid || "").trim().slice(0, 160),
        }))
        .filter((x) => x.movementToAvoid.length >= 2);

      return res.status(200).json({
        candidates,
        stored: false,
        note: "Review and confirm any movements below before they affect your workout planner. Your uploaded file was not stored.",
      });
    } catch {
      return res.status(200).json({
        candidates: [],
        stored: false,
        note: "Document AI is unavailable right now. You can add restrictions manually below.",
      });
    }
  } catch (err) {
    return next(err);
  }
}

async function getPhysioRestrictions(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(404).json({ error: "Account not found" });
    return res.status(200).json({
      restrictions: user.profile?.physioRestrictions || [],
      docAiEnabled: Boolean(getConfig().sarvam.docAiEnabled),
    });
  } catch (err) {
    return next(err);
  }
}

async function confirmPhysioRestrictions(req, res, next) {
  try {
    const parsed = confirmRestrictionsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid restrictions list" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });

    const existing = Array.isArray(user.profile?.physioRestrictions)
      ? user.profile.physioRestrictions
      : [];

    // Confirmed items can only ADD restrictions (deduplicated by movement text)
    const seen = new Set(existing.map((r) => String(r.movementToAvoid).trim().toLowerCase()));
    const merged = [...existing];
    for (const item of parsed.data.restrictions) {
      const key = item.movementToAvoid.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({
        id: crypto.randomUUID(),
        area: normalizeArea(item.area || item.movementToAvoid),
        movementToAvoid: item.movementToAvoid,
        confirmedAt: new Date(),
      });
    }

    user.profile.physioRestrictions = merged;
    await user.save();

    return res.status(200).json({ ok: true, restrictions: user.profile.physioRestrictions });
  } catch (err) {
    return next(err);
  }
}

async function deletePhysioRestriction(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "Account not found" });
    const targetId = String(req.params.id || "");
    user.profile.physioRestrictions = (user.profile?.physioRestrictions || []).filter(
      (r) => r.id !== targetId
    );
    await user.save();
    return res.status(200).json({ ok: true, restrictions: user.profile.physioRestrictions });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  PHYSIO_EXTRACT_SCHEMA,
  normalizeArea,
  pollUntilDone,
  extractPhysioNote,
  getPhysioRestrictions,
  confirmPhysioRestrictions,
  deletePhysioRestriction,
};
