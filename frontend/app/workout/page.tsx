"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { Timer } from "@/components/Timer";
import { SetRow } from "@/components/SetRow";
import { MicButton } from "@/components/MicButton";
import { SafetyStopOverlay } from "@/components/SafetyStopOverlay";
import { BottomNav } from "@/components/BottomNav";
import {
  apiFetch,
  ApiError,
  redirectIfAdultRequired,
  type PlanExercise,
  type SetLogItem,
  type UserData,
  type WorkoutRecord,
} from "@/lib/api";
import { checkSafety, type SafetyResult } from "@/lib/safety/rules";
import { loadLocalActiveWorkout, saveLocalActiveWorkout } from "@/lib/offline/storage";
import { getLanguageOption, getReviewedSafetyCopy } from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";

interface PendingSet {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  rir?: number;
  rpe?: number;
  ambiguous?: boolean;
  sourceLabel?: string;
  clientEventId: string;
}

interface PendingCorrection {
  setId?: string;
  clientEventId: string;
  exerciseId: string;
  setNo: number;
  oldWeightKg: number;
  oldReps: number;
  newWeightKg: number;
  newReps: number;
  ambiguous?: boolean;
  sourceLabel?: string;
}

function makeClientEventId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function dedupeSetsByEventId(list: SetLogItem[]): SetLogItem[] {
  const seen = new Set<string>();
  const out: SetLogItem[] = [];
  for (const item of list) {
    const key = item.clientEventId || item._id || `${item.exerciseId}-${item.setNo}-${out.length}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

interface SwapOption {
  exerciseId: string;
  name: string;
  equipment: string[];
  muscles: string[];
  movement: string;
  compound: boolean;
  restSeconds: number;
  cues: string[];
}

export default function WorkoutPage() {
  const router = useRouter();
  const [workout, setWorkout] = useState<WorkoutRecord | null>(null);
  const [sets, setSets] = useState<SetLogItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [weightInput, setWeightInput] = useState("20");
  const [repsInput, setRepsInput] = useState("10");
  const [rirInput, setRirInput] = useState("");
  const [rpeInput, setRpeInput] = useState("");
  const [effortPromptedIds, setEffortPromptedIds] = useState<string[]>([]);
  const [voiceText, setVoiceText] = useState("");
  const [pendingSet, setPendingSet] = useState<PendingSet | null>(null);
  const [pendingCorrection, setPendingCorrection] = useState<PendingCorrection | null>(null);
  const [savingSet, setSavingSet] = useState(false);
  const [setSaveError, setSetSaveError] = useState<string | null>(null);
  const [swaps, setSwaps] = useState<SwapOption[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [safetyStop, setSafetyStop] = useState<SafetyResult | null>(null);
  const [restEndsAt, setRestEndsAt] = useState<string | null>(null);
  const { language: userLanguage, setLanguage: setGlobalLanguage, copy } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [demoManifest, setDemoManifest] = useState<Record<string, Record<string, string>>>({});
  const [journalText, setJournalText] = useState("");
  const [journalRaw, setJournalRaw] = useState("");
  const [journalBusy, setJournalBusy] = useState(false);
  const [journalMsg, setJournalMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/demos/manifest.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data === "object") setDemoManifest(data);
      })
      .catch(() => {});
  }, []);

  function restorePosition(w: WorkoutRecord) {
    const list = w.plan?.exercises || [];
    if (w.currentExerciseId) {
      const idx = list.findIndex((e) => e.exerciseId === w.currentExerciseId);
      if (idx >= 0) {
        setSelectedIdx(idx);
      }
    } else if (
      typeof w.exerciseState?.selectedIdx === "number" &&
      w.exerciseState.selectedIdx >= 0 &&
      w.exerciseState.selectedIdx < list.length
    ) {
      setSelectedIdx(w.exerciseState.selectedIdx);
    }
    if (Array.isArray(w.exerciseState?.effortPromptedIds)) {
      setEffortPromptedIds(w.exerciseState.effortPromptedIds);
    }
  }

  useEffect(() => {
    const local = loadLocalActiveWorkout();
    if (local) {
      setWorkout(local);
      setSets(dedupeSetsByEventId(local.sets || []));
      setRestEndsAt(local.restEndsAt || null);
      restorePosition(local);
      setLoading(false);
    }

    apiFetch<{ user: UserData }>("/api/me")
      .then((res) => {
        if (res.user?.profile?.language) {
          setGlobalLanguage(res.user.profile.language, false);
        }
      })
      .catch(() => {});

    apiFetch<{ workout: WorkoutRecord | null }>("/api/workouts/active")
      .then((res) => {
        if (res.workout) {
          const active = res.workout;
          setWorkout(active);
          setSets(dedupeSetsByEventId(active.sets || []));
          setRestEndsAt(active.restEndsAt || null);
          restorePosition(active);
          saveLocalActiveWorkout(active);
        } else if (!local) {
          setWorkout(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setLoading(false);
      });
  }, [router]);

  async function persistPosition(nextIdx: number, nextPrompted?: string[]) {
    if (!workout) return;
    const exId = workout.plan?.exercises?.[nextIdx]?.exerciseId || null;
    const nextState = {
      ...(workout.exerciseState || {}),
      selectedIdx: nextIdx,
      effortPromptedIds: nextPrompted ?? effortPromptedIds,
    };
    const updated: WorkoutRecord = {
      ...workout,
      currentExerciseId: exId,
      exerciseState: nextState,
      sets,
      restEndsAt,
    };
    setWorkout(updated);
    saveLocalActiveWorkout(updated);
    try {
      await apiFetch(`/api/workouts/${workout._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          currentExerciseId: exId,
          exerciseState: nextState,
        }),
      });
    } catch {
      // Saved locally so refresh still restores position
    }
  }

  async function handlePauseWorkout() {
    if (!workout) return;
    try {
      await apiFetch(`/api/workouts/${workout._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "paused",
          currentExerciseId: currentExercise?.exerciseId || null,
          exerciseState: {
            ...(workout.exerciseState || {}),
            selectedIdx,
            effortPromptedIds,
          },
          restEndsAt,
        }),
      });
    } catch {
      // Keep local snapshot
    }
    saveLocalActiveWorkout({
      ...workout,
      status: "paused",
      currentExerciseId: currentExercise?.exerciseId || null,
      exerciseState: {
        ...(workout.exerciseState || {}),
        selectedIdx,
        effortPromptedIds,
      },
      restEndsAt,
      sets,
    });
    router.push("/");
  }

  const exercises: PlanExercise[] = workout?.plan?.exercises || [];
  const currentExercise = exercises[selectedIdx] || null;
  const exerciseSets = currentExercise
    ? sets.filter((s) => s.exerciseId === currentExercise.exerciseId)
    : [];
  const shouldAskEffort = Boolean(
    currentExercise &&
      !effortPromptedIds.includes(currentExercise.exerciseId) &&
      !exerciseSets.some((s) => s.rir !== undefined || s.rpe !== undefined)
  );

  // Sync suggested weight when switching exercises (user may always change it)
  useEffect(() => {
    if (!currentExercise) return;
    const isBodyweightOnly = currentExercise.equipment.every(
      (eq) => eq === "bodyweight" || eq === "bench"
    );
    if (
      typeof currentExercise.suggestedWeightKg === "number" &&
      Number.isFinite(currentExercise.suggestedWeightKg) &&
      currentExercise.suggestedWeightKg > 0
    ) {
      setWeightInput(String(currentExercise.suggestedWeightKg));
    } else if (isBodyweightOnly) {
      setWeightInput("0");
    } else {
      setWeightInput("10");
    }
    setRepsInput(String(currentExercise.repRange.min || 10));
    setRirInput("");
    setRpeInput("");
  }, [currentExercise?.exerciseId, currentExercise?.suggestedWeightKg]);

  async function triggerSafetyStop(result: SafetyResult) {
    setSafetyStop(result);
    if (workout) {
      try {
        await apiFetch(`/api/workouts/${workout._id}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "stopped", stoppedReason: result.reason }),
        });
      } catch {
        // Safety stop still shows immediately offline
      }
      saveLocalActiveWorkout(null);
    }
  }

  async function handleStartRest(seconds: number) {
    const endIso = new Date(Date.now() + seconds * 1000).toISOString();
    setRestEndsAt(endIso);
    if (workout) {
      try {
        await apiFetch(`/api/workouts/${workout._id}`, {
          method: "PATCH",
          body: JSON.stringify({ restEndsAt: endIso }),
        });
      } catch {
        // Timer still runs locally offline
      }
    }
  }

  async function handleSkipRest() {
    setRestEndsAt(null);
    if (workout) {
      try {
        await apiFetch(`/api/workouts/${workout._id}`, {
          method: "PATCH",
          body: JSON.stringify({ restEndsAt: null }),
        });
      } catch {
        // Ignore offline
      }
    }
  }

  function queueManualSet() {
    if (!currentExercise) return;
    const weightKg = Math.max(0, Number(weightInput) || 0);
    const reps = Math.max(1, Math.round(Number(repsInput) || 1));
    const rir =
      rirInput.trim() === ""
        ? undefined
        : Math.max(0, Math.min(10, Math.round(Number(rirInput))));
    const rpe =
      rpeInput.trim() === ""
        ? undefined
        : Math.max(1, Math.min(10, Number(rpeInput)));
    setPendingSet({
      exerciseId: currentExercise.exerciseId,
      exerciseName: currentExercise.name,
      weightKg,
      reps,
      rir,
      rpe,
      sourceLabel: "Manual entry",
      clientEventId: makeClientEventId(),
    });
  }

  async function handleCommandText(text: string) {
    setNotice(null);
    setVoiceText(text);

    // Offline safety check first
    const localSafety = checkSafety(text);
    if (localSafety.severity === "stop") {
      await triggerSafetyStop(localSafety);
      return;
    }

    try {
      const intent = await apiFetch<{
        intent: string;
        weightKg?: number | null;
        reps?: number | null;
        rir?: number;
        rpe?: number;
        equipment?: string | null;
        ambiguous?: boolean;
        message?: string;
        safety?: SafetyResult;
      }>("/api/intent", {
        method: "POST",
        body: JSON.stringify({ transcript: text, language: userLanguage }),
      });

      if (intent.intent === "safety_stop" && intent.safety) {
        await triggerSafetyStop(intent.safety);
        return;
      }

      if (intent.intent === "voice_safety_unavailable") {
        setNotice(
          intent.message || getReviewedSafetyCopy(userLanguage).voiceSafetyUnavailable
        );
        return;
      }

      if (intent.intent === "report_discomfort" && intent.safety) {
        const msg =
          intent.safety.message ||
          "Mild discomfort noted. We will suggest gentler alternatives — stop immediately if it turns sharp.";
        setNotice(msg);
        await handleOpenSwaps(undefined, text);
        return;
      }

      if (intent.intent === "blocked_override") {
        setNotice(intent.message || "Safety stops cannot be lifted by voice command.");
        return;
      }

      if (intent.intent === "correct_last_set") {
        const lastSet = sets[sets.length - 1];
        if (!lastSet) {
          setNotice("No saved set to correct yet. Log a set first.");
          return;
        }
        setPendingSet(null);
        setPendingCorrection({
          setId: lastSet._id,
          clientEventId: lastSet.clientEventId,
          exerciseId: lastSet.exerciseId,
          setNo: lastSet.setNo,
          oldWeightKg: lastSet.weightKg,
          oldReps: lastSet.reps ?? 0,
          newWeightKg:
            typeof intent.weightKg === "number" ? intent.weightKg : lastSet.weightKg,
          newReps: typeof intent.reps === "number" ? intent.reps : (lastSet.reps ?? 1),
          ambiguous: intent.ambiguous,
          sourceLabel: `"${text}"`,
        });
        return;
      }

      if (intent.intent === "log_set" && currentExercise) {
        setPendingCorrection(null);
        const missingReps = typeof intent.reps !== "number" || intent.reps < 1;
        setPendingSet({
          exerciseId: currentExercise.exerciseId,
          exerciseName: currentExercise.name,
          weightKg: intent.weightKg ?? 0,
          reps: missingReps ? (currentExercise.repRange.min || 10) : intent.reps!,
          rir: intent.rir,
          rpe: intent.rpe,
          ambiguous: Boolean(intent.ambiguous || missingReps),
          sourceLabel: `"${text}"`,
          clientEventId: makeClientEventId(),
        });
        return;
      }

      if (intent.intent === "equipment_busy") {
        await handleOpenSwaps(intent.equipment || undefined);
        return;
      }

      if (intent.intent === "start_timer" && currentExercise) {
        await handleStartRest(currentExercise.restSeconds);
        return;
      }

      if (intent.intent === "skip_timer") {
        await handleSkipRest();
        return;
      }

      setNotice(`Heard "${text}". Please confirm or type weight & reps below.`);
    } catch {
      if (localSafety.severity === "modify") {
        setNotice(
          localSafety.message ||
            "Mild discomfort noted. Avoid or lighten exercises stressing that area — stop immediately if it turns sharp."
        );
        return;
      }
      setNotice("Voice intent service offline. Use manual set logging below.");
    }
  }

  async function confirmAndSaveSet() {
    if (!pendingSet || !workout || savingSet) return;
    setSavingSet(true);
    setSetSaveError(null);
    const setNo =
      sets.filter((s) => s.exerciseId === pendingSet.exerciseId).length + 1;

    // Stable clientEventId ensures retries / double-taps never create duplicates
    const payload = {
      exerciseId: pendingSet.exerciseId,
      setNo,
      weightKg: pendingSet.weightKg,
      reps: pendingSet.reps,
      rir: pendingSet.rir,
      rpe: pendingSet.rpe,
      clientEventId: pendingSet.clientEventId,
    };

    try {
      const res = await apiFetch<{ set: SetLogItem }>(`/api/workouts/${workout._id}/sets`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const updated = dedupeSetsByEventId([...sets, res.set]);
      setSets(updated);
      const nextPrompted = effortPromptedIds.includes(pendingSet.exerciseId)
        ? effortPromptedIds
        : [...effortPromptedIds, pendingSet.exerciseId];
      setEffortPromptedIds(nextPrompted);
      saveLocalActiveWorkout({
        ...workout,
        sets: updated,
        exerciseState: { ...(workout.exerciseState || {}), selectedIdx, effortPromptedIds: nextPrompted },
      });
      setPendingSet(null);
      setSetSaveError(null);
      setVoiceText("");
      setRirInput("");
      setRpeInput("");
      if (currentExercise) {
        handleStartRest(currentExercise.restSeconds);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError && err.message
          ? `${err.message} Tap Retry Save safely (no duplicate).`
          : "Could not save set to server. Tap Retry Save safely (no duplicate).";
      setSetSaveError(msg);
      setNotice(msg);
    } finally {
      setSavingSet(false);
    }
  }

  async function confirmAndApplyCorrection() {
    if (!pendingCorrection || !workout || savingSet) return;
    if (!pendingCorrection.setId) {
      setNotice("Cannot update this set until it has a server ID.");
      setPendingCorrection(null);
      return;
    }
    setSavingSet(true);
    setSetSaveError(null);
    try {
      const res = await apiFetch<{ set: SetLogItem }>(
        `/api/workouts/${workout._id}/sets/${pendingCorrection.setId}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            weightKg: pendingCorrection.newWeightKg,
            reps: pendingCorrection.newReps,
          }),
        }
      );
      const updated = sets.map((s) =>
        s._id === pendingCorrection.setId || s.clientEventId === pendingCorrection.clientEventId
          ? { ...s, ...res.set }
          : s
      );
      setSets(updated);
      saveLocalActiveWorkout({ ...workout, sets: updated });
      setPendingCorrection(null);
      setSetSaveError(null);
      setVoiceText("");
      setNotice(`Updated Set ${pendingCorrection.setNo}.`);
    } catch (err) {
      const msg =
        err instanceof ApiError && err.message
          ? `${err.message} Tap Confirm & Apply to retry.`
          : "Could not update set. Tap Confirm & Apply to retry.";
      setSetSaveError(msg);
      setNotice(msg);
    } finally {
      setSavingSet(false);
    }
  }

  async function handleOpenSwaps(busyEq?: string, painNote?: string) {
    if (!currentExercise || !workout) return;
    try {
      const res = await apiFetch<{ swaps: SwapOption[]; safety: SafetyResult }>(
        `/api/workouts/${workout._id}/swaps`,
        {
          method: "POST",
          body: JSON.stringify({
            exerciseId: currentExercise.exerciseId,
            unavailableEquipment: busyEq ? [busyEq] : undefined,
            painNote: painNote || undefined,
          }),
        }
      );
      if (res.safety?.severity === "stop") {
        await triggerSafetyStop(res.safety);
        return;
      }
      setSwaps(res.swaps);
    } catch {
      setNotice("Could not fetch swaps right now.");
    }
  }

  async function applySwap(opt: SwapOption) {
    if (!workout || !workout.plan || !currentExercise) return;
    setNotice(null);
    try {
      const res = await apiFetch<{ safety?: SafetyResult; workout: WorkoutRecord }>(
        `/api/workouts/${workout._id}/swaps/apply`,
        {
          method: "POST",
          body: JSON.stringify({
            fromExerciseId: currentExercise.exerciseId,
            toExerciseId: opt.exerciseId,
          }),
        }
      );
      if (res.safety?.severity === "stop") {
        await triggerSafetyStop(res.safety);
        return;
      }
      const nextWorkout: WorkoutRecord = {
        ...res.workout,
        sets,
      };
      setWorkout(nextWorkout);
      saveLocalActiveWorkout(nextWorkout);
      setSwaps(null);
    } catch (err) {
      setNotice(
        err instanceof ApiError && err.message
          ? err.message
          : "Could not save exercise swap. Please try again."
      );
    }
  }

  async function handleFinishWorkout() {
    if (!workout || savingSet) return;
    if (pendingSet) {
      setNotice("Confirm or cancel your pending set before finishing the workout.");
      return;
    }
    try {
      const res = await apiFetch<{ discarded?: boolean; message?: string }>(
        `/api/workouts/${workout._id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: "done" }),
        }
      );
      saveLocalActiveWorkout(null);
      if (res?.discarded) {
        router.push("/history?notice=empty_discarded");
        return;
      }
      router.push("/history");
    } catch (err) {
      setNotice(
        err instanceof ApiError && err.message
          ? err.message
          : "Could not finish workout right now. Please try again."
      );
    }
  }

  if (safetyStop) {
    return (
      <SafetyStopOverlay
        reason={safetyStop.reason}
        message={safetyStop.message}
        onEndSession={() => {
          setSafetyStop(null);
          saveLocalActiveWorkout(null);
          router.push("/");
        }}
      />
    );
  }

  if (loading) {
    return <main className="pt-12 text-center text-[#A7B0BE]">Loading workout...</main>;
  }

  if (!workout || !workout.plan || exercises.length === 0) {
    return (
      <main className="space-y-4 pt-8">
        <h1 className="text-[28px] font-bold">No active workout</h1>
        <Card className="space-y-3">
          <p className="text-[14px] text-[#A7B0BE]">
            Head back to Today to generate a time-fitted workout plan.
          </p>
          <Link href="/">
            <Button fullWidth>Go to Today</Button>
          </Link>
        </Card>
        <BottomNav />
      </main>
    );
  }

  return (
    <main className="space-y-4">
      <header className="flex items-start justify-between gap-2 pt-2">
        <div>
          <p className="text-[14px] font-semibold text-[#B8F34A]">
            {workout.plan.estimatedMinutes} MIN PLAN
          </p>
          <h1 className="text-[20px] font-bold">{workout.plan.title}</h1>
        </div>
        <div className="flex gap-1.5">
          <Button variant="secondary" className="text-[13px] px-3" onClick={handlePauseWorkout}>
            Pause
          </Button>
          <Button
            variant="danger"
            className="text-[13px] px-3"
            onClick={() =>
              triggerSafetyStop({
                severity: "stop",
                reason: "Manual safety stop",
                matchedRule: "manual",
                affectedAreas: [],
                hideCalories: false,
                seekMedicalHelp: true,
                message:
                  "Please stop exercising right away and seek medical help if you feel chest pain, sharp pain, joint instability, or dizziness.",
              })
            }
          >
            Stop
          </Button>
        </div>
      </header>

      {workout.plan.comebackMessage ? (
        <Alert variant="success" title="Welcome back">
          {workout.plan.comebackMessage}
        </Alert>
      ) : null}

      {workout.plan.trimmedReason ? (
        <Alert variant="warning">{workout.plan.trimmedReason}</Alert>
      ) : null}

      {workout.plan.modifications && workout.plan.modifications.length > 0 ? (
        <Alert variant="warning" title="Adjusted for comfort">
          {workout.plan.modifications.join(" ")}
        </Alert>
      ) : null}

      {notice ? <Alert variant="info">{notice}</Alert> : null}

      <Card className="space-y-2">
        <p className="text-[14px] font-semibold text-[#B8F34A]">
          Warm-up ({workout.plan.warmup.minutes} min)
        </p>
        <ul className="list-disc pl-5 text-[14px] text-[#A7B0BE] space-y-1">
          {workout.plan.warmup.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ul>
      </Card>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Workout exercises">
        {exercises.map((ex, i) => (
          <button
            key={`${ex.exerciseId}-${i}`}
            type="button"
            aria-pressed={i === selectedIdx}
            onClick={() => {
              setSelectedIdx(i);
              setSwaps(null);
              persistPosition(i);
            }}
            className={`min-h-[48px] shrink-0 rounded-[12px] border px-3 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F34A] ${
              i === selectedIdx
                ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                : "border-[#2C323D] bg-[#1A1E26] text-[#F5F7FA]"
            }`}
          >
            {i + 1}. {ex.name}
          </button>
        ))}
      </div>

      {currentExercise ? (
        <Card className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-bold">{currentExercise.name}</h2>
              <p className="text-[14px] text-[#A7B0BE]">
                {currentExercise.sets} sets × {currentExercise.repRange.min}–
                {currentExercise.repRange.max} reps · Rest {currentExercise.restSeconds}s
              </p>
            </div>
            <div className="flex gap-1.5 shrink-0">
              <Button
                variant="secondary"
                className="text-[13px] px-3"
                onClick={async () => {
                  await persistPosition(selectedIdx);
                  router.push("/scan");
                }}
              >
                Camera
              </Button>
              <Button variant="secondary" className="text-[13px] px-3" onClick={() => handleOpenSwaps()}>
                Swap
              </Button>
            </div>
          </div>

          <ul className="list-disc pl-5 text-[14px] text-[#A7B0BE] space-y-1">
            {currentExercise.cues.map((cue, idx) => (
              <li key={idx}>{cue}</li>
            ))}
          </ul>

          {currentExercise.progressionReason ? (
            <div className="rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                    currentExercise.progressionAction === "increase"
                      ? "bg-[#B8F34A] text-[#0F1115]"
                      : currentExercise.progressionAction === "reduce"
                        ? "bg-[#FF6B6B] text-[#0F1115]"
                        : "bg-[#2C323D] text-[#F5F7FA]"
                  }`}
                >
                  {currentExercise.progressionAction === "increase"
                    ? "Suggested increase"
                    : currentExercise.progressionAction === "reduce"
                      ? "Lighter today"
                      : currentExercise.progressionAction === "keep"
                        ? "Keep load"
                        : "First time"}
                </span>
                {typeof currentExercise.suggestedWeightKg === "number" &&
                currentExercise.suggestedWeightKg > 0 ? (
                  <span className="text-[14px] font-semibold text-[#B8F34A] tabular-nums">
                    Target: {currentExercise.suggestedWeightKg} kg
                  </span>
                ) : null}
              </div>
              <p className="text-[13px] text-[#A7B0BE] leading-snug">
                {currentExercise.progressionReason}
              </p>
            </div>
          ) : null}

          {exerciseSets.length > 0 ? (
            <div className="space-y-2 pt-1">
              {exerciseSets.map((s, idx) => (
                <SetRow
                  key={s.clientEventId || idx}
                  setNo={s.setNo}
                  weightKg={s.weightKg}
                  reps={s.reps}
                  durationSeconds={s.durationSeconds}
                  rir={s.rir}
                  rpe={s.rpe}
                />
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2 pt-2">
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Weight (kg)</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Reps</span>
              <input
                type="number"
                min="1"
                value={repsInput}
                onChange={(e) => setRepsInput(e.target.value)}
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
          </div>

          {shouldAskEffort ? (
            <div className="rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[13px] font-medium text-[#F5F7FA]">
                  Optional: How hard did it feel? (asked once)
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (currentExercise) {
                      const nextPrompted = effortPromptedIds.includes(currentExercise.exerciseId)
                        ? effortPromptedIds
                        : [...effortPromptedIds, currentExercise.exerciseId];
                      setEffortPromptedIds(nextPrompted);
                      persistPosition(selectedIdx, nextPrompted);
                    }
                    setRirInput("");
                    setRpeInput("");
                  }}
                  className="text-[12px] text-[#A7B0BE] underline px-1"
                >
                  Skip
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[12px] text-[#A7B0BE]">RIR (0–10 left)</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={rirInput}
                    onChange={(e) => setRirInput(e.target.value)}
                    placeholder="e.g. 2"
                    className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[16px]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[12px] text-[#A7B0BE]">RPE (1–10 effort)</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    step="0.5"
                    value={rpeInput}
                    onChange={(e) => setRpeInput(e.target.value)}
                    placeholder="e.g. 8"
                    className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[16px]"
                  />
                </label>
              </div>
              <p className="text-[11px] text-[#A7B0BE]">
                RPE/RIR are personal estimates, not medical measurements.
              </p>
            </div>
          ) : null}

          <Button fullWidth onClick={queueManualSet}>
            Log Set
          </Button>

          <div className="border-t border-[#2C323D] pt-3 space-y-2">
            <p className="text-[14px] text-[#A7B0BE]">Voice or quick command</p>
            {!getLanguageOption(userLanguage).voiceSafetyVerified ? (
              <Alert variant="warning">
                {getReviewedSafetyCopy(userLanguage).voiceSafetyUnavailable}
              </Alert>
            ) : null}
            <div className="flex gap-2">
              <input
                type="text"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder='e.g. "Bench 40 kilo 10 reps" or "Bench is busy"'
                className="flex-1 min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[14px]"
              />
              {getLanguageOption(userLanguage).voiceSafetyVerified ? (
                <MicButton
                  label="Mic"
                  languageCode={getLanguageOption(userLanguage).sttCode}
                  onTranscript={(t) => handleCommandText(t)}
                  onFallbackMessage={(m) => setNotice(m)}
                />
              ) : (
                <Button
                  variant="danger"
                  onClick={() =>
                    triggerSafetyStop({
                      severity: "stop",
                      reason: "Manual safety stop",
                      matchedRule: "manual",
                      affectedAreas: [],
                      hideCalories: false,
                      seekMedicalHelp: true,
                      message: getReviewedSafetyCopy(userLanguage).stopBody,
                    })
                  }
                >
                  Stop
                </Button>
              )}
            </div>
            <Button
              variant="secondary"
              fullWidth
              disabled={!voiceText.trim()}
              onClick={() => handleCommandText(voiceText)}
            >
              Parse command
            </Button>
          </div>
        </Card>
      ) : null}

      {pendingSet ? (
        <Card className="border-[#B8F34A] space-y-3">
          <p className="text-[16px] font-bold">Confirm set before saving</p>
          {pendingSet.ambiguous ? (
            <Alert variant="warning">
              Double-check this number (e.g. fifteen vs fifty).
            </Alert>
          ) : null}
          <p className="text-[14px] text-[#A7B0BE]">
            {pendingSet.exerciseName} · {pendingSet.sourceLabel}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Weight (kg)</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={pendingSet.weightKg}
                onChange={(e) =>
                  setPendingSet({ ...pendingSet, weightKg: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">Reps</span>
              <input
                type="number"
                min="1"
                value={pendingSet.reps}
                onChange={(e) =>
                  setPendingSet({ ...pendingSet, reps: Math.max(1, Number(e.target.value) || 1) })
                }
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
          </div>
          {setSaveError ? <Alert variant="danger">{setSaveError}</Alert> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              disabled={savingSet}
              onClick={() => {
                setPendingSet(null);
                setSetSaveError(null);
              }}
            >
              Cancel
            </Button>
            <Button disabled={savingSet} onClick={confirmAndSaveSet}>
              {savingSet ? "Saving..." : setSaveError ? "Retry Save" : "Confirm & Save"}
            </Button>
          </div>
        </Card>
      ) : null}

      {pendingCorrection ? (
        <Card className="border-[#B8F34A] space-y-3">
          <p className="text-[16px] font-bold">Confirm correction (Set {pendingCorrection.setNo})</p>
          {pendingCorrection.ambiguous ? (
            <Alert variant="warning">
              Double-check this value before updating.
            </Alert>
          ) : null}
          <p className="text-[13px] text-[#A7B0BE]">
            {pendingCorrection.exerciseId} · {pendingCorrection.sourceLabel}
          </p>
          <div className="rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 text-[14px] flex items-center justify-between">
            <span className="text-[#A7B0BE]">Old value</span>
            <span className="font-semibold line-through text-[#FF6B6B]">
              {pendingCorrection.oldWeightKg} kg × {pendingCorrection.oldReps} reps
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">New weight (kg)</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={pendingCorrection.newWeightKg}
                onChange={(e) =>
                  setPendingCorrection({
                    ...pendingCorrection,
                    newWeightKg: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[12px] text-[#A7B0BE]">New reps</span>
              <input
                type="number"
                min="1"
                value={pendingCorrection.newReps}
                onChange={(e) =>
                  setPendingCorrection({
                    ...pendingCorrection,
                    newReps: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
              />
            </label>
          </div>
          {setSaveError ? <Alert variant="danger">{setSaveError}</Alert> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              disabled={savingSet}
              onClick={() => {
                setPendingCorrection(null);
                setSetSaveError(null);
              }}
            >
              Cancel
            </Button>
            <Button disabled={savingSet} onClick={confirmAndApplyCorrection}>
              {savingSet ? "Updating..." : setSaveError ? "Retry Update" : "Update set"}
            </Button>
          </div>
        </Card>
      ) : null}

      {swaps ? (
        <Card className="space-y-2 border-[#B8F34A]/60">
          <div className="flex items-center justify-between">
            <p className="text-[16px] font-semibold">Available swaps</p>
            <Button variant="ghost" className="text-[14px]" onClick={() => setSwaps(null)}>
              Close
            </Button>
          </div>
          {swaps.length === 0 ? (
            <p className="text-[14px] text-[#A7B0BE]">No other swap found for your current gear.</p>
          ) : (
            swaps.map((opt) => (
              <div
                key={opt.exerciseId}
                className="rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-[14px] font-semibold">{opt.name}</p>
                  <p className="text-[12px] text-[#A7B0BE]">{opt.equipment.join(", ")}</p>
                </div>
                <Button variant="secondary" className="text-[14px] px-3" onClick={() => applySwap(opt)}>
                  Use
                </Button>
              </div>
            ))
          )}
        </Card>
      ) : null}

      <Timer
        restEndsAt={restEndsAt}
        defaultSeconds={currentExercise?.restSeconds || 60}
        onStart={handleStartRest}
        onSkip={handleSkipRest}
      />

      <Card className="space-y-1">
        <p className="text-[14px] font-semibold">Food guidance</p>
        <p className="text-[14px] text-[#A7B0BE]">Pre: {workout.plan.foodGuidance.preWorkout}</p>
        <p className="text-[14px] text-[#A7B0BE]">Post: {workout.plan.foodGuidance.postWorkout}</p>
      </Card>

      {currentExercise ? (() => {
        const langKey =
          userLanguage === "hi" || userLanguage === "hinglish"
            ? "hi-IN"
            : userLanguage === "ta"
              ? "ta-IN"
              : userLanguage === "bn"
                ? "bn-IN"
                : userLanguage === "mr"
                  ? "mr-IN"
                  : userLanguage;
        const videoUrl = demoManifest[currentExercise.exerciseId]?.[langKey];
        if (!videoUrl) return null;
        return (
          <Card className="space-y-2">
            <p className="text-[14px] font-semibold">Exercise demo ({langKey})</p>
            <video
              controls
              playsInline
              preload="metadata"
              src={videoUrl}
              className="w-full rounded-[12px] border border-[#2C323D] bg-[#0F1115]"
            />
          </Card>
        );
      })() : null}

      <Card className="space-y-2">
        <p className="text-[14px] font-semibold">Workout journal (optional)</p>
        <p className="text-[12px] text-[#A7B0BE]">
          Speak or type how the workout felt. Edit the cleaned text before saving. Safety checks run on both raw and edited text.
        </p>
        {journalMsg ? <Alert variant="info">{journalMsg}</Alert> : null}
        <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-[10px] border border-[#2C323D] bg-[#0F1115] px-3 text-[13px] font-medium text-[#B8F34A]">
          {journalBusy ? "Dictating..." : "Upload / Record Journal Audio (Dictate)"}
          <input
            type="file"
            accept="audio/*"
            disabled={journalBusy}
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file || !workout) return;
              setJournalMsg(null);
              setJournalBusy(true);
              try {
                const form = new FormData();
                form.append("audio", file);
                form.append("languageCode", getLanguageOption(userLanguage).sttCode || "en-IN");
                const res = await fetch(`/api/workouts/${workout._id}/journal/dictate`, {
                  method: "POST",
                  body: form,
                  credentials: "include",
                });
                const data = await res.json().catch(() => null);
                if (!res.ok) {
                  if (redirectIfAdultRequired(res.status, data)) return;
                  setJournalMsg(data?.error || "Dictation unavailable — type below.");
                  return;
                }
                if (data?.safety?.severity === "stop") {
                  await triggerSafetyStop(data.safety);
                  return;
                }
                setJournalRaw(data?.rawTranscript || "");
                setJournalText(data?.cleanedText || data?.rawTranscript || "");
                setJournalMsg(data?.degraded ? data?.message || "Used raw transcript." : "Review and edit, then tap Save journal.");
              } catch {
                setJournalMsg("Dictation unavailable — type below.");
              } finally {
                setJournalBusy(false);
              }
            }}
          />
        </label>
        <textarea
          rows={3}
          aria-label="Workout journal text"
          value={journalText}
          onChange={(e) => setJournalText(e.target.value)}
          placeholder="How did today's workout feel?"
          className="w-full rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 text-[14px]"
        />
        <Button
          fullWidth
          variant="secondary"
          disabled={journalBusy || !journalText.trim()}
          onClick={async () => {
            if (!workout) return;
            setJournalMsg(null);
            setJournalBusy(true);
            try {
              const res = await apiFetch<{ safety?: SafetyResult }>(
                `/api/workouts/${workout._id}/journal`,
                {
                  method: "PUT",
                  body: JSON.stringify({
                    text: journalText.trim(),
                    rawTranscript: journalRaw || undefined,
                    source: journalRaw ? "dictate" : "manual",
                  }),
                }
              );
              if (res.safety?.severity === "stop") {
                await triggerSafetyStop(res.safety);
                return;
              }
              setJournalMsg("Journal saved to History.");
            } catch (err) {
              setJournalMsg(err instanceof ApiError ? err.message : "Could not save journal.");
            } finally {
              setJournalBusy(false);
            }
          }}
        >
          Save journal
        </Button>
      </Card>

      <Button fullWidth variant="secondary" disabled={savingSet} onClick={handleFinishWorkout}>
        {savingSet ? "Waiting for set save..." : "Finish workout"}
      </Button>

      <BottomNav />
    </main>
  );
}
