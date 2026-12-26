"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { apiFetch, EQUIPMENT_OPTIONS, ApiError } from "@/lib/api";
import { LANGUAGE_OPTIONS, getLanguageOption } from "@/lib/languages";

export default function OnboardingPage() {
  const router = useRouter();
  const [isAdult, setIsAdult] = useState<boolean | null>(null);
  const [goal, setGoal] = useState("general");
  const [language, setLanguage] = useState("hinglish");
  const [dietPref, setDietPref] = useState("veg");
  const [equipment, setEquipment] = useState<string[]>(["bodyweight", "dumbbells"]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function toggleEquipment(id: string) {
    if (id === "bodyweight") return;
    setEquipment((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
      await apiFetch("/api/me", {
        method: "PUT",
        body: JSON.stringify({
          isAdult: true,
          goal,
          language,
          dietPref,
          equipment,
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
        <p className="text-[14px] font-semibold text-[#B8F34A]">SETUP</p>
        <h1 className="text-[28px] font-bold">Tell us about your gym</h1>
        <p className="text-[14px] text-[#A7B0BE]">Takes 20 seconds. You can edit this anytime.</p>
      </header>

      {error ? <Alert variant="danger">{error}</Alert> : null}

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">Are you 18 years or older?</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={isAdult === true ? "primary" : "secondary"}
            onClick={() => setIsAdult(true)}
          >
            Yes, 18+
          </Button>
          <Button
            variant={isAdult === false ? "danger" : "secondary"}
            onClick={() => setIsAdult(false)}
          >
            Under 18
          </Button>
        </div>
        {isAdult === false ? (
          <Alert variant="warning" title="Adults only">
            Gym Buddy is designed for adults (18+). Please train with a qualified coach or parent/guardian in person.
          </Alert>
        ) : null}
      </Card>

      {isAdult !== false ? (
        <>
          <Card className="space-y-3">
            <p className="text-[16px] font-semibold">What equipment do you have?</p>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((opt) => {
                const selected = equipment.includes(opt.id);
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
                <option value="general">General Fitness</option>
                <option value="strength">Build Strength</option>
                <option value="muscle">Build Muscle</option>
                <option value="fat_loss">Get Leaner</option>
                <option value="fitness">Stamina & Energy</option>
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
            {saving ? "Saving..." : "Start training"}
          </Button>
        </>
      ) : null}
    </main>
  );
}
