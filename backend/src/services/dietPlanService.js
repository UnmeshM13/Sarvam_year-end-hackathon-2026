const {
  INDIAN_PROTEIN_FOODS,
  NUTRITION_SOURCES,
  PRICE_ESTIMATE_DATE,
} = require("../data/indianProteinFoods");
const { chatCompletion } = require("./sarvam/client");
const { translatePreservingNumbers } = require("./translationService");

const MEDICAL_OR_EATING_CONCERN_PATTERN =
  /\b(diabetes|diabetic|kidney|renal|liver|thyroid|pcos|pregnant|pregnancy|eating disorder|anorexia|bulimia|binge|purging|starv|underweight)\b/i;

function round1(val) {
  return Math.round(Number(val || 0) * 10) / 10;
}

function getLanguageDisplayName(code) {
  const map = {
    en: "English",
    "en-IN": "English",
    hi: "Hindi",
    "hi-IN": "Hindi",
    hinglish: "Hinglish",
    ta: "Tamil",
    "ta-IN": "Tamil",
    bn: "Bengali",
    "bn-IN": "Bengali",
    mr: "Marathi",
    "mr-IN": "Marathi",
  };
  return map[code] || "English";
}

function resolveLocalPricesObj(raw) {
  if (!raw) return {};
  if (raw instanceof Map) {
    return Object.fromEntries(raw.entries());
  }
  if (typeof raw === "object") return { ...raw };
  return {};
}

const GOAL_PROTEIN_FACTORS = {
  fat_loss: 2.0,
  recomposition: 1.8,
  muscle: 1.6,
  strength: 1.2,
  fitness: 1.2,
  general: 1.2,
};

const GOAL_LABELS = {
  fat_loss: "Lose fat",
  recomposition: "Recomposition",
  muscle: "Gain muscle",
  strength: "Strength",
  fitness: "Stamina",
  general: "General",
};

function getProteinFactorForGoal(goal) {
  return GOAL_PROTEIN_FACTORS[goal] ?? 1.2;
}

function computeTargetProteinG(bodyWeightKg, goal = "general") {
  const factor = getProteinFactorForGoal(goal);
  if (typeof bodyWeightKg === "number" && Number.isFinite(bodyWeightKg) && bodyWeightKg >= 35) {
    return Math.max(45, Math.round(bodyWeightKg * factor));
  }
  return 60;
}

function computeBudgetDietPlan({
  monthlyBudgetInr,
  city = "",
  goal = "general",
  dietPref = "any",
  allergies = [],
  bodyWeightKg = null,
  medicalOrEatingConcern = false,
  notes = "",
  localFoodPrices = {},
  hideCalories = false,
}) {
  const cleanAllergies = Array.isArray(allergies)
    ? allergies.map((a) => String(a).trim().toLowerCase()).filter(Boolean)
    : [];

  if (
    medicalOrEatingConcern ||
    MEDICAL_OR_EATING_CONCERN_PATTERN.test(`${cleanAllergies.join(" ")} ${notes || ""}`)
  ) {
    return {
      requiresProfessional: true,
      professionalMessage:
        "Because you noted a medical condition or eating concern, Gym Buddy will not generate a diet plan. Please consult a doctor or registered dietitian for safe, personalized nutrition care.",
      plan: null,
      sources: NUTRITION_SOURCES,
    };
  }

  const priceMap = resolveLocalPricesObj(localFoodPrices);
  const dailyBudgetInr = round1(monthlyBudgetInr / 30);
  const proteinFactorGPerKg = getProteinFactorForGoal(goal);
  const goalLabel = GOAL_LABELS[goal] || "General";
  const targetProteinG = computeTargetProteinG(bodyWeightKg, goal);
  const proteinFormulaText =
    typeof bodyWeightKg === "number" && Number.isFinite(bodyWeightKg) && bodyWeightKg >= 35
      ? `${bodyWeightKg} kg × ${proteinFactorGPerKg.toFixed(1)} g/kg (${goalLabel}) = ${targetProteinG} g/day (app default; ISSN exercising range: 1.4–2.0 g/kg).`
      : `Default ${targetProteinG} g/day (enter body weight for weight × ${proteinFactorGPerKg.toFixed(1)} g/kg under ${goalLabel}; ISSN range: 1.4–2.0 g/kg).`;

  // Filter foods by diet preference and allergies
  const eligible = INDIAN_PROTEIN_FOODS.filter((food) => {
    if (dietPref && dietPref !== "any" && !food.diets.includes(dietPref)) {
      return false;
    }
    if (food.allergens.some((al) => cleanAllergies.includes(al))) {
      return false;
    }
    return true;
  }).map((food) => {
    const custom = Number(priceMap[food.id]);
    const hasCustom = Number.isFinite(custom) && custom > 0;
    const priceInrPerUnit = hasCustom ? round1(custom) : food.defaultPriceInr;
    const pricePerGram = priceInrPerUnit / 1000;
    const proteinPerGram = food.proteinPer100g / 100;
    const costPerGramProtein = pricePerGram / proteinPerGram;

    return {
      ...food,
      priceInrPerUnit,
      priceSource: hasCustom ? "user_local" : "estimate",
      estimateDate: hasCustom ? null : PRICE_ESTIMATE_DATE,
      costPerGramProtein,
    };
  });

  // Sort by most protein per rupee (lowest costPerGramProtein first)
  eligible.sort((a, b) => a.costPerGramProtein - b.costPerGramProtein);

  const selectedMap = new Map();
  let remainingBudget = dailyBudgetInr;
  let currentProtein = 0;

  // Multi-pass greedy allocation in stepGrams increments so we get variety without exceeding budget or daily caps
  let addedAny = true;
  while (addedAny && currentProtein < targetProteinG) {
    addedAny = false;
    for (const food of eligible) {
      if (currentProtein >= targetProteinG) break;
      const existingGrams = selectedMap.get(food.id)?.grams || 0;
      if (existingGrams + food.stepGrams > food.maxDailyGrams) continue;

      const stepCost = (food.priceInrPerUnit / 1000) * food.stepGrams;
      if (stepCost > remainingBudget + 0.01) continue;

      const stepProtein = (food.proteinPer100g / 100) * food.stepGrams;
      const stepCalories = (food.caloriesPer100g / 100) * food.stepGrams;

      const prev = selectedMap.get(food.id) || {
        id: food.id,
        name: food.name,
        unit: food.unit,
        grams: 0,
        dailyCostInr: 0,
        proteinG: 0,
        calories: 0,
        priceInrPerUnit: food.priceInrPerUnit,
        priceSource: food.priceSource,
        estimateDate: food.estimateDate,
        sourceId: food.sourceId,
      };

      prev.grams += food.stepGrams;
      prev.dailyCostInr = round1(prev.dailyCostInr + stepCost);
      prev.proteinG = round1(prev.proteinG + stepProtein);
      prev.calories = Math.round(prev.calories + stepCalories);
      selectedMap.set(food.id, prev);

      remainingBudget = round1(remainingBudget - stepCost);
      currentProtein = round1(currentProtein + stepProtein);
      addedAny = true;
    }
  }

  const items = Array.from(selectedMap.values()).map((item) => {
    if (hideCalories) {
      const { calories: _c, ...rest } = item;
      return rest;
    }
    return item;
  });

  const dailyCostInr = round1(items.reduce((sum, i) => sum + i.dailyCostInr, 0));
  const monthlyCostInr = Math.round(dailyCostInr * 30);
  const dailyProteinG = round1(items.reduce((sum, i) => sum + i.proteinG, 0));
  const dailyCalories = hideCalories
    ? null
    : items.reduce((sum, i) => sum + (i.calories || 0), 0);

  const targetMet = dailyProteinG >= targetProteinG;
  const shortfallProteinG = targetMet ? 0 : round1(targetProteinG - dailyProteinG);

  const honestStatusMessage =
    eligible.length === 0
      ? "No foods in our current Indian staple list match your diet and allergy filters. Please consult a dietitian for custom alternatives."
      : targetMet
        ? `Meets your ${targetProteinG} g/day protein target within ₹${monthlyBudgetInr}/month (about ₹${monthlyCostInr}/month for protein staples).`
        : `Honest check: ₹${monthlyBudgetInr}/month (₹${dailyBudgetInr}/day) reaches ${dailyProteinG} g protein/day — ${shortfallProteinG} g short of your ${targetProteinG} g/day target under current prices.`;

  return {
    requiresProfessional: false,
    professionalMessage: null,
    plan: {
      city: String(city || "").trim(),
      goal,
      goalLabel,
      proteinFactorGPerKg,
      proteinFormulaText,
      dietPref,
      allergies: cleanAllergies,
      bodyWeightKg: bodyWeightKg ?? null,
      monthlyBudgetInr,
      dailyBudgetInr,
      budgetScopeNote:
        "This budget covers daily protein-rich staples only (dal, soya, dairy/eggs/meat as selected). Cooking oil, spices, grains, and vegetables are separate.",
      targetProteinG,
      dailyProteinG,
      targetMet,
      shortfallProteinG,
      dailyCostInr,
      monthlyCostInr,
      dailyCalories,
      hideCalories: Boolean(hideCalories),
      honestStatusMessage,
      estimateDate: PRICE_ESTIMATE_DATE,
      items,
    },
    sources: NUTRITION_SOURCES,
  };
}

function buildTemplateDietExplanation(plan) {
  if (!plan) return "";
  if (plan.items.length === 0) return plan.honestStatusMessage;
  const topNames = plan.items
    .slice(0, 3)
    .map((i) => `${i.name} (${i.grams}g)`)
    .join(", ");
  return `${plan.honestStatusMessage} Top picks: ${topNames}. Daily staples total ₹${plan.dailyCostInr}/day for ${plan.dailyProteinG} g protein.`;
}

function validateDietExplanation(rawText, plan, hideCalories) {
  if (!rawText || typeof rawText !== "string") return { valid: false };
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text || text.length > 320) return { valid: false };
  if (hideCalories && /\b(kcal|calorie|calories)\b/i.test(text)) {
    return { valid: false };
  }

  const allowed = new Set([
    "0",
    String(plan.monthlyBudgetInr),
    String(plan.dailyBudgetInr),
    String(plan.targetProteinG),
    String(plan.dailyProteinG),
    String(plan.shortfallProteinG),
    String(plan.dailyCostInr),
    String(plan.monthlyCostInr),
    "30",
  ]);
  for (const item of plan.items) {
    allowed.add(String(item.grams));
    allowed.add(String(item.dailyCostInr));
    allowed.add(String(item.proteinG));
    allowed.add(String(item.priceInrPerUnit));
  }

  const found = text.match(/\d+(?:\.\d+)?/g) || [];
  for (const numStr of found) {
    const normalized = String(Number(numStr));
    if (!allowed.has(numStr) && !allowed.has(normalized)) {
      return { valid: false };
    }
  }
  return { valid: true, text };
}

async function explainBudgetDietPlan(plan, language = "en", { chatFn = chatCompletion } = {}) {
  const fallback = buildTemplateDietExplanation(plan);
  if (!plan || plan.items.length === 0) {
    if (language !== "en" && language !== "en-IN") {
    const tr = await translatePreservingNumbers(fallback, language);
    if (tr.translated) {
      return { text: tr.text, source: `template+${tr.model}` };
    }
  }
  return { text: fallback, source: "template" };
  }

  const langName = getLanguageDisplayName(language);
  try {
    const completion = await chatFn({
      temperature: 0.2,
      maxTokens: 280,
      messages: [
        {
          role: "system",
          content:
            `Explain these computed diet numbers clearly in ${langName} in 2 short sentences (max 300 chars). ` +
            "Use ONLY numbers from the JSON. Never invent prices or nutrition numbers. " +
            (plan.hideCalories ? "Do NOT mention calories or kcal." : ""),
        },
        {
          role: "user",
          content: JSON.stringify({
            monthlyBudgetInr: plan.monthlyBudgetInr,
            dailyCostInr: plan.dailyCostInr,
            dailyProteinG: plan.dailyProteinG,
            targetProteinG: plan.targetProteinG,
            targetMet: plan.targetMet,
            shortfallProteinG: plan.shortfallProteinG,
            items: plan.items.map((i) => ({
              name: i.name,
              grams: i.grams,
              proteinG: i.proteinG,
              dailyCostInr: i.dailyCostInr,
            })),
          }),
        },
      ],
    });
    const raw = completion?.choices?.[0]?.message?.content;
    const check = validateDietExplanation(raw, plan, plan.hideCalories);
    if (check.valid) {
      return { text: check.text, source: "sarvam" };
    }
  } catch {
    // Deterministic template fallback
  }

  if (language !== "en" && language !== "en-IN") {
    const tr = await translatePreservingNumbers(fallback, language);
    if (tr.translated) {
      return { text: tr.text, source: `template+${tr.model}` };
    }
  }
  return { text: fallback, source: "template" };
}

module.exports = {
  GOAL_PROTEIN_FACTORS,
  getProteinFactorForGoal,
  computeTargetProteinG,
  computeBudgetDietPlan,
  buildTemplateDietExplanation,
  validateDietExplanation,
  explainBudgetDietPlan,
  resolveLocalPricesObj,
};
