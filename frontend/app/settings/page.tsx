"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import { apiFetch, ApiError, EQUIPMENT_OPTIONS, type UserData } from "@/lib/api";
import { LANGUAGE_OPTIONS, getLanguageOption } from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";
import { saveLocalActiveWorkout } from "@/lib/offline/storage";

export default function SettingsPage() {
  const router = useRouter();
  const { setLanguage: setGlobalLanguage, copy } = useLanguage();
  const [user, setUser] = useState<UserData | null>(null);
  const [mode, setMode] = useState<"gym" | "home">("gym");
  const [goal, setGoal] = useState("general");
  const [language, setLanguage] = useState("hinglish");
  const [dietPref, setDietPref] = useState("any");
  const [equipment, setEquipment] = useState<string[]>(["bodyweight"]);
  const [homeEquipment, setHomeEquipment] = useState<string[]>(["bodyweight"]);
  const [beginnerMode, setBeginnerMode] = useState(false);
  const [hideCalories, setHideCalories] = useState(false);
  const [workoutDays, setWorkoutDays] = useState<string[]>(["mon", "wed", "fri"]);
  const [preferredTime, setPreferredTime] = useState("18:00");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [inAppRemindersEnabled, setInAppRemindersEnabled] = useState(true);
  const [voiceCallsEnabled, setVoiceCallsEnabled] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [demoOtpHint, setDemoOtpHint] = useState<string | null>(null);
  const [voiceAgentNote, setVoiceAgentNote] = useState<string | null>(null);
  const [voicePricingNote, setVoicePricingNote] = useState<string | null>(null);
  const [callBusy, setCallBusy] = useState(false);
  const [physioConsent, setPhysioConsent] = useState(false);
  const [physioBusy, setPhysioBusy] = useState(false);
  const [physioNote, setPhysioNote] = useState<string | null>(null);
  const [physioCandidates, setPhysioCandidates] = useState<
    { area: string | null; movementToAvoid: string }[]
  >([]);
  const [physioSaved, setPhysioSaved] = useState<
    { id: string; area: string | null; movementToAvoid: string }[]
  >([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<{ user: UserData }>("/api/me")
      .then((res) => {
        setUser(res.user);
        const p = res.user.profile;
        setMode(p.mode === "home" ? "home" : "gym");
        setGoal(p.goal || "general");
        setLanguage(p.language || "hinglish");
        setDietPref(p.dietPref || "any");
        setEquipment(p.equipment || ["bodyweight"]);
        setHomeEquipment(p.homeEquipment || ["bodyweight"]);
        setBeginnerMode(Boolean(p.beginnerMode));
        setHideCalories(Boolean(p.hideCalories));
        if (Array.isArray(p.workoutDays) && p.workoutDays.length > 0) {
          setWorkoutDays(p.workoutDays);
        }
        if (p.preferredTime) setPreferredTime(p.preferredTime);
        if (p.timezone) {
          setTimezone(p.timezone);
        } else if (typeof Intl !== "undefined") {
          setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata");
        }
        apiFetch<{
          voiceAgentStatus: { available: boolean; reason: string; pricingNote: string };
          callSettings: {
            inAppRemindersEnabled: boolean;
            voiceCallsEnabled: boolean;
            phoneNumber: string | null;
            phoneVerified: boolean;
          };
        }>("/api/reminders")
          .then((r) => {
            setInAppRemindersEnabled(r.callSettings.inAppRemindersEnabled);
            setVoiceCallsEnabled(r.callSettings.voiceCallsEnabled);
            setPhoneInput(r.callSettings.phoneNumber || "");
            setPhoneVerified(r.callSettings.phoneVerified);
            setVoiceAgentNote(r.voiceAgentStatus.reason);
            setVoicePricingNote(r.voiceAgentStatus.pricingNote);
          })
          .catch(() => {});
        apiFetch<{ restrictions: { id: string; area: string | null; movementToAvoid: string }[] }>(
          "/api/physio/restrictions"
        )
          .then((r) => setPhysioSaved(r.restrictions || []))
          .catch(() => {});
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
        }
      });
  }, [router]);

  function toggleEq(id: string, targetMode: "gym" | "home") {
    if (id === "bodyweight") return;
    if (targetMode === "home") {
      setHomeEquipment((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setEquipment((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  }

  function toggleWorkoutDay(dayId: string) {
    setWorkoutDays((prev) => {
      if (prev.includes(dayId)) {
        return prev.length > 1 ? prev.filter((d) => d !== dayId) : prev;
      }
      return [...prev, dayId];
    });
  }

  async function handleSave() {
    setMessage(null);
    setError(null);
    setSaving(true);
    try {
      await setGlobalLanguage(language, false);
      await apiFetch("/api/me", {
        method: "PUT",
        body: JSON.stringify({
          mode,
          goal,
          language,
          dietPref,
          equipment,
          homeEquipment,
          beginnerMode,
          hideCalories,
          workoutDays,
          preferredTime,
          timezone,
        }),
      });
      setMessage("Settings saved.");
    } catch {
      setError("Could not save settings. Retry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local state either way
    }
    saveLocalActiveWorkout(null);
    router.push("/login");
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm(
      "Delete your account and all workouts & set logs? This cannot be undone."
    );
    if (!confirmed) return;
    try {
      await apiFetch("/api/me", { method: "DELETE" });
      saveLocalActiveWorkout(null);
      router.push("/register");
    } catch {
      setError("Could not delete account right now.");
    }
  }

  return (
    <main className="space-y-4">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.settings.heading}</h1>
        {user ? <p className="text-[14px] text-[#A7B0BE]">{user.email}</p> : null}
      </header>

      {message ? <Alert variant="success">{message}</Alert> : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}

      {user?.isDemo ? (
        <Card className="border-[#2C323D] space-y-2">
          <p className="text-[14px] font-semibold text-[#B8F34A]">Demo account</p>
          <p className="text-[13px] text-[#A7B0BE]">
            Resets only this demo account back to default settings and sample Gym &amp; Home history. AI limit: 10 requests/min.
          </p>
          <Button
            variant="secondary"
            fullWidth
            onClick={async () => {
              setMessage(null);
              setError(null);
              try {
                const res = await apiFetch<{ user: UserData }>("/api/auth/demo/reset", { method: "POST" });
                setUser(res.user);
                setMode(res.user.profile.mode === "home" ? "home" : "gym");
                setGoal(res.user.profile.goal || "strength");
                setLanguage(res.user.profile.language || "en");
                setEquipment(res.user.profile.equipment || ["bodyweight"]);
                setHomeEquipment(res.user.profile.homeEquipment || ["bodyweight"]);
                saveLocalActiveWorkout(null);
                setMessage("Demo account and sample history restored.");
              } catch (err) {
                setError(err instanceof ApiError ? err.message : "Could not reset demo right now.");
              }
            }}
          >
            Reset demo data
          </Button>
        </Card>
      ) : null}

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
              Voice safety is unavailable in this language yet — a visible Stop button is shown during workouts.
            </span>
          ) : null}
        </label>

        <label className="block space-y-1.5">
          <span className="text-[14px] text-[#A7B0BE]">Diet preference</span>
          <select
            value={dietPref}
            onChange={(e) => setDietPref(e.target.value)}
            className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
          >
            <option value="any">No preference</option>
            <option value="veg">Vegetarian</option>
            <option value="eggetarian">Eggetarian</option>
            <option value="non_veg">Non-Vegetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </label>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3">
          <span className="text-[14px]">Beginner mode</span>
          <input
            type="checkbox"
            checked={beginnerMode}
            onChange={(e) => setBeginnerMode(e.target.checked)}
            className="h-5 w-5 accent-[#B8F34A]"
          />
        </label>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3">
          <span className="text-[14px]">Hide calorie numbers</span>
          <input
            type="checkbox"
            checked={hideCalories}
            onChange={(e) => setHideCalories(e.target.checked)}
            className="h-5 w-5 accent-[#B8F34A]"
          />
        </label>
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">{copy.settings.defaultMode}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={mode === "gym" ? "primary" : "secondary"}
            onClick={() => setMode("gym")}
          >
            {copy.common.gym}
          </Button>
          <Button
            variant={mode === "home" ? "primary" : "secondary"}
            onClick={() => setMode("home")}
          >
            {copy.common.home}
          </Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">{copy.settings.gymEquipment}</p>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_OPTIONS.map((opt) => {
            const active = equipment.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleEq(opt.id, "gym")}
                className={`min-h-[48px] rounded-[12px] border px-3 text-[14px] font-medium ${
                  active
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
        <div className="flex items-center justify-between gap-2">
          <p className="text-[16px] font-semibold">{copy.settings.homeEquipment}</p>
          <button
            type="button"
            onClick={() => setHomeEquipment(["bodyweight"])}
            className="text-[12px] text-[#B8F34A] underline"
          >
            {copy.settings.nothingBodyweight}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {EQUIPMENT_OPTIONS.map((opt) => {
            const active = homeEquipment.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleEq(opt.id, "home")}
                className={`min-h-[48px] rounded-[12px] border px-3 text-[14px] font-medium ${
                  active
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
        <p className="text-[16px] font-semibold">Workout schedule &amp; consistency</p>
        <p className="text-[12px] text-[#A7B0BE]">
          Pick your workout days. Unselected days are planned rest days and will never break your streak.
        </p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {[
            { id: "mon", label: "Mon" },
            { id: "tue", label: "Tue" },
            { id: "wed", label: "Wed" },
            { id: "thu", label: "Thu" },
            { id: "fri", label: "Fri" },
            { id: "sat", label: "Sat" },
            { id: "sun", label: "Sun" },
          ].map((d) => {
            const active = workoutDays.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleWorkoutDay(d.id)}
                className={`min-h-[48px] rounded-[12px] border text-[14px] font-semibold ${
                  active
                    ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                    : "border-[#2C323D] bg-[#0F1115] text-[#A7B0BE]"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[13px] text-[#A7B0BE]">Preferred time</span>
            <input
              type="time"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] text-[#A7B0BE]">Time zone</span>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[15px]"
            >
              {Array.from(
                new Set([
                  timezone,
                  "Asia/Kolkata",
                  "Asia/Dubai",
                  "Asia/Singapore",
                  "Europe/London",
                  "America/New_York",
                  "America/Los_Angeles",
                ])
              ).map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">Missed-workout reminders &amp; calls</p>
        {voiceAgentNote ? (
          <Alert variant="info">
            <p>{voiceAgentNote}</p>
            {voicePricingNote ? (
              <p className="mt-1 text-[12px] opacity-80">{voicePricingNote}</p>
            ) : null}
          </Alert>
        ) : null}

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3">
          <span className="text-[14px]">In-app missed-workout reminders (fallback)</span>
          <input
            type="checkbox"
            checked={inAppRemindersEnabled}
            onChange={async (e) => {
              const next = e.target.checked;
              setInAppRemindersEnabled(next);
              await apiFetch("/api/reminders/settings", {
                method: "PUT",
                body: JSON.stringify({ inAppRemindersEnabled: next }),
              }).catch(() => {});
            }}
            className="h-5 w-5 accent-[#B8F34A]"
          />
        </label>

        <div className="space-y-2 rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3">
          <p className="text-[13px] font-semibold">
            Phone verification {phoneVerified ? "(Verified)" : "(Allowlisted test numbers only)"}
          </p>
          <p className="text-[11px] text-[#A7B0BE]">
            SMS OTP is not enabled. Allowlisted test numbers verify using the server&apos;s configured 6-digit code.
          </p>
          <div className="flex gap-2">
            <input
              type="tel"
              placeholder="+919876543210"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              className="flex-1 min-h-[44px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[15px]"
            />
            <Button
              variant="secondary"
              disabled={callBusy}
              onClick={async () => {
                setError(null);
                setCallBusy(true);
                try {
                  const res = await apiFetch<{ demoOtp?: string; note?: string }>(
                    "/api/reminders/phone/request-otp",
                    {
                      method: "POST",
                      body: JSON.stringify({ phoneNumber: phoneInput.trim() }),
                    }
                  );
                  setOtpRequested(true);
                  setPhoneVerified(false);
                  setVoiceCallsEnabled(false);
                  setDemoOtpHint(res.demoOtp ? `Code: ${res.demoOtp}` : res.note || null);
                } catch (err) {
                  setError(err instanceof ApiError ? err.message : "Could not request code.");
                } finally {
                  setCallBusy(false);
                }
              }}
            >
              Send code
            </Button>
          </div>
          {demoOtpHint ? <p className="text-[12px] text-[#B8F34A]">{demoOtpHint}</p> : null}
          {otpRequested && !phoneVerified ? (
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit code"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                className="flex-1 min-h-[44px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[15px]"
              />
              <Button
                disabled={callBusy}
                onClick={async () => {
                  setError(null);
                  setCallBusy(true);
                  try {
                    await apiFetch("/api/reminders/phone/verify-otp", {
                      method: "POST",
                      body: JSON.stringify({ code: otpInput.trim() }),
                    });
                    setPhoneVerified(true);
                    setOtpRequested(false);
                    setDemoOtpHint(null);
                    setMessage("Phone number verified.");
                  } catch (err) {
                    setError(err instanceof ApiError ? err.message : "Invalid code.");
                  } finally {
                    setCallBusy(false);
                  }
                }}
              >
                Verify
              </Button>
            </div>
          ) : null}
        </div>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3">
          <div>
            <span className="block text-[14px]">Opt in to missed-workout voice calls</span>
            <span className="block text-[11px] text-[#A7B0BE]">
              Off by default · 9am–8pm only · max 1/day, 2/week · allowlisted test numbers only
            </span>
          </div>
          <input
            type="checkbox"
            checked={voiceCallsEnabled}
            disabled={!phoneVerified || callBusy}
            onChange={async (e) => {
              const next = e.target.checked;
              setError(null);
              try {
                await apiFetch("/api/reminders/settings", {
                  method: "PUT",
                  body: JSON.stringify({ voiceCallsEnabled: next }),
                });
                setVoiceCallsEnabled(next);
              } catch (err) {
                setError(err instanceof ApiError ? err.message : "Could not update call opt-in.");
              }
            }}
            className="h-5 w-5 accent-[#B8F34A]"
          />
        </label>

        {voiceCallsEnabled ? (
          <Button
            fullWidth
            variant="danger"
            onClick={async () => {
              await apiFetch("/api/reminders/settings", {
                method: "PUT",
                body: JSON.stringify({ voiceCallsEnabled: false }),
              }).catch(() => {});
              setVoiceCallsEnabled(false);
              setMessage("Missed-workout voice calls turned off.");
            }}
          >
            Turn off calls immediately
          </Button>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">Physio note upload (Document AI)</p>
        <p className="text-[12px] text-[#A7B0BE]">
          Files are processed in memory and never stored. Only movements you confirm are added as restrictions in the workout planner.
        </p>
        <label className="flex items-start gap-2.5 text-[13px]">
          <input
            type="checkbox"
            checked={physioConsent}
            onChange={(e) => setPhysioConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#B8F34A]"
          />
          <span>I consent to sending this file to Sarvam Document AI to extract movements to avoid (not stored).</span>
        </label>
        <label className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-[12px] border border-dashed border-[#B8F34A] bg-[#0F1115] px-3 text-[13px] font-semibold text-[#B8F34A]">
          {physioBusy ? "Reading document..." : "Upload PDF or Photo"}
          <input
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            disabled={!physioConsent || physioBusy}
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file || !physioConsent) return;
              setPhysioBusy(true);
              setPhysioNote(null);
              try {
                const form = new FormData();
                form.append("file", file);
                form.append("consent", "true");
                const res = await fetch("/api/physio/extract", {
                  method: "POST",
                  body: form,
                  credentials: "include",
                });
                const data = await res.json().catch(() => null);
                if (!res.ok) {
                  setPhysioNote(data?.error || "Document AI unavailable.");
                  return;
                }
                setPhysioCandidates(data?.candidates || []);
                setPhysioNote(data?.note || null);
              } catch {
                setPhysioNote("Could not read physio note right now.");
              } finally {
                setPhysioBusy(false);
              }
            }}
          />
        </label>
        {physioNote ? <p className="text-[12px] text-[#A7B0BE]">{physioNote}</p> : null}
        {physioCandidates.length > 0 ? (
          <div className="space-y-2 rounded-[10px] border border-[#2C323D] bg-[#0F1115] p-3">
            <p className="text-[12px] font-semibold text-[#F5F7FA]">Confirm extracted restrictions:</p>
            {physioCandidates.map((c, idx) => (
              <input
                key={idx}
                type="text"
                value={c.movementToAvoid}
                onChange={(e) =>
                  setPhysioCandidates((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, movementToAvoid: e.target.value } : x))
                  )
                }
                className="w-full min-h-[40px] rounded-[8px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[13px]"
              />
            ))}
            <Button
              fullWidth
              variant="secondary"
              onClick={async () => {
                const res = await apiFetch<{
                  restrictions: { id: string; area: string | null; movementToAvoid: string }[];
                }>("/api/physio/restrictions", {
                  method: "PUT",
                  body: JSON.stringify({ restrictions: physioCandidates }),
                });
                setPhysioSaved(res.restrictions || []);
                setPhysioCandidates([]);
                setPhysioNote("Confirmed restrictions added to your planner.");
              }}
            >
              Confirm &amp; add restrictions
            </Button>
          </div>
        ) : null}
        {physioSaved.length > 0 ? (
          <ul className="space-y-1.5 text-[13px]">
            {physioSaved.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between gap-2 rounded-[8px] border border-[#2C323D] bg-[#0F1115] px-2.5 py-1.5"
              >
                <span>
                  Avoid: {r.movementToAvoid}
                  {r.area ? ` (${r.area})` : ""}
                </span>
                <button
                  type="button"
                  className="text-[11px] text-[#FF6B6B] underline"
                  onClick={async () => {
                    const res = await apiFetch<{
                      restrictions: { id: string; area: string | null; movementToAvoid: string }[];
                    }>(`/api/physio/restrictions/${r.id}`, { method: "DELETE" });
                    setPhysioSaved(res.restrictions || []);
                  }}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Button fullWidth disabled={saving} onClick={handleSave}>
        {saving ? copy.common.saving : copy.settings.saveChangesBtn}
      </Button>

      <div className="space-y-2 pt-2">
        <Button fullWidth variant="secondary" onClick={handleLogout}>
          {copy.settings.signOutBtn}
        </Button>
        <Button fullWidth variant="danger" onClick={handleDeleteAccount}>
          {copy.settings.deleteAccountBtn}
        </Button>
      </div>

      <BottomNav />
    </main>
  );
}
