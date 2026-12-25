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
  type PlanExercise,
  type SetLogItem,
  type WorkoutRecord,
} from "@/lib/api";
import { checkSafety, type SafetyResult } from "@/lib/safety/rules";
import { loadLocalActiveWorkout, saveLocalActiveWorkout } from "@/lib/offline/storage";

interface PendingSet {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  rir?: number;
  rpe?: number;
  ambiguous?: boolean;
  sourceLabel?: string;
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
  const [swaps, setSwaps] = useState<SwapOption[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [safetyStop, setSafetyStop] = useState<SafetyResult | null>(null);
  const [restEndsAt, setRestEndsAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const local = loadLocalActiveWorkout();
    if (local) {
      setWorkout(local);
      setSets(local.sets || []);
      setRestEndsAt(local.restEndsAt || null);
      setLoading(false);
    }

    apiFetch<{ workouts: WorkoutRecord[] }>("/api/workouts")
      .then((res) => {
        const active = res.workouts.find(
          (w) => w.status === "active" || w.status === "paused"
        );
        if (active) {
          setWorkout(active);
          setSets(active.sets || []);
          setRestEndsAt(active.restEndsAt || null);
          saveLocalActiveWorkout(active);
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
    if (
      typeof currentExercise.suggestedWeightKg === "number" &&
      Number.isFinite(currentExercise.suggestedWeightKg)
    ) {
      setWeightInput(String(currentExercise.suggestedWeightKg));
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
        equipment?: string | null;
        ambiguous?: boolean;
        safety?: SafetyResult;
      }>("/api/intent", {
        method: "POST",
        body: JSON.stringify({ transcript: text }),
      });

      if (intent.intent === "safety_stop" && intent.safety) {
        await triggerSafetyStop(intent.safety);
        return;
      }

      if (intent.intent === "log_set" && currentExercise) {
        setPendingSet({
          exerciseId: currentExercise.exerciseId,
          exerciseName: currentExercise.name,
          weightKg: intent.weightKg ?? 0,
          reps: intent.reps ?? 10,
          rir: intent.rir,
          ambiguous: intent.ambiguous,
          sourceLabel: `"${text}"`,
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
      setNotice("Voice intent service offline. Use manual set logging below.");
    }
  }

  async function confirmAndSaveSet() {
    if (!pendingSet || !workout) return;
    const setNo =
      sets.filter((s) => s.exerciseId === pendingSet.exerciseId).length + 1;
    const clientEventId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payload = {
      exerciseId: pendingSet.exerciseId,
      setNo,
      weightKg: pendingSet.weightKg,
      reps: pendingSet.reps,
      rir: pendingSet.rir,
      rpe: pendingSet.rpe,
      clientEventId,
    };

    try {
      const res = await apiFetch<{ set: SetLogItem }>(`/api/workouts/${workout._id}/sets`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const updated = [...sets, res.set];
      setSets(updated);
      saveLocalActiveWorkout({ ...workout, sets: updated });
      if (!effortPromptedIds.includes(pendingSet.exerciseId)) {
        setEffortPromptedIds((prev) => [...prev, pendingSet.exerciseId]);
      }
      setPendingSet(null);
      setVoiceText("");
      setRirInput("");
      setRpeInput("");
      if (currentExercise) {
        handleStartRest(currentExercise.restSeconds);
      }
    } catch {
      setNotice("Could not save set to server. Check connection and retry.");
    }
  }

  async function handleOpenSwaps(busyEq?: string) {
    if (!currentExercise || !workout) return;
    try {
      const res = await apiFetch<{ swaps: SwapOption[]; safety: SafetyResult }>(
        `/api/workouts/${workout._id}/swaps`,
        {
          method: "POST",
          body: JSON.stringify({
            exerciseId: currentExercise.exerciseId,
            unavailableEquipment: busyEq ? [busyEq] : undefined,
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

  function applySwap(opt: SwapOption) {
    if (!workout || !workout.plan) return;
    const updatedExercises = workout.plan.exercises.map((ex, idx) =>
      idx === selectedIdx
        ? {
            ...ex,
            exerciseId: opt.exerciseId,
            name: opt.name,
            equipment: opt.equipment,
            muscles: opt.muscles,
            movement: opt.movement,
            compound: opt.compound,
            restSeconds: opt.restSeconds,
            cues: opt.cues,
          }
        : ex
    );
    const updatedWorkout: WorkoutRecord = {
      ...workout,
      plan: { ...workout.plan, exercises: updatedExercises },
    };
    setWorkout(updatedWorkout);
    saveLocalActiveWorkout(updatedWorkout);
    setSwaps(null);
  }

  async function handleFinishWorkout() {
    if (!workout) return;
    try {
      await apiFetch(`/api/workouts/${workout._id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "done" }),
      });
    } catch {
      // Ignore network errors cleanly
    }
    saveLocalActiveWorkout(null);
    router.push("/history");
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
        <Button
          variant="danger"
          className="text-[14px] px-3"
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
          Pain / Stop
        </Button>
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

      <div className="flex gap-2 overflow-x-auto pb-1">
        {exercises.map((ex, i) => (
          <button
            key={`${ex.exerciseId}-${i}`}
            type="button"
            onClick={() => {
              setSelectedIdx(i);
              setSwaps(null);
            }}
            className={`min-h-[48px] shrink-0 rounded-[12px] border px-3 text-[14px] font-medium ${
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
            <Button variant="secondary" className="text-[14px] px-3" onClick={() => handleOpenSwaps()}>
              Swap
            </Button>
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
                      setEffortPromptedIds((prev) => [...prev, currentExercise.exerciseId]);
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
            <div className="flex gap-2">
              <input
                type="text"
                value={voiceText}
                onChange={(e) => setVoiceText(e.target.value)}
                placeholder='e.g. "Bench 40 kilo 10 reps" or "Bench is busy"'
                className="flex-1 min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[14px]"
              />
              <MicButton
                label="Mic"
                onTranscript={(t) => handleCommandText(t)}
                onFallbackMessage={(m) => setNotice(m)}
              />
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
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setPendingSet(null)}>
              Cancel
            </Button>
            <Button onClick={confirmAndSaveSet}>Confirm & Save</Button>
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

      <Button fullWidth variant="secondary" onClick={handleFinishWorkout}>
        Finish workout
      </Button>

      <BottomNav />
    </main>
  );
}
