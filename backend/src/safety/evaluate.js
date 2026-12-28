const { checkSafety, STOP_MESSAGE } = require("./rules");
const { decisionCheck } = require("../services/sarvam/client");

/**
 * Shared safety evaluator:
 * 1. Runs deterministic local checkSafety() rules first.
 * 2. Returns immediately on local "stop" or empty text.
 * 3. Otherwise calls Sarvam Prism Decisions API (decisionCheck).
 * 4. Escalates ONLY to "stop"; never weakens or overrides local results.
 * 5. Logs "Prism decision: <choice>" on success (never the user's note).
 * 6. On any error, logs status + body and falls back to the local result.
 */
async function evaluateSafetyWithPrism(text) {
  const input = String(text || "");
  const localResult = checkSafety(input);

  if (localResult.severity === "stop" || !input.trim()) {
    return { ...localResult, source: "rules" };
  }

  try {
    const aiResp = await decisionCheck({ text: input });
    const choice = aiResp?.answers?.severity?.choice;
    console.log(`Prism decision: ${choice}`);
    if (choice === "stop") {
      return {
        severity: "stop",
        reason: "Potential safety risk detected",
        matchedRule: "sarvam_decision",
        affectedAreas: [],
        hideCalories: localResult.hideCalories,
        seekMedicalHelp: true,
        message: STOP_MESSAGE,
        source: "model",
      };
    }
  } catch (err) {
    // Log status and response body only — never the API key or user's note
    console.warn("Sarvam Prism decision check failed:", {
      status: err?.status ?? null,
      body: err?.body ?? null,
    });
  }

  return { ...localResult, source: "rules" };
}

module.exports = { evaluateSafetyWithPrism };
