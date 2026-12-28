const { z } = require("zod");
const { evaluateSafetyWithPrism } = require("../safety/evaluate");

const safetyBodySchema = z.object({
  text: z.string().max(1000).optional().default(""),
});

async function evaluateSafety(req, res) {
  const parsed = safetyBodySchema.safeParse(req.body || {});
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid safety check input" });
  }

  const result = await evaluateSafetyWithPrism(parsed.data.text);
  return res.status(200).json(result);
}

module.exports = { evaluateSafety };
