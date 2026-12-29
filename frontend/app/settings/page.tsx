"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import { apiFetch, ApiError, EQUIPMENT_OPTIONS, redirectIfAdultRequired, type UserData } from "@/lib/api";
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
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackErr, setFeedbackErr] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("gb_theme_v1");
      if (saved === "light") setTheme("light");
    } catch {
      // ignore storage errors
    }
  }, []);

  function applyTheme(next: "dark" | "light") {
    setTheme(next);
    try {
      window.localStorage.setItem("gb_theme_v1", next);
    } catch {
      // ignore storage errors
    }
    if (typeof document !== "undefined") {
      if (next === "light") {
        document.documentElement.setAttribute("data-theme", "light");
        document.documentElement.style.colorScheme = "light";
      } else {
        document.documentElement.removeAttribute("data-theme");
        document.documentElement.style.colorScheme = "dark";
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute("content", next === "light" ? "#F4F6F8" : "#1F2937");
      }
    }
  }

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
          callSettings: {
            inAppRemindersEnabled: boolean;
          };
        }>("/api/reminders")
          .then((r) => {
            setInAppRemindersEnabled(r.callSettings.inAppRemindersEnabled);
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
        <p className="text-[14px] font-semibold text-primary">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.settings.heading}</h1>
        {user ? <p className="text-[14px] text-muted">{user.email}</p> : null}
      </header>

      {message ? <Alert variant="success">{message}</Alert> : null}
      {error ? <Alert variant="danger">{error}</Alert> : null}

      {user?.isDemo ? (
        <Card className="border-border space-y-2">
          <p className="text-[14px] font-semibold text-primary">Demo account</p>
          <p className="text-[13px] text-muted">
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
        <p className="text-[16px] font-semibold">{copy.settings.appearance}</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={copy.settings.appearance}>
          <Button
            variant={theme === "dark" ? "primary" : "secondary"}
            aria-pressed={theme === "dark"}
            onClick={() => applyTheme("dark")}
          >
            {copy.settings.darkMode}
          </Button>
          <Button
            variant={theme === "light" ? "primary" : "secondary"}
            aria-pressed={theme === "light"}
            onClick={() => applyTheme("light")}
          >
            {copy.settings.lightMode}
          </Button>
        </div>
      </Card>

      <Card className="space-y-3">
        <label className="block space-y-1.5">
          <span className="text-[14px] text-muted">Goal</span>
          <select
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3 text-[16px]"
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
          <span className="text-[14px] text-muted">Language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3 text-[16px]"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
                {opt.voiceSafetyVerified ? " (Voice + Safety)" : opt.bulbulSupported ? " (Speak + Text)" : " (Text only)"}
              </option>
            ))}
          </select>
          {!getLanguageOption(language).voiceSafetyVerified ? (
            <span className="block text-[12px] text-muted">
              Voice safety is unavailable in this language yet — a visible Stop button is shown during workouts.
            </span>
          ) : null}
        </label>

        <label className="block space-y-1.5">
          <span className="text-[14px] text-muted">Diet preference</span>
          <select
            value={dietPref}
            onChange={(e) => setDietPref(e.target.value)}
            className="w-full min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3 text-[16px]"
          >
            <option value="any">No preference</option>
            <option value="veg">Vegetarian</option>
            <option value="eggetarian">Eggetarian</option>
            <option value="non_veg">Non-Vegetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </label>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3">
          <span className="text-[14px]">Beginner mode</span>
          <input
            type="checkbox"
            checked={beginnerMode}
            onChange={(e) => setBeginnerMode(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
        </label>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3">
          <span className="text-[14px]">Hide calorie numbers</span>
          <input
            type="checkbox"
            checked={hideCalories}
            onChange={(e) => setHideCalories(e.target.checked)}
            className="h-5 w-5 accent-primary"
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
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-bg-deep text-foreground"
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
            className="text-[12px] text-primary underline"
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
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-bg-deep text-foreground"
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
        <p className="text-[12px] text-muted">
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
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-bg-deep text-muted"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-[13px] text-muted">Preferred time</span>
            <input
              type="time"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3 text-[16px]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] text-muted">Time zone</span>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3 text-[15px]"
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
        <p className="text-[16px] font-semibold">Missed-workout reminders</p>

        <label className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-border bg-bg-deep px-3">
          <span className="text-[14px]">In-app missed-workout reminders</span>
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
            className="h-5 w-5 accent-primary"
          />
        </label>

        <div
          aria-disabled="true"
          className="flex items-center justify-between min-h-[48px] rounded-[12px] border border-border bg-bg-deep/60 px-3 py-2 opacity-50 pointer-events-none select-none cursor-not-allowed"
        >
          <div>
            <span className="block text-[14px] text-muted">
              Phone call reminders: coming soon in a paid plan.
            </span>
          </div>
          <input
            type="checkbox"
            checked={false}
            disabled
            tabIndex={-1}
            readOnly
            aria-disabled="true"
            className="h-5 w-5"
          />
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">Physio note upload (Document AI)</p>
        <p className="text-[12px] text-muted">
          Files are processed in memory and never stored. Only movements you confirm are added as restrictions in the workout planner.
        </p>
        <label className="flex items-start gap-2.5 text-[13px]">
          <input
            type="checkbox"
            checked={physioConsent}
            onChange={(e) => setPhysioConsent(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-primary"
          />
          <span>I consent to sending this file to Sarvam Document AI to extract movements to avoid (not stored).</span>
        </label>
        <label className="inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[12px] border border-dashed border-primary bg-bg-deep px-3 text-[13px] font-semibold text-primary">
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
                  if (redirectIfAdultRequired(res.status, data)) return;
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
        {physioNote ? <p className="text-[12px] text-muted">{physioNote}</p> : null}
        {physioCandidates.length > 0 ? (
          <div className="space-y-2 rounded-[12px] border border-border bg-bg-deep p-3">
            <p className="text-[12px] font-semibold text-foreground">Confirm extracted restrictions:</p>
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
                className="w-full min-h-[48px] rounded-[8px] border border-border bg-surface px-2 text-[13px]"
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
                className="flex items-center justify-between gap-2 rounded-[8px] border border-border bg-bg-deep px-2.5 py-1.5"
              >
                <span>
                  Avoid: {r.movementToAvoid}
                  {r.area ? ` (${r.area})` : ""}
                </span>
                <button
                  type="button"
                  className="text-[11px] text-danger underline"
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

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="beta-feedback" className="text-[16px] font-semibold">
            Send feedback
          </label>
          <span className="text-[12px] text-muted tabular-nums">
            {feedbackText.length}/500
          </span>
        </div>
        {user?.isDemo ? (
          <p className="text-[13px] text-muted">
            Demo accounts cannot submit feedback. Sign in with a personal account to share suggestions.
          </p>
        ) : (
          <>
            <textarea
              id="beta-feedback"
              rows={3}
              maxLength={500}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Report a bug or suggest an improvement (max 500 chars)"
              className="w-full rounded-[12px] border border-border bg-bg-deep p-3 text-[15px] text-foreground placeholder:text-subtle focus:border-primary focus:outline-none"
            />
            {feedbackMsg ? <Alert variant="success">{feedbackMsg}</Alert> : null}
            {feedbackErr ? <Alert variant="danger">{feedbackErr}</Alert> : null}
            <Button
              variant="secondary"
              fullWidth
              disabled={feedbackBusy || !feedbackText.trim()}
              onClick={async () => {
                setFeedbackMsg(null);
                setFeedbackErr(null);
                setFeedbackBusy(true);
                try {
                  await apiFetch("/api/feedback", {
                    method: "POST",
                    body: JSON.stringify({ text: feedbackText.trim() }),
                  });
                  setFeedbackText("");
                  setFeedbackMsg("Thanks — your feedback was saved.");
                } catch (err) {
                  setFeedbackErr(
                    err instanceof ApiError ? err.message : "Could not send feedback right now."
                  );
                } finally {
                  setFeedbackBusy(false);
                }
              }}
            >
              {feedbackBusy ? "Sending..." : "Send feedback"}
            </Button>
          </>
        )}
      </Card>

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
