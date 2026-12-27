"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { MicButton } from "@/components/MicButton";
import { SafetyStopOverlay } from "@/components/SafetyStopOverlay";
import { BottomNav } from "@/components/BottomNav";
import { apiFetch, ApiError, EQUIPMENT_OPTIONS, type ConsistencySummary, type UserData, type WorkoutPlan, type WorkoutRecord } from "@/lib/api";
import { checkSafety, type SafetyResult } from "@/lib/safety/rules";
import { saveLocalActiveWorkout, loadLocalActiveWorkout } from "@/lib/offline/storage";
import { getLanguageOption, getReviewedSafetyCopy, LANGUAGE_OPTIONS } from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";

const TIME_OPTIONS = [10, 20, 30, 45, 60];

interface VoiceStartDraft {
  transcript: string;
  mode: "gym" | "home";
  minutesAvailable: number;
  equipment: string[];
  painNote: string;
}

export default function TodayPage() {
  const router = useRouter();
  const { language, setLanguage, copy } = useLanguage();
  const [user, setUser] = useState<UserData | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [mode, setMode] = useState<"gym" | "home">("gym");
  const [minutes, setMinutes] = useState(20);
  const [painNote, setPainNote] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [safetyStop, setSafetyStop] = useState<SafetyResult | null>(null);
  const [resumable, setResumable] = useState<WorkoutRecord | null>(null);
  const [voiceStartInput, setVoiceStartInput] = useState("");
  const [voiceDraft, setVoiceDraft] = useState<VoiceStartDraft | null>(null);
  const [builtPlanPreview, setBuiltPlanPreview] = useState<WorkoutPlan | null>(null);
  const [consistency, setConsistency] = useState<ConsistencySummary | null>(null);
  const [inAppReminders, setInAppReminders] = useState<
    { _id: string; message: string; missedDateKey: string }[]
  >([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: UserData }>("/api/me")
      .then((res) => {
        if (!active) return;
        setUser(res.user);
        setMode(res.user.profile?.mode === "home" ? "home" : "gym");
        if (res.user.profile?.language) {
          setLanguage(res.user.profile.language, false);
        }
        setAuthChecked(true);
        apiFetch<ConsistencySummary>("/api/consistency")
          .then((c) => {
            if (active) setConsistency(c);
          })
          .catch(() => {});
        apiFetch<{ activeInAppReminders: { _id: string; message: string; missedDateKey: string }[] }>(
          "/api/reminders"
        )
          .then((r) => {
            if (active && Array.isArray(r.activeInAppReminders)) {
              setInAppReminders(r.activeInAppReminders);
            }
          })
          .catch(() => {});
        return apiFetch<{ workout: WorkoutRecord | null }>("/api/workouts/active")
          .then((wRes) => {
            if (!active) return;
            if (wRes.workout) {
              setResumable(wRes.workout);
              saveLocalActiveWorkout(wRes.workout);
            } else {
              setResumable(null);
              saveLocalActiveWorkout(null);
            }
          })
          .catch(() => {
            if (!active) return;
            const local = loadLocalActiveWorkout();
            if (local && (local.status === "active" || local.status === "paused")) {
              const lastTouched = new Date(local.updatedAt || local.createdAt).getTime();
              if (Date.now() - lastTouched < 12 * 60 * 60 * 1000) {
                setResumable(local);
              }
            }
          });
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setAuthChecked(true);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function handleResume() {
    if (!resumable) return;
    if (resumable.status === "paused") {
      try {
        const res = await apiFetch<{ workout: WorkoutRecord }>(`/api/workouts/${resumable._id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "active" }),
        });
        saveLocalActiveWorkout({ ...resumable, ...res.workout, sets: resumable.sets });
      } catch {
        saveLocalActiveWorkout({ ...resumable, status: "active" });
      }
    } else {
      saveLocalActiveWorkout(resumable);
    }
    router.push("/workout");
  }

  async function handleDiscard() {
    if (!resumable) return;
    try {
      await apiFetch(`/api/workouts/${resumable._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "abandoned" }),
      });
    } catch {
      // Clear local reference even if offline
    }
    saveLocalActiveWorkout(null);
    setResumable(null);
  }

  function handlePainTextChange(val: string) {
    setPainNote(val);
    const local = checkSafety(val);
    if (local.severity === "stop") {
      setSafetyStop(local);
    }
  }

  async function handleSwitchMode(nextMode: "gym" | "home") {
    setMode(nextMode);
    if (user) {
      setUser({ ...user, profile: { ...user.profile, mode: nextMode } });
    }
    try {
      await apiFetch("/api/me", {
        method: "PUT",
        body: JSON.stringify({ mode: nextMode }),
      });
    } catch {
      // Keep local choice even if offline
    }
  }

  async function handleVoiceStartText(rawText: string) {
    const text = rawText.trim();
    if (!text) return;
    setNotice(null);
    setVoiceStartInput(text);

    // Offline safety check first
    const local = checkSafety(text);
    if (local.severity === "stop") {
      setSafetyStop(local);
      return;
    }

    try {
      const res = await apiFetch<{
        safety: SafetyResult;
        extracted: {
          mode: "gym" | "home" | null;
          minutesAvailable: number | null;
          equipment: string[] | null;
          painNote: string;
        } | null;
      }>("/api/voice/start", {
        method: "POST",
        body: JSON.stringify({ transcript: text }),
      });

      if (res.safety?.severity === "stop" || !res.extracted) {
        setSafetyStop(res.safety);
        return;
      }

      const fallbackMode = res.extracted.mode || mode;
      const fallbackEq =
        res.extracted.equipment ||
        (fallbackMode === "home"
          ? user?.profile?.homeEquipment || ["bodyweight"]
          : user?.profile?.equipment || ["bodyweight"]);

      setVoiceDraft({
        transcript: text,
        mode: fallbackMode,
        minutesAvailable: res.extracted.minutesAvailable || minutes,
        equipment: fallbackEq,
        painNote: res.extracted.painNote || "",
      });
    } catch {
      setNotice("Voice extraction unreachable. Please pick options below and tap Build plan.");
    }
  }

  async function speakPlanSummary(plan: WorkoutPlan) {
    const langOpt = getLanguageOption(language);
    if (!langOpt.bulbulSupported || !langOpt.ttsCode) return;
    const text = plan.speechText || plan.coachNote;
    if (!text) return;
    try {
      const tts = await apiFetch<{ audios?: string[]; textOnly?: boolean }>("/api/tts", {
        method: "POST",
        body: JSON.stringify({ text, languageCode: langOpt.ttsCode }),
      });
      const b64 = tts?.audios?.[0];
      if (b64) {
        const audio = new Audio(`data:audio/wav;base64,${b64}`);
        await audio.play().catch(() => {});
      }
    } catch {
      // Non-blocking: plan is still displayed on screen
    }
  }

  async function handleMakePlan(override?: {
    mode: "gym" | "home";
    minutesAvailable: number;
    equipment: string[];
    painNote: string;
  }) {
    setNotice(null);

    const chosenMode = override?.mode ?? mode;
    const chosenMinutes = override?.minutesAvailable ?? minutes;
    const chosenPain = override?.painNote ?? painNote;

    // Offline safety check ALWAYS runs first before any network request.
    const localSafety = checkSafety(chosenPain);
    if (localSafety.severity === "stop") {
      setSafetyStop(localSafety);
      return;
    }

    const activeEquipment =
      override?.equipment ??
      (chosenMode === "home"
        ? (user?.profile?.homeEquipment || ["bodyweight"])
        : (user?.profile?.equipment || ["bodyweight"]));

    setLoading(true);
    try {
      const res = await apiFetch<{
        safety: SafetyResult;
        plan: WorkoutPlan | null;
        workout: WorkoutRecord | null;
      }>("/api/plan", {
        method: "POST",
        body: JSON.stringify({
          minutesAvailable: chosenMinutes,
          mode: chosenMode,
          equipment: activeEquipment,
          painNote: chosenPain,
          save: true,
        }),
      });

      if (res.safety?.severity === "stop") {
        setSafetyStop(res.safety);
        return;
      }

      if (res.workout && res.plan) {
        setVoiceDraft(null);
        saveLocalActiveWorkout(res.workout);
        setBuiltPlanPreview(res.plan);
        speakPlanSummary(res.plan);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setNotice(
        err instanceof ApiError && err.message
          ? err.message
          : "Could not reach the server. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!authChecked) {
    return (
      <main className="pt-12 text-center text-[#A7B0BE] text-[16px]">
        {copy.common.loading}
      </main>
    );
  }

  if (safetyStop) {
    return (
      <SafetyStopOverlay
        reason={safetyStop.reason}
        message={safetyStop.message}
        onEndSession={() => {
          setSafetyStop(null);
          setPainNote("");
          saveLocalActiveWorkout(null);
        }}
      />
    );
  }

  return (
    <main className="space-y-5">
      <header className="space-y-1 pt-2 flex items-start justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
          <h1 className="text-[28px] font-bold leading-tight">{copy.today.heading}</h1>
          <p className="text-[14px] text-[#A7B0BE]">
            {user
              ? `${copy.today.subtitlePrefix} ${user.email.split("@")[0]} — ${copy.today.subtitleDefault}`
              : copy.today.subtitleDefault}
          </p>
        </div>
        <select
          aria-label="Language"
          value={language}
          onChange={(e) => setLanguage(e.target.value, true)}
          className="min-h-[40px] max-w-[130px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[12px] text-[#F5F7FA]"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
      </header>

      {notice ? <Alert variant="warning">{notice}</Alert> : null}

      {user?.isDemo ? (
        <Card className="border-[#2C323D] bg-[#161A22] flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[13px] font-semibold text-[#B8F34A]">Demo account (10 AI req/min)</p>
            <p className="text-[12px] text-[#A7B0BE]">Includes sample Gym &amp; Home history.</p>
          </div>
          <Button
            variant="secondary"
            className="min-h-[48px]"
            onClick={async () => {
              try {
                const res = await apiFetch<{ user: UserData }>("/api/auth/demo/reset", { method: "POST" });
                setUser(res.user);
                setMode(res.user.profile.mode === "home" ? "home" : "gym");
                setBuiltPlanPreview(null);
                setVoiceDraft(null);
                saveLocalActiveWorkout(null);
                setResumable(null);
                setNotice("Demo data reset to sample Gym & Home history.");
              } catch (err) {
                setNotice(err instanceof ApiError ? err.message : "Could not reset demo right now.");
              }
            }}
          >
            Reset demo data
          </Button>
        </Card>
      ) : null}

      {inAppReminders.map((rem) => (
        <Alert key={rem._id} variant="info" title="Friendly check-in">
          <p className="mb-2">{rem.message}</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="primary"
              disabled={loading}
              onClick={() => {
                setMinutes(10);
                void handleMakePlan({
                  mode,
                  minutesAvailable: 10,
                  equipment:
                    mode === "home"
                      ? user?.profile?.homeEquipment || ["bodyweight"]
                      : user?.profile?.equipment || ["bodyweight"],
                  painNote: "",
                });
              }}
            >
              10-min easy start
            </Button>
            <Button
              variant="secondary"
              onClick={async () => {
                setInAppReminders((prev) => prev.filter((x) => x._id !== rem._id));
                await apiFetch(`/api/reminders/${rem._id}/dismiss`, { method: "POST" }).catch(
                  () => {}
                );
              }}
            >
              Dismiss
            </Button>
          </div>
        </Alert>
      ))}

      {consistency ? (
        <Card className="space-y-2 border-[#2C323D]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] font-semibold text-[#F5F7FA]">
              Weekly goal: {consistency.thisWeek.completed} / {consistency.thisWeek.goal} workouts
            </p>
            <span className="rounded bg-[#192413] border border-[#B8F34A]/50 px-2 py-0.5 text-[12px] font-semibold text-[#B8F34A]">
              {consistency.streakWorkouts}-workout streak
            </span>
          </div>
          <p className="text-[12px] text-[#A7B0BE]">
            Planned days: {consistency.schedule.workoutDays.map((d) => d.toUpperCase()).join(", ")} ·{" "}
            {consistency.schedule.preferredTime} ({consistency.schedule.timezone}) · Planned rest days don&apos;t break your streak.
          </p>
          {consistency.easierRestart.active ? (
            <Alert variant="info" title={consistency.easierRestart.headline || "Welcome back"}>
              <p className="mb-2">{consistency.easierRestart.message}</p>
              <Button
                fullWidth
                variant="secondary"
                disabled={loading}
                onClick={() => {
                  setMinutes(10);
                  void handleMakePlan({
                    mode,
                    minutesAvailable: 10,
                    equipment:
                      mode === "home"
                        ? user?.profile?.homeEquipment || ["bodyweight"]
                        : user?.profile?.equipment || ["bodyweight"],
                    painNote: "",
                  });
                }}
              >
                Start 10-min easy restart
              </Button>
            </Alert>
          ) : null}
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Link href="/diet">
          <Button fullWidth variant="secondary">
            Budget Diet Plan
          </Button>
        </Link>
        <Link href="/settings">
          <Button fullWidth variant="secondary">
            Schedule &amp; Gear
          </Button>
        </Link>
      </div>

      {builtPlanPreview ? (
        <Card className="border-[#B8F34A] space-y-3">
          <p className="text-[12px] font-bold uppercase text-[#B8F34A]">
            {builtPlanPreview.mode === "home" ? copy.common.home : copy.common.gym} · {builtPlanPreview.estimatedMinutes} MIN
          </p>
          <h2 className="text-[20px] font-bold">{builtPlanPreview.title}</h2>
          {builtPlanPreview.speechText ? (
            <p className="text-[14px] text-[#F5F7FA]">{builtPlanPreview.speechText}</p>
          ) : null}
          <ul className="list-disc pl-5 text-[13px] text-[#A7B0BE] space-y-0.5">
            {builtPlanPreview.exercises.map((ex, i) => (
              <li key={`${ex.exerciseId}-${i}`}>
                {ex.name} ({ex.sets} × {ex.repRange.min}–{ex.repRange.max})
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-2">
            {getLanguageOption(language).bulbulSupported ? (
              <Button variant="secondary" onClick={() => speakPlanSummary(builtPlanPreview)}>
                Read aloud
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setBuiltPlanPreview(null)}>
                {copy.common.close}
              </Button>
            )}
            <Button onClick={() => router.push("/workout")}>Start Workout</Button>
          </div>
        </Card>
      ) : null}

      <Card className="border-[#B8F34A]/60 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold uppercase text-[#B8F34A]">VOICE-FIRST START</p>
            <p className="text-[14px] text-[#F5F7FA]">
              Say gym or home, time, equipment, and any pain
            </p>
          </div>
          {getLanguageOption(language).voiceSafetyVerified ? (
            <MicButton
              label={copy.common.speak}
              languageCode={getLanguageOption(language).sttCode}
              onTranscript={(t) => handleVoiceStartText(t)}
              onFallbackMessage={(m) => setNotice(m)}
            />
          ) : null}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={voiceStartInput}
            onChange={(e) => setVoiceStartInput(e.target.value)}
            placeholder='e.g. "Home, 20 minutes, no equipment, mild shoulder pain"'
            className="flex-1 min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[14px]"
          />
          <Button
            variant="secondary"
            disabled={!voiceStartInput.trim()}
            onClick={() => handleVoiceStartText(voiceStartInput)}
          >
            Go
          </Button>
        </div>

        {voiceDraft ? (
          <div className="rounded-[12px] border border-[#B8F34A] bg-[#0F1115] p-3 space-y-3">
            <p className="text-[14px] font-bold text-[#B8F34A]">Confirm extracted workout</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={voiceDraft.mode === "gym" ? "primary" : "secondary"}
                onClick={() => setVoiceDraft({ ...voiceDraft, mode: "gym" })}
              >
                {copy.common.gym}
              </Button>
              <Button
                variant={voiceDraft.mode === "home" ? "primary" : "secondary"}
                onClick={() => setVoiceDraft({ ...voiceDraft, mode: "home" })}
              >
                {copy.common.home}
              </Button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Minutes</span>
              <input
                type="number"
                min="10"
                max="180"
                value={voiceDraft.minutesAvailable}
                onChange={(e) =>
                  setVoiceDraft({
                    ...voiceDraft,
                    minutesAvailable: Math.max(10, Math.min(180, Number(e.target.value) || 20)),
                  })
                }
                className="w-full min-h-[44px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[15px]"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_OPTIONS.map((opt) => {
                const active = voiceDraft.equipment.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (opt.id === "bodyweight") return;
                      const next = active
                        ? voiceDraft.equipment.filter((x) => x !== opt.id)
                        : [...voiceDraft.equipment, opt.id];
                      setVoiceDraft({ ...voiceDraft, equipment: next });
                    }}
                    className={`rounded-[8px] border px-2.5 py-1.5 text-[12px] font-medium ${
                      active
                        ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                        : "border-[#2C323D] bg-[#1A1E26] text-[#F5F7FA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Pain / discomfort note</span>
              <input
                type="text"
                value={voiceDraft.painNote}
                onChange={(e) => setVoiceDraft({ ...voiceDraft, painNote: e.target.value })}
                className="w-full min-h-[44px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[14px]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setVoiceDraft(null)}>
                {copy.common.cancel}
              </Button>
              <Button
                disabled={loading}
                onClick={() =>
                  handleMakePlan({
                    mode: voiceDraft.mode,
                    minutesAvailable: voiceDraft.minutesAvailable,
                    equipment: voiceDraft.equipment,
                    painNote: voiceDraft.painNote,
                  })
                }
              >
                {loading ? copy.today.buildingPlanBtn : "Confirm & Build"}
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      {resumable ? (
        <Card className="border-[#B8F34A] space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-bold uppercase text-[#B8F34A]">
                {copy.today.resumeTitle} ({resumable.status})
              </p>
              <h2 className="text-[18px] font-bold">
                {resumable.plan?.title || `${resumable.minutesAvailable}-min Workout`}
              </h2>
              <p className="text-[13px] text-[#A7B0BE]">
                {resumable.sets?.length || 0} sets saved · {resumable.plan?.exercises?.length || 0} exercises
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={handleDiscard}>
              {copy.today.discardBtn}
            </Button>
            <Button onClick={handleResume}>{copy.today.resumeBtn}</Button>
          </div>
        </Card>
      ) : null}

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[16px] font-semibold">{copy.today.whereTraining}</p>
          <Link href="/scan" className="text-[13px] text-[#B8F34A] underline">
            {copy.today.scanEditGear}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant={mode === "gym" ? "primary" : "secondary"}
            onClick={() => handleSwitchMode("gym")}
          >
            {copy.common.gym}
          </Button>
          <Button
            variant={mode === "home" ? "primary" : "secondary"}
            onClick={() => handleSwitchMode("home")}
          >
            {copy.common.home}
          </Button>
        </div>
        <p className="text-[13px] text-[#A7B0BE]">
          {mode === "home"
            ? `${copy.today.homeGearLabel}: ${(user?.profile?.homeEquipment || ["bodyweight"]).join(", ")}`
            : `${copy.today.gymGearLabel}: ${(user?.profile?.equipment || ["bodyweight"]).join(", ")}`}
        </p>
      </Card>

      <Card className="space-y-3">
        <p className="text-[16px] font-semibold">{copy.today.howMuchTime}</p>
        <div className="grid grid-cols-5 gap-2">
          {TIME_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setMinutes(t)}
              className={`min-h-[48px] rounded-[12px] border text-[14px] font-semibold transition ${
                minutes === t
                  ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                  : "border-[#2C323D] bg-[#0F1115] text-[#F5F7FA]"
              }`}
            >
              {t}m
            </button>
          ))}
        </div>
        <p className="text-[14px] text-[#A7B0BE]">
          {copy.today.timeHelper}
        </p>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[16px] font-semibold">{copy.today.anyPain}</p>
          {getLanguageOption(language).voiceSafetyVerified ? (
            <MicButton
              label={copy.common.speak}
              languageCode={getLanguageOption(language).sttCode}
              onTranscript={(t) => handlePainTextChange(t)}
              onFallbackMessage={(m) => setNotice(m)}
            />
          ) : (
            <Button
              variant="danger"
              className="text-[13px] px-3"
              onClick={() =>
                setSafetyStop({
                  severity: "stop",
                  reason: "Manual safety stop",
                  matchedRule: "manual",
                  affectedAreas: [],
                  hideCalories: false,
                  seekMedicalHelp: true,
                  message: getReviewedSafetyCopy(language).stopBody,
                })
              }
            >
              {copy.common.stop}
            </Button>
          )}
        </div>
        {!getLanguageOption(language).voiceSafetyVerified ? (
          <Alert variant="warning">
            {getReviewedSafetyCopy(language).voiceSafetyUnavailable}
          </Alert>
        ) : null}
        <input
          type="text"
          value={painNote}
          onChange={(e) => handlePainTextChange(e.target.value)}
          placeholder={copy.today.painPlaceholder}
          className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px] text-[#F5F7FA] focus:border-[#B8F34A] focus:outline-none"
        />
        <p className="text-[12px] text-[#A7B0BE]">
          {copy.today.offlineSafetyNote}
        </p>
      </Card>

      <Button fullWidth disabled={loading} onClick={() => handleMakePlan()}>
        {loading ? copy.today.buildingPlanBtn : `${copy.today.buildPlanBtn} (${minutes}m)`}
      </Button>

      <Button
        variant="secondary"
        fullWidth
        onClick={() => router.push("/workout")}
      >
        {copy.today.openActiveBtn}
      </Button>

      <BottomNav />
    </main>
  );
}
