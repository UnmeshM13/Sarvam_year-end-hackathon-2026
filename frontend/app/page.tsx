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
import { apiFetch, ApiError, type UserData, type WorkoutPlan, type WorkoutRecord } from "@/lib/api";
import { checkSafety, type SafetyResult } from "@/lib/safety/rules";
import { saveLocalActiveWorkout, loadLocalActiveWorkout } from "@/lib/offline/storage";
import { getLanguageOption, getReviewedSafetyCopy, LANGUAGE_OPTIONS } from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";

const TIME_OPTIONS = [10, 20, 30, 45, 60];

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

  async function handleMakePlan() {
    setNotice(null);

    // Offline safety check ALWAYS runs first before any network request.
    const localSafety = checkSafety(painNote);
    if (localSafety.severity === "stop") {
      setSafetyStop(localSafety);
      return;
    }

    const activeEquipment =
      mode === "home"
        ? (user?.profile?.homeEquipment || ["bodyweight"])
        : (user?.profile?.equipment || ["bodyweight"]);

    setLoading(true);
    try {
      const res = await apiFetch<{
        safety: SafetyResult;
        plan: WorkoutPlan | null;
        workout: WorkoutRecord | null;
      }>("/api/plan", {
        method: "POST",
        body: JSON.stringify({
          minutesAvailable: minutes,
          mode,
          equipment: activeEquipment,
          painNote,
          save: true,
        }),
      });

      if (res.safety?.severity === "stop") {
        setSafetyStop(res.safety);
        return;
      }

      if (res.workout) {
        saveLocalActiveWorkout(res.workout);
        router.push("/workout");
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push("/login");
        return;
      }
      setNotice("Could not reach the server. Check your connection and try again.");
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

      <Button fullWidth disabled={loading} onClick={handleMakePlan}>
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
