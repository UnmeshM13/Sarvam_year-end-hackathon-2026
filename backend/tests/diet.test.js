const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");

const { loadConfig, setConfigForTests } = require("../src/config/env");
const { createApp } = require("../src/app");
const User = require("../src/models/User");
const {
  computeTargetProteinG,
  computeBudgetDietPlan,
  validateDietExplanation,
} = require("../src/services/dietPlanService");

function makeValidEnv() {
  return {
    SARVAM_API_KEY: "test-key",
    SARVAM_BASE_URL: "http://127.0.0.1:9",
    SARVAM_STT_MODEL: "saaras:v4",
    SARVAM_CHAT_MODEL: "sarvam-105b",
    SARVAM_INTENT_MODEL: "sarvam-105b-conversations",
    SARVAM_DECISION_MODEL: "sarvam-prism",
    SARVAM_TTS_MODEL: "bulbul:v4-flash",
    SARVAM_TTS_VOICE: "simran_en_customer",
    SARVAM_TTS_CLIP_MODEL: "bulbul:v4-pro",
    SARVAM_TTS_CLIP_VOICE: "aparna_en_companion",
    SARVAM_VISION_MODEL: "gemma4",
    MONGODB_URI: "mongodb://127.0.0.1:27017/gym_buddy_test",
    JWT_SECRET: "test-jwt-secret-key-at-least-16-chars",
    JWT_EXPIRES_IN: "7d",
    FRONTEND_ORIGIN: "http://localhost:3000",
    PORT: "4000",
    NODE_ENV: "test",
  };
}

test("Phase 1 Goal-Based Protein: each goal factor, uncapped >150g target, formula & ISSN citation", () => {
  assert.equal(computeTargetProteinG(90, "fat_loss"), 180); // 90 * 2.0 (not capped at 150)
  assert.equal(computeTargetProteinG(80, "recomposition"), 144); // 80 * 1.8
  assert.equal(computeTargetProteinG(75, "muscle"), 120); // 75 * 1.6
  assert.equal(computeTargetProteinG(70, "strength"), 84); // 70 * 1.2
  assert.equal(computeTargetProteinG(70, "fitness"), 84); // 70 * 1.2
  assert.equal(computeTargetProteinG(70, "general"), 84); // 70 * 1.2

  const planRes = computeBudgetDietPlan({
    monthlyBudgetInr: 6000,
    goal: "fat_loss",
    dietPref: "non_veg",
    bodyWeightKg: 90,
  });
  assert.equal(planRes.plan.targetProteinG, 180);
  assert.equal(planRes.plan.proteinFactorGPerKg, 2.0);
  assert.ok(planRes.plan.proteinFormulaText.includes("90 kg × 2.0 g/kg"));
  assert.ok(planRes.plan.proteinFormulaText.includes("1.4–2.0 g/kg"));
  assert.ok(planRes.sources.some((s) => s.id === "issn-protein-2017"));
});

test("Phase 2 Diet: computation, local price override, allergies, hideCalories, medical gate, and shortfall", () => {
  // 1. Sufficient budget with local price override
  const res = computeBudgetDietPlan({
    monthlyBudgetInr: 4500,
    city: "Pune",
    dietPref: "veg",
    allergies: ["peanut"],
    bodyWeightKg: 60,
    localFoodPrices: { soya_chunks: 160 },
    hideCalories: false,
  });
  assert.equal(res.requiresProfessional, false);
  assert.equal(res.plan.targetProteinG, 72);
  assert.equal(res.plan.targetMet, true);
  assert.ok(res.plan.items.every((i) => i.id !== "roasted_peanuts"));
  const soya = res.plan.items.find((i) => i.id === "soya_chunks");
  assert.equal(soya.priceSource, "user_local");
  assert.equal(soya.priceInrPerUnit, 160);
  assert.ok(res.sources.some((s) => s.id === "ifct-2017"));

  // 2. Low budget honestly reports shortfall
  const lowBudget = computeBudgetDietPlan({
    monthlyBudgetInr: 450,
    dietPref: "veg",
    bodyWeightKg: 70,
  });
  assert.equal(lowBudget.plan.targetMet, false);
  assert.ok(lowBudget.plan.shortfallProteinG > 0);
  assert.ok(lowBudget.plan.honestStatusMessage.includes("short"));

  // 3. hideCalories omits calories and rejects AI text mentioning kcal
  const hiddenCal = computeBudgetDietPlan({
    monthlyBudgetInr: 3000,
    dietPref: "veg",
    hideCalories: true,
  });
  assert.equal(hiddenCal.plan.dailyCalories, null);
  assert.ok(hiddenCal.plan.items.every((i) => i.calories === undefined));
  assert.equal(validateDietExplanation("Eat 1200 kcal today.", hiddenCal.plan, true).valid, false);

  // 4. Medical or eating concern routes to professional
  const medical = computeBudgetDietPlan({
    monthlyBudgetInr: 3000,
    medicalOrEatingConcern: true,
  });
  assert.equal(medical.requiresProfessional, true);
  assert.equal(medical.plan, null);
});

test("Phase 2 Diet API: adults-only gate and private per-user local prices", async () => {
  const config = loadConfig(makeValidEnv(), { loadFile: false });
  setConfigForTests(config);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();

  const orig = {
    userFindOne: User.findOne,
    userFindById: User.findById,
    userFindByIdAndUpdate: User.findByIdAndUpdate,
    userCreate: User.create,
  };
  const users = [];

  User.findOne = (q) => {
    const found = users.find((u) => u.email === q?.email) || null;
    const res = found ? { ...found } : null;
    return {
      select: () => Promise.resolve(res),
      lean: () => Promise.resolve(res),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.findById = (id) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (found && typeof found.save !== "function") {
      found.save = async function save() { return this; };
    }
    if (found && typeof found.markModified !== "function") {
      found.markModified = () => {};
    }
    return {
      lean: () => Promise.resolve(found ? { ...found } : null),
      then: (resolve, reject) => Promise.resolve(found).then(resolve, reject),
    };
  };
  User.findByIdAndUpdate = async (id, update) => {
    const found = users.find((u) => String(u._id) === String(id)) || null;
    if (!found) return null;
    if (update?.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k.startsWith("profile.")) found.profile[k.replace("profile.", "")] = v;
      }
    }
    return found;
  };
  User.create = async (data) => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      role: "user",
      ...data,
      createdAt: new Date(),
    };
    users.push(doc);
    return doc;
  };

  async function reqJson(pathname, { method = "GET", body, cookie } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(`http://127.0.0.1:${port}${pathname}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null };
  }

  try {
    const regA = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "dieta@example.com", password: "Password123!" },
    });
    const cookieA = regA.headers.get("set-cookie").split(";")[0];

    const regB = await reqJson("/api/auth/register", {
      method: "POST",
      body: { email: "dietb@example.com", password: "Password123!" },
    });
    const cookieB = regB.headers.get("set-cookie").split(";")[0];

    // Non-adult rejected with 403
    const minorAttempt = await reqJson("/api/diet/plan", {
      method: "POST",
      cookie: cookieA,
      body: { monthlyBudgetInr: 3000, dietPref: "veg" },
    });
    assert.equal(minorAttempt.status, 403);

    // Confirm 18+ and save private local price
    await reqJson("/api/me", { method: "PUT", cookie: cookieA, body: { isAdult: true } });
    const putPrices = await reqJson("/api/diet/prices", {
      method: "PUT",
      cookie: cookieA,
      body: { prices: { paneer: 350 } },
    });
    assert.equal(putPrices.status, 200);
    assert.equal(putPrices.json.localFoodPrices.paneer, 350);

    // User B (adult) does NOT see User A's local price override
    await reqJson("/api/me", { method: "PUT", cookie: cookieB, body: { isAdult: true } });
    const foodsB = await reqJson("/api/diet/foods", { cookie: cookieB });
    assert.equal(foodsB.status, 200);
    assert.equal(foodsB.json.localFoodPrices.paneer, undefined);

    // User A generates plan using local price
    const planA = await reqJson("/api/diet/plan", {
      method: "POST",
      cookie: cookieA,
      body: { monthlyBudgetInr: 4000, city: "Pune", dietPref: "veg" },
    });
    assert.equal(planA.status, 200);
    assert.equal(planA.json.plan.city, "Pune");
  } finally {
    Object.assign(User, orig);
    server.close();
  }
});
