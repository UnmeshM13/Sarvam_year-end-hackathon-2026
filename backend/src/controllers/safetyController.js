const { z } = require("zod");
const { checkSafety, STOP_MESSAGE } = require("../safety/rules");
const { decisionCheck } = require("../services/sarvam/client");

const safetyBodySchema = z.object({
  text: z.string().max(1000).optional().default(""),
});

async function evaluateSafety(req, res) {
  const parsed = safetyBodySchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid safety check input" });
  }

  const localResult = checkSafety(parsed.data.text);

  // Hard stops return immediately without waiting for AI.
  if (localResult.severity === "stop" || !parsed.data.text.trim()) {
    return res.status(200).json({ ...localResult, source: "rules" });
  }

  // Optional Sarvam Prism Decisions API refinement; fails safe to local rules.
  try {
    const aiResp = await decisionCheck({ text: parsed.data.text });
    const choice = aiResp?.answers?.severity?.choice;
    if (choice === "stop") {
      return res.status(200).json({
        severity: "stop",
        reason: "Potential safety risk detected",
        matchedRule: "sarvam_decision",
        affectedAreas: [],
        hideCalories: localResult.hideCalories,
        seekMedicalHelp: true,
        message: STOP_MESSAGE,
        source: "model",
      });
    }
  } catch (err) {
    // Log status and response body only — never the API key or user's note
    console.warn("Sarvam Prism decision check failed:", {
      status: err?.status ?? null,
      body: err?.body ?? null,
    });
  }

  return res.status(200).json({ ...localResult, source: "rules" });
}

module.exports = { evaluateSafety };
