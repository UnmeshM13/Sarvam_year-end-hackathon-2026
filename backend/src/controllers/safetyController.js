const { z } = require("zod");
const { checkSafety, STOP_MESSAGE } = require("../safety/rules");
const { decisionCheck } = require("../services/sarvam/client");

const safetyBodySchema = z.object({
  text: z.string().max(1000).optional().default(""),
});

const modelDecisionSchema = z.object({
  severity: z.enum(["none", "modify", "stop"]),
  reason: z.string().max(240).optional().default(""),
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

  // Optional Sarvam decision model refinement; fails safe to local rules.
  try {
    const aiResp = await decisionCheck({ text: parsed.data.text });
    const rawContent = aiResp?.choices?.[0]?.message?.content || "";
    const jsonMatch = /\{[\s\S]*\}/.exec(rawContent);
    if (jsonMatch) {
      const candidate = modelDecisionSchema.safeParse(JSON.parse(jsonMatch[0]));
      if (candidate.success && candidate.data.severity === "stop") {
        return res.status(200).json({
          severity: "stop",
          reason: candidate.data.reason || "Potential safety risk detected",
          matchedRule: "sarvam_decision",
          affectedAreas: [],
          hideCalories: localResult.hideCalories,
          seekMedicalHelp: true,
          message: STOP_MESSAGE,
          source: "model",
        });
      }
    }
  } catch {
    // AI unavailable — return local rules result cleanly
  }

  return res.status(200).json({ ...localResult, source: "rules" });
}

module.exports = { evaluateSafety };
