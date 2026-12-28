const { z } = require("zod");
const User = require("../models/User");
const {
  INDIAN_PROTEIN_FOODS,
  NUTRITION_SOURCES,
  PRICE_ESTIMATE_DATE,
} = require("../data/indianProteinFoods");
const {
  computeBudgetDietPlan,
  explainBudgetDietPlan,
  resolveLocalPricesObj,
} = require("../services/dietPlanService");

const VALID_FOOD_IDS = new Set(INDIAN_PROTEIN_FOODS.map((f) => f.id));

const updatePricesSchema = z.object({
  prices: z
    .record(z.string().min(1).max(60), z.number().finite().positive().max(10000).nullable())
    .superRefine((obj, ctx) => {
      const keys = Object.keys(obj);
      if (keys.length > VALID_FOOD_IDS.size) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Too many food price entries (max ${VALID_FOOD_IDS.size})`,
        });
      }
      for (const k of keys) {
        if (!VALID_FOOD_IDS.has(k)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [k],
            message: `Unknown food ID: ${k}`,
          });
        }
      }
    }),
});

const dietPlanRequestSchema = z.object({
  monthlyBudgetInr: z.number().min(300).max(100000),
  city: z.string().trim().max(80).optional().default(""),
  goal: z
    .enum(["fat_loss", "recomposition", "muscle", "strength", "fitness", "general"])
    .optional(),
  dietPref: z.enum(["veg", "eggetarian", "non_veg", "vegan", "any"]).optional(),
  allergies: z.array(z.string().trim().toLowerCase().max(30)).max(15).optional().default([]),
  bodyWeightKg: z.number().min(35).max(200).nullable().optional(),
  medicalOrEatingConcern: z.boolean().optional().default(false),
  notes: z.string().max(300).optional().default(""),
});

function sanitizeSavedDietPlan(saved, hideCalories) {
  if (!saved || !saved.plan) return null;
  if (!hideCalories) return saved;
  const sanitizedItems = Array.isArray(saved.plan.items)
    ? saved.plan.items.map((item) => {
        const copy = { ...item };
        delete copy.calories;
        return copy;
      })
    : [];
  return {
    ...saved,
    plan: {
      ...saved.plan,
      hideCalories: true,
      dailyCalories: null,
      items: sanitizedItems,
    },
  };
}

async function getDietFoods(req, res, next) {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    const localFoodPrices = resolveLocalPricesObj(user.profile?.localFoodPrices);
    const foods = INDIAN_PROTEIN_FOODS.map((f) => {
      const custom = Number(localFoodPrices[f.id]);
      const hasCustom = Number.isFinite(custom) && custom > 0;
      return {
        ...f,
        effectivePriceInr: hasCustom ? custom : f.defaultPriceInr,
        priceSource: hasCustom ? "user_local" : "estimate",
        estimateDate: PRICE_ESTIMATE_DATE,
      };
    });
    const hideCalories = Boolean(user.profile?.hideCalories);

    return res.status(200).json({
      foods,
      estimateDate: PRICE_ESTIMATE_DATE,
      sources: NUTRITION_SOURCES,
      localFoodPrices,
      dietPlanPrefs: user.profile?.dietPlanPrefs || {},
      goal: user.profile?.goal || "general",
      dietPref: user.profile?.dietPref || "any",
      hideCalories,
      isAdult: Boolean(user.profile?.isAdult),
      savedDietPlan: sanitizeSavedDietPlan(user.savedDietPlan, hideCalories),
    });
  } catch (err) {
    return next(err);
  }
}

async function updateLocalPrices(req, res, next) {
  try {
    const parsed = updatePricesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || "Invalid local price values",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    const nextPrices = resolveLocalPricesObj(user.profile?.localFoodPrices);
    for (const [foodId, price] of Object.entries(parsed.data.prices)) {
      if (!VALID_FOOD_IDS.has(foodId)) continue;
      if (price === null) {
        delete nextPrices[foodId];
      } else {
        nextPrices[foodId] = Math.round(price * 10) / 10;
      }
    }

    user.profile.localFoodPrices = nextPrices;
    await user.save();

    return res.status(200).json({
      ok: true,
      localFoodPrices: resolveLocalPricesObj(user.profile.localFoodPrices),
    });
  } catch (err) {
    return next(err);
  }
}

async function generateBudgetDietPlan(req, res, next) {
  try {
    const parsed = dietPlanRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid diet plan inputs",
        details: parsed.error.issues.map((i) => i.message),
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "Account not found" });
    }

    if (!user.profile?.isAdult) {
      return res.status(403).json({
        error: "Budget diet planning is for adults (18+) only.",
        code: "ADULT_REQUIRED",
      });
    }

    const data = parsed.data;
    const goal = data.goal || user.profile?.goal || "general";
    const dietPref = data.dietPref || user.profile?.dietPref || "any";

    // Save user's own diet prefs (private to this user)
    user.profile.goal = goal;
    user.profile.dietPref = dietPref;
    user.profile.dietPlanPrefs = {
      monthlyBudgetInr: data.monthlyBudgetInr,
      city: data.city,
      allergies: data.allergies,
      bodyWeightKg: data.bodyWeightKg ?? null,
    };

    const result = computeBudgetDietPlan({
      monthlyBudgetInr: data.monthlyBudgetInr,
      city: data.city,
      goal,
      dietPref,
      allergies: data.allergies,
      bodyWeightKg: data.bodyWeightKg ?? null,
      medicalOrEatingConcern: data.medicalOrEatingConcern,
      notes: data.notes,
      localFoodPrices: user.profile?.localFoodPrices,
      hideCalories: Boolean(user.profile?.hideCalories),
    });

    if (result.requiresProfessional || !result.plan) {
      user.savedDietPlan = null;
      user.markModified("savedDietPlan");
      await user.save();
      return res.status(200).json({
        requiresProfessional: true,
        professionalMessage: result.professionalMessage,
        plan: null,
        explanation: null,
        sources: result.sources,
      });
    }

    const explanation = await explainBudgetDietPlan(
      result.plan,
      user.profile?.language || "en"
    );

    const savedAt = new Date();
    const savedDietPlan = {
      plan: result.plan,
      explanation,
      sources: result.sources,
      language: user.profile?.language || "en",
      savedAt,
    };
    user.savedDietPlan = savedDietPlan;
    user.markModified("savedDietPlan");
    await user.save();

    return res.status(200).json({
      requiresProfessional: false,
      professionalMessage: null,
      plan: result.plan,
      explanation,
      sources: result.sources,
      savedAt,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDietFoods,
  updateLocalPrices,
  generateBudgetDietPlan,
};
