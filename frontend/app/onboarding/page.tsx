"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { apiFetch, EQUIPMENT_OPTIONS, ApiError } from "@/lib/api";
import { LANGUAGE_OPTIONS, getLanguageOption } from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";

export default function OnboardingPage() {
  const router = useRouter();
  const { setLanguage: setGlobalLanguage, copy } = useLanguage();
  const [isAdult, setIsAdult] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"gym" | "home">("gym");
  const [goal, setGoal] = useState("general");
  const [language, setLanguage] = useState("hinglish");
  const [dietPref, setDietPref] = useState("veg");
  const [equipment, setEquipment] = useState<string[]>([
    "bodyweight",
    "dumbbells",
    "barbell",
    "bench",
    "cable",
    "machine",
  ]);
  const [homeEquipment, setHomeEquipment] = useState<string[]>(["bodyweight"]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleEquipment(id: string) {
    if (id === "bodyweight") return;
    if (mode === "home") {
      setHomeEquipment((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setEquipment((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  }

  async function handleSave() {
    setError(null);
    if (isAdult === false) return;
    if (isAdult !== true) {
      setError("Please confirm you are 18 or older to use Gym Buddy.");
      return;
    }

    setSaving(true);
    try {
      await setGlobalLanguage(language, false);
      await apiFetch("/api/me", {
        method: "PUT",
        body: JSON.stringify({
          isAdult: true,
          mode,
          goal,
          language,
          dietPref,
          equipment,
          homeEquipment,
        }),
      });
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="space-y-4 pt-4">
      <header className="space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.onboarding.heading}</h1>
        <p className="text-[14px] text-[#A7B0BE]">{copy.onboarding.subtitle}</p>
      </header>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">{copy.onboarding.adultQuestion}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={isAdult === true ? "primary" : "secondary"}
            onClick={() => setIsAdult(true)}
          >
            {copy.onboarding.yesAdult}
          </Button>
          <Button
            variant={isAdult === false ? "danger" : "secondary"}
            onClick={() => setIsAdult(false)}
          >
            {copy.onboarding.under18}
          </Button>
        </div>
        {isAdult === false ? (
          <Alert variant="warning" title={copy.onboarding.adultsOnlyTitle}>
            {copy.onboarding.adultsOnlyBody}
          </Alert>
        ) : null}
      </Card>

      {isAdult !== false ? (
        <>
          <Card className="space-y-3">
            <p className="text-[16px] font-semibold">Where are you training?</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={mode === "gym" ? "primary" : "secondary"}
                onClick={() => setMode("gym")}
              >
                Gym
              </Button>
              <Button
                variant={mode === "home" ? "primary" : "secondary"}
                onClick={() => setMode("home")}
              >
                Home
              </Button>
            </div>
            <p className="text-[13px] text-[#A7B0BE]">
              {mode === "home"
                ? "Home mode uses only what you have — including nothing (bodyweight only)."
                : "Gym mode uses your available machines and weights."}
            </p>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[16px] font-semibold">
                {mode === "home" ? "What do you have at home?" : "Gym equipment available"}
              </p>
              {mode === "home" ? (
                <button
                  type="button"
                  onClick={() => setHomeEquipment(["bodyweight"])}
                  className="text-[12px] text-[#B8F34A] underline"
                >
                  Nothing (Bodyweight)
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((opt) => {
                const activeList = mode === "home" ? homeEquipment : equipment;
                const selected = activeList.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleEquipment(opt.id)}
                    className={`min-h-[48px] rounded-[12px] border px-3 text-[14px] font-medium transition ${
                      selected
                        ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                        : "border-[#2C323D] bg-[#0F1115] text-[#F5F7FA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Goal</span>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              >
                <option value="fat_loss">Lose fat</option>
                <option value="recomposition">Recomposition</option>
                <option value="muscle">Gain muscle</option>
                <option value="strength">Strength</option>
                <option value="fitness">Stamina</option>
                <option value="general">General</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                    {opt.voiceSafetyVerified ? " (Voice + Safety)" : opt.bulbulSupported ? " (Speak + Text)" : " (Text only)"}
                  </option>
                ))}
              </select>
              {!getLanguageOption(language).voiceSafetyVerified ? (
                <span className="block text-[12px] text-[#A7B0BE]">
                  Voice commands are disabled until pain/stop phrases are tested for this language. You can always type or tap the Stop button.
                </span>
              ) : null}
            </label>

            <label className="block space-y-1.5">
              <span className="text-[14px] text-[#A7B0BE]">Food preference</span>
              <select
                value={dietPref}
                onChange={(e) => setDietPref(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              >
                <option value="veg">Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="non_veg">Non-Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="any">No preference</option>
              </select>
            </label>
          </Card>

          <Button fullWidth disabled={saving} onClick={handleSave}>
            {saving ? copy.common.saving : copy.onboarding.startTrainingBtn}
          </Button>
        </>
      ) : null}
    </main>
  );
}
