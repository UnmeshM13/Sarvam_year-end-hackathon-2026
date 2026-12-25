const { z } = require("zod");
const { analyzeEquipmentImage } = require("../services/sarvam/client");

const SUPPORTED_EQUIPMENT = new Set([
  "dumbbells",
  "barbell",
  "bench",
  "cable",
  "machine",
  "pullup_bar",
  "kettlebell",
  "bodyweight",
]);

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

const scanResponseSchema = z.object({
  items: z
    .array(
      z.object({
        equipment: z.string().trim().toLowerCase().min(1).max(60),
        label: z.string().trim().min(1).max(80).optional(),
        confidence: z.number().min(0).max(1),
        supported: z.boolean().optional(),
      })
    )
    .max(12),
  note: z.string().max(240).optional().default(""),
});

async function handleScan(req, res) {
  if (!req.file || !req.file.buffer) {
    return res.status(400).json({ error: "Image file is required" });
  }

  const mime = String(req.file.mimetype || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return res.status(400).json({ error: "Please upload a JPEG, PNG, or WebP photo." });
  }

  try {
    // Photo stays only in memory for this request and is never saved to disk or DB.
    const aiResp = await analyzeEquipmentImage({
      buffer: req.file.buffer,
      mimeType: mime,
    });
    const raw = aiResp?.choices?.[0]?.message?.content || "";
    const jsonMatch = /\{[\s\S]*\}/.exec(raw);

    if (!jsonMatch) {
      return res.status(200).json({
        items: [],
        needsManualSelection: true,
        note: "Could not read equipment clearly. Please pick your equipment manually.",
      });
    }

    const parsed = scanResponseSchema.safeParse(JSON.parse(jsonMatch[0]));
    if (!parsed.success) {
      return res.status(200).json({
        items: [],
        needsManualSelection: true,
        note: "Photo result was unclear. Please choose equipment manually.",
      });
    }

    const normalized = parsed.data.items.map((item) => {
      const supported = SUPPORTED_EQUIPMENT.has(item.equipment);
      return {
        equipment: item.equipment,
        label: item.label || item.equipment,
        confidence: Math.round(item.confidence * 100) / 100,
        supported,
        lowConfidence: item.confidence < 0.6,
      };
    });

    const needsManualSelection =
      normalized.length === 0 ||
      normalized.every((i) => !i.supported || i.lowConfidence);

    return res.status(200).json({
      items: normalized,
      needsManualSelection,
      note: parsed.data.note || (needsManualSelection ? "Low confidence — please confirm or select manually." : ""),
    });
  } catch {
    return res.status(503).json({
      error: "Equipment scan is unavailable right now. Please select equipment manually.",
      needsManualSelection: true,
    });
  }
}

module.exports = {
  handleScan,
  SUPPORTED_EQUIPMENT,
};
