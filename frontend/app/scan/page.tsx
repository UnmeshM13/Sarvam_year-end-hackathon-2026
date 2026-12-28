"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import {
  apiFetch,
  EQUIPMENT_OPTIONS,
  redirectIfAdultRequired,
  type SetLogItem,
  type WorkoutRecord,
} from "@/lib/api";
import { saveLocalActiveWorkout } from "@/lib/offline/storage";
import {
  getLanguageOption,
  getReviewedSafetyCopy,
  resolveCueForLanguage,
  resolveRepSpokenText,
} from "@/lib/languages";
import { useLanguage } from "@/components/LanguageProvider";
import { PoseCameraController } from "@/lib/vision/camera";
import { createEngineState } from "@/lib/vision/engine";
import {
  EXERCISE_TRACKING_LIST,
  EXERCISE_TRACKING_MAP,
  TRACKING_MODE_LABEL,
  buildCameraSetPayload,
  resolveMovementConfig,
} from "@/lib/vision/exerciseRegistry";
import {
  suggestMovementFromPose,
  type AutoRecognizeSuggestion,
} from "@/lib/vision/autoRecognize";
import {
  createAutoSaveTracker,
  evaluateAutoSetEnd,
  evaluateStopCameraSave,
  saveCameraSetWithAutoWorkout,
  undoSavedCameraSet,
  type PendingCameraSave,
} from "@/lib/vision/autoSave";
import {
  canPlaySpeechResponse,
  cancelCoachSpeech,
  createCoachSpeechState,
  decideCoachSpeech,
  markSpeechEnded,
  markSpeechFailed,
  markSpeechStarted,
  type CoachSpeechPriority,
} from "@/lib/vision/coachSpeech";
import type { RepEngineState } from "@/lib/vision/types";

interface ScanItem {
  equipment: string;
  label: string;
  confidence: number;
  supported: boolean;
  lowConfidence: boolean;
}

export default function ScanPage() {
  const [tab, setTab] = useState<"equipment" | "tracker">("tracker");

  // Equipment scan state
  const [gearTarget, setGearTarget] = useState<"gym" | "home">("gym");
  const [selectedEq, setSelectedEq] = useState<string[]>(["bodyweight"]);
  const [homeEq, setHomeEq] = useState<string[]>(["bodyweight"]);
  const [scanItems, setScanItems] = useState<ScanItem[] | null>(null);
  const [confirmedDetected, setConfirmedDetected] = useState<string[]>([]);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Selected exercise (defaults to planned active workout exercise)
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("bodyweight-squat");
  const selectedEntry = EXERCISE_TRACKING_MAP[selectedExerciseId] || EXERCISE_TRACKING_MAP["bodyweight-squat"];
  const activeConfig = resolveMovementConfig(selectedEntry.slug);

  // Auto-recognition (conservative, always asks before switching)
  const [autoDetect, setAutoDetect] = useState(false);
  const autoDetectRef = useRef(false);
  const [suggestion, setSuggestion] = useState<AutoRecognizeSuggestion | null>(null);
  const currentMovementRef = useRef(selectedEntry.movement);
  const lastSuggestAtRef = useRef(0);

  // Unified camera engine state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<PoseCameraController | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [engineState, setEngineState] = useState<RepEngineState>(() =>
    createEngineState(resolveMovementConfig("bodyweight-squat"))
  );
  const [manualReps, setManualReps] = useState("10");
  const [manualWeight, setManualWeight] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [savedUndo, setSavedUndo] = useState<{
    workoutId: string;
    setId: string;
    label: string;
  } | null>(null);
  const [failedAutoSet, setFailedAutoSet] = useState<PendingCameraSave | null>(null);
  const autoSaveTrackerRef = useRef(createAutoSaveTracker());
  const selectedEntryRef = useRef(selectedEntry);
  const manualWeightRef = useRef(manualWeight);
  const gearTargetRef = useRef(gearTarget);
  const [voiceCoach, setVoiceCoach] = useState(true);
  const voiceCoachRef = useRef(true);
  const { language: userLanguage, setLanguage: setGlobalLanguage, copy } = useLanguage();
  const userLanguageRef = useRef(userLanguage);
  const speechStateRef = useRef(createCoachSpeechState());
  const speechAbortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    voiceCoachRef.current = voiceCoach;
  }, [voiceCoach]);

  useEffect(() => {
    userLanguageRef.current = userLanguage;
  }, [userLanguage]);

  useEffect(() => {
    autoDetectRef.current = autoDetect;
    if (!autoDetect) setSuggestion(null);
  }, [autoDetect]);

  useEffect(() => {
    currentMovementRef.current = selectedEntry.movement;
    selectedEntryRef.current = selectedEntry;
  }, [selectedEntry]);

  useEffect(() => {
    manualWeightRef.current = manualWeight;
  }, [manualWeight]);

  useEffect(() => {
    gearTargetRef.current = gearTarget;
  }, [gearTarget]);

  function stopCoachAudio(options: { resetCooldowns?: boolean } = {}) {
    speechStateRef.current = cancelCoachSpeech(speechStateRef.current, options);
    if (speechAbortRef.current) {
      speechAbortRef.current.abort();
      speechAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
  }

  async function speakCoachCue(
    text: string,
    cueId: string,
    priority: CoachSpeechPriority
  ) {
    if (!voiceCoachRef.current) return;
    const langOpt = getLanguageOption(userLanguageRef.current);
    if (!langOpt.bulbulSupported || !langOpt.ttsCode) return;

    const decision = decideCoachSpeech(speechStateRef.current, {
      priority,
      cueId,
      now: Date.now(),
    });
    if (!decision.speak) return;

    speechStateRef.current = decision.nextState;
    const generation = decision.generation;

    if (decision.interrupt) {
      if (speechAbortRef.current) {
        speechAbortRef.current.abort();
        speechAbortRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current = null;
      }
    }

    const abortController = new AbortController();
    speechAbortRef.current = abortController;

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        signal: abortController.signal,
        body: JSON.stringify({ text, languageCode: langOpt.ttsCode }),
      });
      if (!canPlaySpeechResponse(speechStateRef.current, generation)) return;
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        redirectIfAdultRequired(res.status, errData);
        speechStateRef.current = markSpeechFailed(speechStateRef.current, generation);
        return;
      }
      const data = await res.json().catch(() => null);
      if (!canPlaySpeechResponse(speechStateRef.current, generation)) return;
      const b64 = data?.audios?.[0];
      if (!b64) {
        speechStateRef.current = markSpeechFailed(speechStateRef.current, generation);
        return;
      }
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
      }
      const audio = new Audio(`data:audio/wav;base64,${b64}`);
      audioRef.current = audio;
      audio.onended = () => {
        speechStateRef.current = markSpeechEnded(speechStateRef.current, generation);
        if (audioRef.current === audio) audioRef.current = null;
      };
      audio.onerror = () => {
        speechStateRef.current = markSpeechFailed(speechStateRef.current, generation);
        if (audioRef.current === audio) audioRef.current = null;
      };
      speechStateRef.current = markSpeechStarted(
        speechStateRef.current,
        generation,
        Date.now()
      );
      await audio.play();
    } catch {
      speechStateRef.current = markSpeechFailed(speechStateRef.current, generation);
      // Visual posture cue remains active even offline or when aborted
    } finally {
      if (speechAbortRef.current === abortController) {
        speechAbortRef.current = null;
      }
    }
  }

  // Load user equipment and default to the active workout's planned exercise
  useEffect(() => {
    apiFetch<{ user: { profile?: { equipment?: string[]; homeEquipment?: string[]; mode?: "gym" | "home"; language?: string } } }>("/api/me")
      .then((res) => {
        if (res.user?.profile?.mode) {
          setGearTarget(res.user.profile.mode);
        }
        if (res.user?.profile?.equipment) {
          setSelectedEq(res.user.profile.equipment);
        }
        if (res.user?.profile?.homeEquipment) {
          setHomeEq(res.user.profile.homeEquipment);
        }
        if (res.user?.profile?.language) {
          setGlobalLanguage(res.user.profile.language, false);
        }
      })
      .catch(() => {});

    apiFetch<{ workout: WorkoutRecord | null }>("/api/workouts/active")
      .then((res) => {
        const w = res.workout;
        if (!w) return;
        const candidateId =
          w.currentExerciseId || w.plan?.exercises?.[0]?.exerciseId || null;
        if (candidateId && EXERCISE_TRACKING_MAP[candidateId]) {
          selectExercise(candidateId);
          const plannedEx = w.plan?.exercises?.find((e) => e.exerciseId === candidateId);
          if (typeof plannedEx?.suggestedWeightKg === "number" && plannedEx.suggestedWeightKg > 0) {
            setManualWeight(String(plannedEx.suggestedWeightKg));
          }
        }
      })
      .catch(() => {});

    return () => {
      stopCoachAudio({ resetCooldowns: true });
      controllerRef.current?.stop();
    };
  }, []);

  async function performCameraSetSave(
    repsOrSeconds: number,
    options: { retryPayload?: PendingCameraSave } = {}
  ) {
    setSavedMsg(null);
    setSavedUndo(null);

    const payload: PendingCameraSave = options.retryPayload || {
      entry: selectedEntryRef.current,
      repsOrSeconds,
      weightInput: manualWeightRef.current,
      mode: gearTargetRef.current,
      clientEventId:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `cam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    };

    autoSaveTrackerRef.current = { ...autoSaveTrackerRef.current, inFlight: true };
    const outcome = await saveCameraSetWithAutoWorkout(payload);
    autoSaveTrackerRef.current = { ...autoSaveTrackerRef.current, inFlight: false };

    if (!outcome.ok) {
      setFailedAutoSet(outcome.retryPayload);
      setSavedMsg(outcome.error);
      return;
    }

    setFailedAutoSet(null);
    saveLocalActiveWorkout(outcome.workout);
    if (payload.entry.trackingMode !== "manual_only") {
      controllerRef.current?.reset();
    }

    const label = outcome.isHold
      ? `Saved ${outcome.repsOrSeconds}s hold for ${payload.entry.name} (Set ${outcome.set.setNo}).`
      : `Saved ${outcome.repsOrSeconds} reps for ${payload.entry.name} (Set ${outcome.set.setNo}).`;
    setSavedMsg(label);
    if (outcome.set._id) {
      setSavedUndo({
        workoutId: outcome.workout._id,
        setId: outcome.set._id,
        label,
      });
    }
  }

  async function handleUndoSavedSet() {
    if (!savedUndo) return;
    const target = savedUndo;
    const res = await undoSavedCameraSet(target.workoutId, target.setId);
    if (!res.ok) {
      setSavedMsg(res.error || "Could not undo saved set.");
      return;
    }
    setSavedUndo(null);
    setSavedMsg("Undid last saved set.");
  }

  function getController(): PoseCameraController {
    if (!controllerRef.current) {
      controllerRef.current = new PoseCameraController(activeConfig, {
        onState: (next) => {
          setEngineState(next);
          const evalRes = evaluateAutoSetEnd(
            autoSaveTrackerRef.current,
            next,
            selectedEntryRef.current.trackingMode,
            Date.now()
          );
          autoSaveTrackerRef.current = evalRes.nextTracker;
          if (evalRes.shouldSave) {
            void performCameraSetSave(evalRes.amount);
          }
        },
        onRepCompleted: (count) => {
          const repSpeech = resolveRepSpokenText(count, userLanguageRef.current);
          if (repSpeech.shouldSpeak && repSpeech.text) {
            void speakCoachCue(repSpeech.text, `rep-${count}`, "rep");
          }
        },
        onWarnCue: (_message, cueId) => {
          const latestCue = controllerRef.current?.getState().cue;
          if (!latestCue) return;
          const resolved = resolveCueForLanguage(latestCue, userLanguageRef.current);
          if (resolved.shouldSpeak && resolved.ttsText) {
            void speakCoachCue(resolved.ttsText, cueId, "warn");
          }
        },
        onPoseFrame: (landmarks, aspectRatio) => {
          if (!autoDetectRef.current) return;
          const now = Date.now();
          if (now - lastSuggestAtRef.current < 3000) return;
          const s = suggestMovementFromPose(landmarks, aspectRatio, currentMovementRef.current);
          if (s) {
            lastSuggestAtRef.current = now;
            setSuggestion(s);
          }
        },
      });
    }
    return controllerRef.current;
  }

  function selectExercise(exerciseId: string) {
    const entry = EXERCISE_TRACKING_MAP[exerciseId];
    if (!entry) return;
    stopCoachAudio({ resetCooldowns: true });
    setSelectedExerciseId(exerciseId);
    setSuggestion(null);
    setSavedMsg(null);
    const nextCfg = resolveMovementConfig(exerciseId);
    if (entry.trackingMode === "manual_only") {
      stopCamera();
    }
    if (controllerRef.current) {
      controllerRef.current.setConfig(nextCfg);
    } else {
      setEngineState(createEngineState(nextCfg));
    }
  }

  function toggleEquipment(id: string) {
    if (id === "bodyweight") return;
    if (gearTarget === "home") {
      setHomeEq((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    } else {
      setSelectedEq((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    }
  }

  function toggleDetectedConfirm(eqId: string) {
    setConfirmedDetected((prev) =>
      prev.includes(eqId) ? prev.filter((x) => x !== eqId) : [...prev, eqId]
    );
  }

  function applyConfirmedDetected() {
    if (confirmedDetected.length === 0) return;
    if (gearTarget === "home") {
      setHomeEq((prev) => Array.from(new Set(["bodyweight", ...prev, ...confirmedDetected])));
    } else {
      setSelectedEq((prev) => Array.from(new Set(["bodyweight", ...prev, ...confirmedDetected])));
    }
    setSaveMsg(`Added ${confirmedDetected.join(", ")} to ${gearTarget} list. Tap Save below to persist.`);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSaveMsg(null);
    setScanNote(null);
    setConfirmedDetected([]);
    setScanBusy(true);

    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch("/api/scan", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (redirectIfAdultRequired(res.status, data)) return;
        setErrorMsg(data?.error || "Could not analyze photo. Pick equipment manually below.");
        return;
      }
      const items: ScanItem[] = data.items || [];
      setScanItems(items);
      setScanNote(data.note || null);

      const supportedDetected = Array.from(
        new Set(items.filter((i) => i.supported).map((i) => i.equipment))
      );
      setConfirmedDetected(supportedDetected);
    } catch {
      setErrorMsg("Scan service unreachable. Pick your equipment manually below.");
    } finally {
      setScanBusy(false);
    }
  }

  async function handleSaveEquipment() {
    setSaveMsg(null);
    setErrorMsg(null);
    try {
      await apiFetch("/api/me", {
        method: "PUT",
        body: JSON.stringify(
          gearTarget === "home"
            ? { homeEquipment: homeEq }
            : { equipment: selectedEq }
        ),
      });
      setSaveMsg(`Saved to your ${gearTarget} equipment list.`);
    } catch {
      setErrorMsg("Could not save equipment. Sign in and retry.");
    }
  }

  function stopCamera() {
    stopCoachAudio({ resetCooldowns: true });
    const active = controllerRef.current?.isActive();
    const lastState = controllerRef.current?.getState();
    controllerRef.current?.stop();
    setCameraActive(false);
    if (active && lastState && !autoSaveTrackerRef.current.inFlight) {
      const onStop = evaluateStopCameraSave(lastState, selectedEntryRef.current.trackingMode);
      if (onStop.shouldSave) {
        void performCameraSetSave(onStop.amount);
      }
    }
  }

  async function startCamera() {
    if (selectedEntry.trackingMode === "manual_only") return;
    setCvError(null);
    setSavedMsg(null);
    if (!videoRef.current) return;

    setCvLoading(true);
    try {
      const ctrl = getController();
      ctrl.setConfig(resolveMovementConfig(selectedEntry.slug));
      await ctrl.start(videoRef.current, canvasRef.current);
      setCameraActive(true);
    } catch (err) {
      stopCamera();
      const name = err instanceof Error ? err.name : "";
      const message = err instanceof Error ? err.message : "Unknown error";
      if (name === "NotAllowedError" || message.toLowerCase().includes("permission")) {
        setCvError("Camera permission denied. Allow camera access in browser settings and retry.");
      } else {
        setCvError(message);
      }
    } finally {
      setCvLoading(false);
    }
  }

  async function saveLoggedSet() {
    const isManual = selectedEntry.trackingMode === "manual_only";
    const isHold = selectedEntry.trackingMode === "timed_hold";
    const repsOrSeconds = isManual
      ? Number(manualReps) || 0
      : isHold
        ? engineState.holdSeconds
        : engineState.count;
    await performCameraSetSave(repsOrSeconds);
  }

  return (
    <main className="space-y-4">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.scan.heading}</h1>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={tab === "tracker" ? "primary" : "secondary"}
          onClick={() => setTab("tracker")}
        >
          {copy.scan.formTab}
        </Button>
        <Button
          variant={tab === "equipment" ? "primary" : "secondary"}
          onClick={() => {
            stopCamera();
            setTab("equipment");
          }}
        >
          {copy.scan.equipmentTab}
        </Button>
      </div>

      {tab === "equipment" ? (
        <div className="space-y-4">
          {errorMsg ? <Alert variant="warning">{errorMsg}</Alert> : null}
          {saveMsg ? <Alert variant="success">{saveMsg}</Alert> : null}

          <Card className="space-y-3">
            <p className="text-[16px] font-semibold">Take or upload an equipment photo</p>
            <p className="text-[13px] text-[#A7B0BE]">
              Photos are analyzed in memory and never stored.
            </p>
            <label className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[12px] border border-dashed border-[#B8F34A] bg-[#0F1115] px-4 py-3 text-[15px] font-semibold text-[#B8F34A]">
              {scanBusy ? "Analyzing photo..." : "Choose / Capture Photo"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                disabled={scanBusy}
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {scanNote ? <Alert variant="info">{scanNote}</Alert> : null}
            {scanItems && scanItems.length > 0 ? (
              <div className="space-y-2 pt-1">
                <p className="text-[13px] font-semibold text-[#F5F7FA]">
                  Confirm detected equipment:
                </p>
                {scanItems.map((item, idx) => {
                  const checked = confirmedDetected.includes(item.equipment);
                  return (
                    <label
                      key={`${item.equipment}-${idx}`}
                      className="flex items-center justify-between rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 text-[14px] min-h-[48px]"
                    >
                      <span className="flex items-center gap-2">
                        {item.supported ? (
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDetectedConfirm(item.equipment)}
                            className="h-5 w-5 accent-[#B8F34A]"
                          />
                        ) : null}
                        <span>
                          {item.label}{" "}
                          {!item.supported ? (
                            <span className="text-[#FF6B6B]">(unsupported)</span>
                          ) : item.lowConfidence ? (
                            <span className="text-[#A7B0BE]">(low confidence)</span>
                          ) : null}
                        </span>
                      </span>
                      <span className="font-semibold text-[#B8F34A] tabular-nums">
                        {Math.round(item.confidence * 100)}%
                      </span>
                    </label>
                  );
                })}
                <Button
                  fullWidth
                  variant="secondary"
                  disabled={confirmedDetected.length === 0}
                  onClick={applyConfirmedDetected}
                >
                  Confirm & add to {gearTarget} list
                </Button>
              </div>
            ) : null}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[16px] font-semibold">
                {gearTarget === "home" ? "Home equipment list" : "Gym equipment list"}
              </p>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setGearTarget("gym")}
                  className={`rounded-[8px] px-2.5 py-1 text-[12px] font-semibold ${
                    gearTarget === "gym"
                      ? "bg-[#B8F34A] text-[#0F1115]"
                      : "bg-[#0F1115] text-[#A7B0BE] border border-[#2C323D]"
                  }`}
                >
                  Gym
                </button>
                <button
                  type="button"
                  onClick={() => setGearTarget("home")}
                  className={`rounded-[8px] px-2.5 py-1 text-[12px] font-semibold ${
                    gearTarget === "home"
                      ? "bg-[#B8F34A] text-[#0F1115]"
                      : "bg-[#0F1115] text-[#A7B0BE] border border-[#2C323D]"
                  }`}
                >
                  Home
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((opt) => {
                const active = (gearTarget === "home" ? homeEq : selectedEq).includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleEquipment(opt.id)}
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
            <Button fullWidth onClick={handleSaveEquipment}>
              Save {gearTarget} equipment list
            </Button>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="exercise-select" className="text-[14px] font-semibold text-[#A7B0BE]">
                Exercise (planned default)
              </label>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                  selectedEntry.trackingMode === "auto_count"
                    ? "bg-[#B8F34A] text-[#0F1115]"
                    : selectedEntry.trackingMode === "timed_hold"
                      ? "bg-[#F5F7FA] text-[#0F1115]"
                      : "bg-[#2C323D] text-[#A7B0BE]"
                }`}
              >
                {TRACKING_MODE_LABEL[selectedEntry.trackingMode]}
              </span>
            </div>
            <select
              id="exercise-select"
              value={selectedEntry.slug}
              onChange={(e) => selectExercise(e.target.value)}
              className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[15px] text-[#F5F7FA]"
            >
              {EXERCISE_TRACKING_LIST.map((ex) => (
                <option key={ex.slug} value={ex.slug}>
                  {ex.name} — {TRACKING_MODE_LABEL[ex.trackingMode]}
                </option>
              ))}
            </select>
            <p className="text-[12px] text-[#A7B0BE]">{activeConfig.cameraTip}</p>
          </Card>

          <Card className="space-y-1.5 bg-[#141820]">
            <p className="text-[13px] font-semibold text-[#F5F7FA]">Camera setup tips</p>
            <ul className="list-disc pl-5 text-[12px] text-[#A7B0BE] space-y-1">
              <li>Prop phone 2–2.5 m away at hip or chest height so your whole body fits head-to-toe.</li>
              <li>Face a bright light source; avoid standing in front of a bright window.</li>
              <li>Use a side view for squats, hinges, push-ups, and planks; front view for curls and raises.</li>
            </ul>
          </Card>

          {suggestion ? (
            <Alert variant="warning" title={`Looks like ${suggestion.label}?`}>
              <p className="mb-2">{suggestion.reason}</p>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setSuggestion(null)}>
                  Keep {selectedEntry.name}
                </Button>
                <Button onClick={() => selectExercise(suggestion.suggestedExerciseId)}>
                  Switch
                </Button>
              </div>
            </Alert>
          ) : null}

          {cvError ? <Alert variant="warning">{cvError}</Alert> : null}
          {savedMsg ? (
            <Alert variant={failedAutoSet ? "danger" : "info"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{savedMsg}</span>
                {savedUndo ? (
                  <Button variant="secondary" className="min-h-[40px] px-3 py-1.5 text-[13px]" onClick={handleUndoSavedSet}>
                    Undo
                  </Button>
                ) : null}
                {failedAutoSet ? (
                  <div className="flex gap-2">
                    <Button
                      variant="primary"
                      className="min-h-[40px] px-3 py-1.5 text-[13px]"
                      onClick={() => performCameraSetSave(failedAutoSet.repsOrSeconds, { retryPayload: failedAutoSet })}
                    >
                      Retry Save
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-[40px] px-3 py-1.5 text-[13px]"
                      onClick={() => {
                        setFailedAutoSet(null);
                        setSavedMsg(null);
                      }}
                    >
                      Discard
                    </Button>
                  </div>
                ) : null}
              </div>
            </Alert>
          ) : null}

          {selectedEntry.trackingMode === "manual_only" ? (
            <Card className="space-y-3">
              <Alert variant="info" title="Manual only">
                {selectedEntry.manualReason ||
                  "This exercise cannot be tracked reliably with one phone camera."}
              </Alert>
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[12px] text-[#A7B0BE]">Weight (kg)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={manualWeight}
                    onChange={(e) => setManualWeight(e.target.value)}
                    className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[12px] text-[#A7B0BE]">Reps</span>
                  <input
                    type="number"
                    min="1"
                    value={manualReps}
                    onChange={(e) => setManualReps(e.target.value)}
                    className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                  />
                </label>
              </div>
              <Button fullWidth onClick={saveLoggedSet}>
                Save manual set
              </Button>
            </Card>
          ) : (
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[13px] text-[#A7B0BE]">
                    {selectedEntry.trackingMode === "timed_hold"
                      ? "Hold time (seconds)"
                      : "Full reps counted"}
                  </p>
                  <p className="text-[40px] font-bold leading-none tabular-nums text-[#B8F34A]">
                    {selectedEntry.trackingMode === "timed_hold"
                      ? `${engineState.holdSeconds.toFixed(1)}s`
                      : engineState.count}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[12px] uppercase font-bold text-[#F5F7FA]">
                    Phase: {engineState.phase}
                  </p>
                  <p className="text-[13px] text-[#A7B0BE] tabular-nums">
                    Angle: {engineState.lastAngle !== null ? `${engineState.lastAngle}°` : "—"}
                    {engineState.torsoAngle !== null ? ` · Torso: ${engineState.torsoAngle}°` : ""}
                  </p>
                </div>
              </div>

              {(() => {
                const isUnknown = !engineState.visible || engineState.cue.severity === "unknown";
                const resolvedCue = resolveCueForLanguage(engineState.cue, userLanguage);
                const canSpeak = resolvedCue.shouldSpeak;
                return (
                  <div
                    className={`rounded-[12px] border p-3 flex items-start justify-between gap-2 ${
                      isUnknown
                        ? "border-[#2C323D] bg-[#0F1115]"
                        : engineState.cue.severity === "warn"
                          ? "border-[#FF6B6B] bg-[#2A1719]"
                          : "border-[#B8F34A]/60 bg-[#192413]"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <p className="text-[12px] font-bold uppercase text-[#F5F7FA]">
                        {isUnknown
                          ? "UNABLE TO ASSESS"
                          : engineState.cue.severity === "warn"
                            ? "POSTURE FIX"
                            : "POSTURE OK"}
                      </p>
                      <p className="text-[14px] font-medium text-[#F5F7FA]">
                        {resolvedCue.displayText}
                      </p>
                      {!resolvedCue.hasReviewedTranslation && !isUnknown ? (
                        <p className="text-[11px] text-[#A7B0BE]">
                          No reviewed translation for this language — showing English text (audio muted).
                        </p>
                      ) : !getLanguageOption(userLanguage).bulbulSupported ? (
                        <p className="text-[11px] text-[#A7B0BE]">
                          {getReviewedSafetyCopy(userLanguage).textOnlyTts}
                        </p>
                      ) : null}
                    </div>
                    {canSpeak || (getLanguageOption(userLanguage).bulbulSupported && resolvedCue.hasReviewedTranslation) ? (
                      <button
                        type="button"
                        onClick={() => setVoiceCoach((v) => !v)}
                        className={`shrink-0 rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold min-h-[40px] ${
                          voiceCoach
                            ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]"
                            : "border-[#2C323D] bg-[#0F1115] text-[#A7B0BE]"
                        }`}
                      >
                        {voiceCoach ? "Voice ON" : "Voice OFF"}
                      </button>
                    ) : (
                      <span className="shrink-0 rounded-[10px] border border-[#2C323D] bg-[#0F1115] px-2.5 py-2 text-[12px] font-semibold text-[#A7B0BE]">
                        Text only
                      </span>
                    )}
                  </div>
                );
              })()}

              {selectedEntry.isWeighted ? (
                <label className="block space-y-1">
                  <span className="text-[12px] text-[#A7B0BE]">
                    Weight (kg) — required for {selectedEntry.name}
                  </span>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    placeholder="Enter weight in kg (e.g. 12.5)"
                    value={manualWeight}
                    onChange={(e) => setManualWeight(e.target.value)}
                    className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                  />
                </label>
              ) : null}

              {engineState.warning ? (
                <Alert variant="warning">{engineState.warning}</Alert>
              ) : null}

              <div className="relative overflow-hidden rounded-[12px] border border-[#2C323D] bg-[#0F1115]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-auto max-h-[60vh] object-contain"
                />
                <canvas
                  ref={canvasRef}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                />
                {!cameraActive ? (
                  <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-[14px] text-[#A7B0BE]">
                    Camera is off. Tap Start Camera below. Video stays on your device.
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {cameraActive ? (
                  <Button variant="danger" onClick={stopCamera}>
                    Stop Camera
                  </Button>
                ) : (
                  <Button disabled={cvLoading} onClick={startCamera}>
                    {cvLoading ? "Starting..." : "Start Camera"}
                  </Button>
                )}
                <Button variant="secondary" onClick={saveLoggedSet}>
                  Save as set
                </Button>
              </div>

              {selectedEntry.trackingMode === "auto_count" ? (
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="secondary" onClick={() => getController().adjustCount(-1)}>
                    -1
                  </Button>
                  <Button variant="secondary" onClick={() => getController().adjustCount(1)}>
                    +1
                  </Button>
                  <Button variant="secondary" onClick={() => getController().reset()}>
                    Reset
                  </Button>
                </div>
              ) : (
                <Button fullWidth variant="secondary" onClick={() => getController().reset()}>
                  Reset hold timer
                </Button>
              )}

              <label className="flex items-center justify-between min-h-[44px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[13px]">
                <span className="text-[#A7B0BE]">Suggest exercise switch (asks first)</span>
                <input
                  type="checkbox"
                  checked={autoDetect}
                  onChange={(e) => setAutoDetect(e.target.checked)}
                  className="h-5 w-5 accent-[#B8F34A]"
                />
              </label>

              <p className="text-[12px] text-[#A7B0BE]">
                Auto-save rule: reps auto-save 3.5s after you step out of frame (or on Stop Camera). Timed holds (≥2s) auto-save 3s after ending the hold (or on Stop Camera). Video stays on your device.
              </p>
            </Card>
          )}
        </div>
      )}

      <BottomNav />
    </main>
  );
}
