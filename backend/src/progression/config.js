// Configurable progression defaults (to be reviewed by a qualified trainer — see bugs.md R3).
const PROGRESSION_CONFIG = Object.freeze({
  weightStepKg: 2.5,
  sessionsToIncrease: 2,
  minRirToIncrease: 2,
  sessionsToDeload: 2,
  deloadFactor: 0.9,
  comebackDaysThreshold: 7,
  defaultRepRange: Object.freeze({ min: 8, max: 12 }),
  defaultDurationRange: Object.freeze({ min: 20, max: 45 }),
  durationStepSeconds: 5,
});

function roundToStep(weightKg, stepKg = PROGRESSION_CONFIG.weightStepKg) {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return 0;
  const safeStep = stepKg > 0 ? stepKg : 2.5;
  return Math.max(0, Math.round(weightKg / safeStep) * safeStep);
}

module.exports = {
  PROGRESSION_CONFIG,
  roundToStep,
};
