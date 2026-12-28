"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import { apiFetch, ApiError } from "@/lib/api";

interface DietFood {
  id: string;
  name: string;
  unit: string;
  defaultPriceInr: number;
  effectivePriceInr: number;
  priceSource: "user_local" | "estimate";
  estimateDate: string;
  proteinPer100g: number;
  caloriesPer100g: number;
}

interface NutritionSource {
  id: string;
  title: string;
  url: string;
  note: string;
}

interface DietPlanItem {
  id: string;
  name: string;
  unit: string;
  grams: number;
  dailyCostInr: number;
  proteinG: number;
  calories?: number;
  priceInrPerUnit: number;
  priceSource: "user_local" | "estimate";
  estimateDate: string | null;
}

interface DietPlanResponse {
  requiresProfessional: boolean;
  professionalMessage: string | null;
  savedAt?: string | null;
  plan: {
    city: string;
    goal: string;
    goalLabel: string;
    proteinFactorGPerKg: number;
    proteinFormulaText: string;
    dietPref: string;
    monthlyBudgetInr: number;
    dailyBudgetInr: number;
    budgetScopeNote: string;
    targetProteinG: number;
    dailyProteinG: number;
    targetMet: boolean;
    shortfallProteinG: number;
    dailyCostInr: number;
    monthlyCostInr: number;
    dailyCalories: number | null;
    hideCalories: boolean;
    honestStatusMessage: string;
    estimateDate: string;
    items: DietPlanItem[];
  } | null;
  explanation: { text: string; source: "sarvam" | "template" } | null;
  sources: NutritionSource[];
}

const ALLERGY_OPTIONS = ["dairy", "soy", "peanut", "egg", "fish", "poultry"];

export default function DietPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingPrices, setSavingPrices] = useState(false);
  const [isAdult, setIsAdult] = useState(true);
  const [hideCalories, setHideCalories] = useState(false);
  const [foods, setFoods] = useState<DietFood[]>([]);
  const [sources, setSources] = useState<NutritionSource[]>([]);
  const [priceInputs, setPriceInputs] = useState<Record<string, string>>({});

  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState("3000");
  const [city, setCity] = useState("");
  const [goal, setGoal] = useState("general");
  const [dietPref, setDietPref] = useState("veg");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [bodyWeightKg, setBodyWeightKg] = useState("");
  const [medicalOrEatingConcern, setMedicalOrEatingConcern] = useState(false);
  const [showPrices, setShowPrices] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [priceMsg, setPriceMsg] = useState<string | null>(null);
  const [pricesChangedSinceSave, setPricesChangedSinceSave] = useState(false);
  const [result, setResult] = useState<DietPlanResponse | null>(null);

  useEffect(() => {
    apiFetch<{
      foods: DietFood[];
      sources: NutritionSource[];
      localFoodPrices: Record<string, number>;
      dietPlanPrefs?: {
        monthlyBudgetInr?: number;
        city?: string;
        allergies?: string[];
        bodyWeightKg?: number | null;
      };
      goal?: string;
      dietPref?: string;
      hideCalories?: boolean;
      isAdult?: boolean;
      savedDietPlan?: {
        plan: NonNullable<DietPlanResponse["plan"]>;
        explanation: DietPlanResponse["explanation"];
        sources: NutritionSource[];
        language?: string;
        savedAt?: string;
      } | null;
    }>("/api/diet/foods")
      .then((res) => {
        setFoods(res.foods || []);
        setSources(res.sources || []);
        setIsAdult(Boolean(res.isAdult));
        setHideCalories(Boolean(res.hideCalories));
        if (res.goal) setGoal(res.goal);
        if (res.dietPref && res.dietPref !== "any") setDietPref(res.dietPref);
        if (res.dietPlanPrefs?.monthlyBudgetInr) {
          setMonthlyBudgetInr(String(res.dietPlanPrefs.monthlyBudgetInr));
        }
        if (res.dietPlanPrefs?.city) setCity(res.dietPlanPrefs.city);
        if (Array.isArray(res.dietPlanPrefs?.allergies)) {
          setAllergies(res.dietPlanPrefs.allergies);
        }
        if (typeof res.dietPlanPrefs?.bodyWeightKg === "number") {
          setBodyWeightKg(String(res.dietPlanPrefs.bodyWeightKg));
        }
        if (res.savedDietPlan?.plan) {
          setResult({
            requiresProfessional: false,
            professionalMessage: null,
            savedAt: res.savedDietPlan.savedAt || null,
            plan: res.savedDietPlan.plan,
            explanation: res.savedDietPlan.explanation || null,
            sources: res.savedDietPlan.sources || res.sources || [],
          });
        }

        const initialPrices: Record<string, string> = {};
        for (const [id, val] of Object.entries(res.localFoodPrices || {})) {
          initialPrices[id] = String(val);
        }
        setPriceInputs(initialPrices);
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setError("Could not load diet food list.");
        setLoading(false);
      });
  }, [router]);

  function toggleAllergy(id: string) {
    setAllergies((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSavePrices() {
    setPriceMsg(null);
    setError(null);
    setSavingPrices(true);
    try {
      const payload: Record<string, number | null> = {};
      for (const f of foods) {
        const raw = (priceInputs[f.id] || "").trim();
        if (!raw) {
          payload[f.id] = null;
        } else {
          const num = Number(raw);
          if (!Number.isFinite(num) || num <= 0 || num > 10000) {
            setError(`Invalid price for ${f.name}. Enter a number between ₹1 and ₹10,000.`);
            setSavingPrices(false);
            return;
          }
          payload[f.id] = num;
        }
      }
      await apiFetch("/api/diet/prices", {
        method: "PUT",
        body: JSON.stringify({ prices: payload }),
      });
      if (result?.plan) {
        setPricesChangedSinceSave(true);
        setPriceMsg("Local prices saved. Recalculate your diet plan above to update costs.");
      } else {
        setPriceMsg("Your private local prices are saved and will be used in your plan.");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save local prices.");
    } finally {
      setSavingPrices(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const budgetNum = Number(monthlyBudgetInr);
    if (!Number.isFinite(budgetNum) || budgetNum < 300) {
      setError("Enter a monthly protein-staple budget of at least ₹300.");
      return;
    }
    const weightNum = bodyWeightKg.trim() ? Number(bodyWeightKg) : null;
    if (weightNum !== null && (!Number.isFinite(weightNum) || weightNum < 35 || weightNum > 200)) {
      setError("Body weight must be between 35 and 200 kg (or leave blank).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<DietPlanResponse>("/api/diet/plan", {
        method: "POST",
        body: JSON.stringify({
          monthlyBudgetInr: budgetNum,
          city: city.trim(),
          goal,
          dietPref,
          allergies,
          bodyWeightKg: weightNum,
          medicalOrEatingConcern,
        }),
      });
      setResult(res);
      setPricesChangedSinceSave(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not calculate budget diet plan.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="pt-12 text-center text-[#A7B0BE]">
        Loading budget diet planner...
      </main>
    );
  }

  return (
    <main className="space-y-4 pb-24">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">Gym Buddy</p>
        <h1 className="text-[28px] font-bold">Budget Diet Plan</h1>
        <p className="text-[14px] text-[#A7B0BE]">
          Adults (18+) only. Code computes exact cost and protein from published Indian sources; Sarvam only explains the numbers.
        </p>
        <Link href="/supplements" className="inline-block text-[13px] text-[#B8F34A] underline pt-1">
          Read the Food-First Supplements Guide →
        </Link>
      </header>

      {!isAdult ? (
        <Alert variant="warning" title="Adults (18+) only">
          Budget diet planning is available only for confirmed adult accounts.{" "}
          <Link href="/onboarding" className="underline text-[#B8F34A]">
            Confirm 18+ in onboarding
          </Link>
          .
        </Alert>
      ) : null}

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Card>
        <form onSubmit={handleGenerate} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-[14px] text-[#A7B0BE]">Monthly food budget (₹)</span>
            <input
              type="number"
              min={300}
              max={100000}
              required
              value={monthlyBudgetInr}
              onChange={(e) => setMonthlyBudgetInr(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
            />
            <span className="block text-[12px] text-[#A7B0BE]">
              Covers daily protein-rich staples (dal, soya, dairy/eggs/meat). Excludes cooking oil, spices, grains, and vegetables.
            </span>
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune, Bengaluru"
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Body weight in kg (optional)</span>
              <input
                type="number"
                min={35}
                max={200}
                step="0.5"
                value={bodyWeightKg}
                onChange={(e) => setBodyWeightKg(e.target.value)}
                placeholder="e.g. 68"
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Goal</span>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              >
                <option value="fat_loss">Lose fat (2.0 g/kg)</option>
                <option value="recomposition">Recomposition (1.8 g/kg)</option>
                <option value="muscle">Gain muscle (1.6 g/kg)</option>
                <option value="strength">Strength (1.2 g/kg)</option>
                <option value="fitness">Stamina (1.2 g/kg)</option>
                <option value="general">General (1.2 g/kg)</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Diet preference</span>
              <select
                value={dietPref}
                onChange={(e) => setDietPref(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              >
                <option value="veg">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-[14px] text-[#A7B0BE]">Allergies (exclude)</span>
            <div className="flex flex-wrap gap-2">
              {ALLERGY_OPTIONS.map((al) => {
                const active = allergies.includes(al);
                return (
                  <button
                    key={al}
                    type="button"
                    onClick={() => toggleAllergy(al)}
                    className={`min-h-[44px] rounded-[12px] border px-3 text-[14px] capitalize ${
                      active
                        ? "border-[#FF6B6B] bg-[#2A1719] text-[#FF6B6B]"
                        : "border-[#2C323D] bg-[#0F1115] text-[#A7B0BE]"
                    }`}
                  >
                    {al}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3">
            <input
              type="checkbox"
              checked={medicalOrEatingConcern}
              onChange={(e) => setMedicalOrEatingConcern(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[#B8F34A]"
            />
            <span className="text-[13px] text-[#F5F7FA]">
              I have a medical condition (e.g. diabetes, kidney disease, pregnancy) or eating concern.
            </span>
          </label>

          <Button type="submit" fullWidth disabled={submitting || !isAdult}>
            {submitting ? "Calculating..." : "Calculate Budget Diet Plan"}
          </Button>
        </form>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold">Local food prices (private to you)</p>
            <p className="text-[12px] text-[#A7B0BE]">
              Leave blank to use default Estimate (2026-12) prices.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setShowPrices((v) => !v)}>
            {showPrices ? "Hide" : "Edit prices"}
          </Button>
        </div>

        {priceMsg ? <Alert variant="success">{priceMsg}</Alert> : null}

        {showPrices ? (
          <div className="space-y-2 pt-1">
            {foods.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-2 rounded-[10px] border border-[#2C323D] bg-[#0F1115] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-medium truncate">{f.name}</p>
                  <p className="text-[11px] text-[#A7B0BE]">
                    Est. ₹{f.defaultPriceInr}/{f.unit} ({f.estimateDate}) · {f.proteinPer100g}g protein/100g
                  </p>
                </div>
                <input
                  type="number"
                  min={1}
                  step="1"
                  placeholder={`₹/${f.unit}`}
                  value={priceInputs[f.id] || ""}
                  onChange={(e) =>
                    setPriceInputs((prev) => ({ ...prev, [f.id]: e.target.value }))
                  }
                  className="w-24 min-h-[44px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[14px]"
                />
              </div>
            ))}
            <Button fullWidth variant="secondary" disabled={savingPrices} onClick={handleSavePrices}>
              {savingPrices ? "Saving prices..." : "Save my local prices"}
            </Button>
          </div>
        ) : null}
      </Card>

      {result ? (
        result.requiresProfessional ? (
          <Alert variant="warning" title="Consult a healthcare professional">
            {result.professionalMessage}
          </Alert>
        ) : result.plan ? (
          <Card className="space-y-3 border-[#B8F34A]">
            {result.savedAt ? (
              <p className="text-[12px] text-[#A7B0BE]">
                Saved plan from {new Date(result.savedAt).toLocaleString()}
              </p>
            ) : null}
            {pricesChangedSinceSave ? (
              <Alert variant="warning">
                Local food prices changed after this plan was saved. Tap Calculate Budget Diet Plan to recalculate.
              </Alert>
            ) : null}
            <Alert variant={result.plan.targetMet ? "success" : "warning"}>
              {result.plan.honestStatusMessage}
            </Alert>

            <p className="text-[13px] text-[#A7B0BE] rounded-[10px] border border-[#2C323D] bg-[#0F1115] px-3 py-2">
              <strong className="text-[#F5F7FA]">Protein formula:</strong> {result.plan.proteinFormulaText}
            </p>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-[12px] bg-[#0F1115] border border-[#2C323D] p-3">
                <p className="text-[12px] text-[#A7B0BE]">Daily protein</p>
                <p className="text-[22px] font-bold text-[#B8F34A]">
                  {result.plan.dailyProteinG} g{" "}
                  <span className="text-[13px] font-normal text-[#A7B0BE]">
                    / {result.plan.targetProteinG} g
                  </span>
                </p>
              </div>
              <div className="rounded-[12px] bg-[#0F1115] border border-[#2C323D] p-3">
                <p className="text-[12px] text-[#A7B0BE]">Estimated cost</p>
                <p className="text-[22px] font-bold text-[#F5F7FA]">
                  ₹{result.plan.dailyCostInr}/day
                </p>
                <p className="text-[11px] text-[#A7B0BE]">~₹{result.plan.monthlyCostInr}/mo</p>
              </div>
            </div>

            {!hideCalories && !result.plan.hideCalories && result.plan.dailyCalories !== null ? (
              <p className="text-[13px] text-[#A7B0BE]">
                Staples energy: ~{result.plan.dailyCalories} kcal/day (remaining meals &amp; grains separate).
              </p>
            ) : null}

            {result.explanation?.text ? (
              <p className="rounded-[10px] border border-[#2C323D] bg-[#0F1115] p-3 text-[14px] text-[#F5F7FA]">
                {result.explanation.text}
              </p>
            ) : null}

            <div className="space-y-2">
              <p className="text-[14px] font-semibold">Daily protein staples</p>
              {result.plan.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-[10px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 text-[13px]"
                >
                  <div>
                    <p className="font-semibold text-[#F5F7FA]">
                      {item.name} — {item.grams}
                      {item.unit === "L" ? " ml" : " g"}
                    </p>
                    <p className="text-[11px] text-[#A7B0BE]">
                      Price used: ₹{item.priceInrPerUnit}/{item.unit} (
                      {item.priceSource === "user_local"
                        ? "Your local price"
                        : `Estimate ${item.estimateDate}`}
                      )
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-[#B8F34A]">{item.proteinG} g</p>
                    <p className="text-[11px] text-[#A7B0BE]">₹{item.dailyCostInr}/day</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null
      ) : null}

      <Card className="space-y-1.5 bg-[#141820]">
        <p className="text-[13px] font-semibold text-[#F5F7FA]">Published Indian nutrition sources</p>
        <ul className="list-disc pl-5 text-[12px] text-[#A7B0BE] space-y-1">
          {sources.map((s) => (
            <li key={s.id}>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="text-[#B8F34A] underline"
              >
                {s.title}
              </a>{" "}
              — {s.note}
            </li>
          ))}
        </ul>
      </Card>

      <BottomNav />
    </main>
  );
}
