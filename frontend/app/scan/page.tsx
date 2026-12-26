"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import { apiFetch, EQUIPMENT_OPTIONS, type WorkoutRecord } from "@/lib/api";
import {
  createSquatState,
  processPoseLandmarks,
  POSE_IDX,
  type PoseLandmark,
  type SquatCounterState,
} from "@/lib/vision/squatCounter";

const SKELETON_EDGES: Array<[number, number]> = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
  [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
  [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
  [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
];

interface ScanItem {
  equipment: string;
  label: string;
  confidence: number;
  supported: boolean;
  lowConfidence: boolean;
}

const MEDIAPIPE_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";

// Remote URL for loading the MediaPipe pose model (browsers can't access local file system directly)
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";

export default function ScanPage() {
  const [tab, setTab] = useState<"equipment" | "squats">("equipment");

  // Equipment scan state
  const [selectedEq, setSelectedEq] = useState<string[]>(["bodyweight"]);
  const [scanItems, setScanItems] = useState<ScanItem[] | null>(null);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [scanBusy, setScanBusy] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Squat CV state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const landmarkerRef = useRef<any>(null);
  const stateRef = useRef<SquatCounterState>(createSquatState());
  const [cameraActive, setCameraActive] = useState(false);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [squatState, setSquatState] = useState<SquatCounterState>(createSquatState());
  const [savedSquatMsg, setSavedSquatMsg] = useState<string | null>(null);
  const [voiceCoach, setVoiceCoach] = useState(true);
  const voiceCoachRef = useRef(true);
  const lastSpokenAtRef = useRef(0);
  const lastSpokenCueRef = useRef("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    voiceCoachRef.current = voiceCoach;
  }, [voiceCoach]);

  async function speakCoachCue(text: string, cueId: string) {
    if (!voiceCoachRef.current) return;
    const now = Date.now();
    // Avoid spamming or overlapping cues
    if (now - lastSpokenAtRef.current < 4500) return;
    if (cueId === lastSpokenCueRef.current && now - lastSpokenAtRef.current < 9000) return;

    lastSpokenAtRef.current = now;
    lastSpokenCueRef.current = cueId;
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text, languageCode: "en-IN" }),
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      const b64 = data?.audios?.[0];
      if (!b64) return;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(`data:audio/wav;base64,${b64}`);
      audioRef.current = audio;
      await audio.play().catch(() => {});
    } catch {
      // Visual posture cue remains active even offline
    }
  }

  useEffect(() => {
    apiFetch<{ user: { profile?: { equipment?: string[] } } }>("/api/me")
      .then((res) => {
        if (res.user?.profile?.equipment) {
          setSelectedEq(res.user.profile.equipment);
        }
      })
      .catch(() => {});

    return () => {
      stopCamera();
    };
  }, []);

  function toggleEquipment(id: string) {
    if (id === "bodyweight") return;
    setSelectedEq((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setSaveMsg(null);
    setScanNote(null);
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
        setErrorMsg(data?.error || "Could not analyze photo. Pick equipment manually below.");
        return;
      }
      const items: ScanItem[] = data.items || [];
      setScanItems(items);
      setScanNote(data.note || null);

      const confidentSupported = items
        .filter((i) => i.supported && !i.lowConfidence)
        .map((i) => i.equipment);
      if (confidentSupported.length > 0) {
        setSelectedEq((prev) => Array.from(new Set(["bodyweight", ...prev, ...confidentSupported])));
      }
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
        body: JSON.stringify({ equipment: selectedEq }),
      });
      setSaveMsg("Saved to your profile equipment list.");
    } catch {
      setErrorMsg("Could not save equipment. Sign in and retry.");
    }
  }

  function stopCamera() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }

  async function startSquatCamera() {
    setCvError(null);
    setSavedSquatMsg(null);

    if (typeof window === "undefined") return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      // Detect Phone Link / Your Phone mirroring issues
      const isPhoneLink = typeof window !== 'undefined' &&
        (window.location.hostname.startsWith('phone.') ||
         document.referrer.includes('yourphone'));

      let errorPrefix = "Camera needs a secure browser connection.";
      if (isPhoneLink) {
        errorPrefix = "Phone Link / Your Phone: Camera may not work through app mirroring. ";
      }

      setCvError(
        `${errorPrefix} Try using Chrome/Edge directly on your PC or mobile, not through Phone Link.\n\n` +
        `Security check: ${window.isSecureContext ? "✅ HTTPS OK" : "❌ Needs HTTPS or localhost"}`
      );
      return;
    }

    setCvLoading(true);
    try {
      // Try environment (rear camera) first, fall back to user if not available
      const videoConstraints = {
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false,
      };

      // Check if environment camera exists before requesting
      if (navigator.mediaDevices?.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const envCameras = devices.filter(d => d.kind === 'videoinput' && d.label.toLowerCase().includes('rear') ||
                                                 d.label.toLowerCase().includes('back') ||
                                                 d.label === '');

          if (envCameras.length === 0) {
            // No rear camera detected, fall back to user/front camera
            videoConstraints.video.facingMode = "user";
          }
        } catch (e) {
          // If enumerateDevices fails, just try environment first
        }
      }

      const stream = await navigator.mediaDevices.getUserMedia(videoConstraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch (playErr) {
          stopCamera();
          setCvError("Video play failed. Try refreshing the page or check browser permissions.");
          return;
        }
      }

      if (!landmarkerRef.current) {
        const vision = await import("@mediapipe/tasks-vision");

        console.log("[CV] Starting MediaPipe PoseLandmarker...");

        try {
          // Use FilesetResolver to properly load MediaPipe models from URL
          const { FilesetResolver } = vision;
          const wasmFileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);

          // PoseLandmarker expects: createFromModelPath(wasmFileset, modelAssetPath)
          landmarkerRef.current = await vision.PoseLandmarker.createFromModelPath(
            wasmFileset,
            POSE_MODEL_URL
          );
          console.log("[CV] MediaPipe model loaded successfully");
        } catch (loadModelErr) {
          console.error("[CV] Model load failed:", loadModelErr);
          const msg = `Could not load pose tracking model. Check your internet connection. Error: ${loadModelErr instanceof Error ? loadModelErr.message : "Unknown error"}`;
          setCvError(msg);
        }

        if (landmarkerRef.current) {
          setCameraActive(true);
        }
      } else {
        console.log("[CV] MediaPipe model already loaded from previous session");
        setCameraActive(true);
      }

      // Configure landmarker for video mode — required before detectForVideo()
      await landmarkerRef.current.setOptions({ runningMode: "VIDEO" });

      stateRef.current = createSquatState();
      setSquatState(stateRef.current);
      setCameraActive(true);

      let lastVideoTime = -1;
      const loop = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const landmarker = landmarkerRef.current;
        if (!video || !landmarker || !streamRef.current) return;

        if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          console.log(`[CV] Processing frame ${video.currentTime.toFixed(1)}s, readyState: ${video.readyState}`);
          const result = landmarker.detectForVideo(video, performance.now());
          const landmarks = result?.landmarks?.[0] || null;

          // Log detection confidence for debugging
          if (landmarks) {
            console.log(`[CV] Detected pose with ${landmarks.length} joints. Visibility threshold: ${(Math.min(...Object.values(landmarks).map((l: any) => l.visibility ?? 0)) * 100).toFixed(0)}%`);
          } else {
            console.log("[CV] No landmarks detected in frame");
          }

          const aspectRatio =
            video.videoWidth > 0 && video.videoHeight > 0
              ? video.videoWidth / video.videoHeight
              : 1;
          const nextState = processPoseLandmarks(stateRef.current, landmarks, aspectRatio);
          const repJustFinished = nextState.count > stateRef.current.count;
          stateRef.current = nextState;
          setSquatState(nextState);

          if (nextState.visible && nextState.cue.severity === "warn") {
            speakCoachCue(nextState.cue.message, nextState.cue.id);
          } else if (repJustFinished) {
            speakCoachCue(`Good rep ${nextState.count}.`, `rep-${nextState.count}`);
          }

          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) {
              // Set canvas size matching video
              canvas.width = video.videoWidth || 1280;
              canvas.height = video.videoHeight || 720;
              // Clear and paint black background first (fixes the "hallucination" on transparent areas)
              ctx.fillStyle = "#0F1115";
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              ctx.clearRect(0, 0, canvas.width, canvas.height);

              // Draw landmarks only if we have valid pose data
              if (landmarks) {
                const warnJoints = new Set(nextState.cue.highlightJoints);

                console.log(`[CV] Drawing ${Object.values(POSE_IDX).length} joints with video resolution: ${video.videoWidth}x${video.videoHeight}`);

                // Draw skeleton lines
                for (const [a, b] of SKELETON_EDGES) {
                  const p1: PoseLandmark | undefined = landmarks[a];
                  const p2: PoseLandmark | undefined = landmarks[b];
                  if (!p1 || !p2) continue;
                  if ((p1.visibility ?? 0) < 0.4 || (p2.visibility ?? 0) < 0.4) continue;
                  const isWarn = warnJoints.has(a) || warnJoints.has(b);
                  ctx.strokeStyle = isWarn ? "#FF6B6B" : "#B8F34A";
                  ctx.lineWidth = isWarn ? 5 : 4;
                  ctx.beginPath();
                  ctx.moveTo(p1.x * canvas.width, p1.y * canvas.height);
                  ctx.lineTo(p2.x * canvas.width, p2.y * canvas.height);
                  ctx.stroke();
                }

                // Draw joints
                for (const pt of Object.values(POSE_IDX)) {
                  const lm: PoseLandmark | undefined = landmarks[pt];
                  if (lm && (lm.visibility ?? 0) >= 0.4) {
                    const isWarn = warnJoints.has(pt);
                    ctx.fillStyle = isWarn ? "#FF6B6B" : "#B8F34A";
                    ctx.beginPath();
                    ctx.arc(lm.x * canvas.width, lm.y * canvas.height, isWarn ? 8 : 6, 0, Math.PI * 2);
                    ctx.fill();
                  }
                }
              } else {
                console.log("[CV] No landmarks detected in frame");
              }
            }
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      console.error("[CV] Camera initialization error:", err);
      stopCamera();
      const name = err instanceof Error ? err.name : "";
      const message = err instanceof Error ? err.message : "Unknown error";

      if (name === "NotAllowedError" || message.includes("permission")) {
        setCvError("Camera permission denied. Allow camera access in browser settings and retry.");
      } else if (message.includes("net::ERR_INCOMPLETE_HTTP_URL") ||
                  message.includes("HTTPS") ||
                  message.includes("mixed content")) {
        setCvError("Mixed content error: Camera only works on HTTPS or localhost. " +
                    "If you're using a local server, use http://localhost:3000 not another address.");
      } else if (message.includes("net::ERR_NAME_NOT_RESOLVED") || message.includes("DNS")) {
        setCvError(`Model load failed - check internet connection. Error: ${message}`);
      } else {
        setCvError(`Could not start pose tracking. Details: ${message}. Check browser console for details.`);
      }
    } finally {
      setCvLoading(false);
    }
  }

  function adjustCount(delta: number) {
    const nextCount = Math.max(0, stateRef.current.count + delta);
    stateRef.current = { ...stateRef.current, count: nextCount };
    setSquatState(stateRef.current);
  }

  async function saveSquatSet() {
    setSavedSquatMsg(null);
    if (squatState.count < 1) {
      setSavedSquatMsg("Complete or add at least 1 squat rep before saving.");
      return;
    }
    try {
      const active = await apiFetch<{ workout: WorkoutRecord | null }>("/api/workouts/active");
      if (!active.workout) {
        setSavedSquatMsg("Start a workout on Today first to save your squat set.");
        return;
      }
      const setNo =
        (active.workout.sets || []).filter((s) => s.exerciseId === "bodyweight-squat").length + 1;
      const clientEventId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `sq-${Date.now()}`;
      await apiFetch(`/api/workouts/${active.workout._id}/sets`, {
        method: "POST",
        body: JSON.stringify({
          exerciseId: "bodyweight-squat",
          setNo,
          weightKg: 0,
          reps: squatState.count,
          clientEventId,
        }),
      });
      setSavedSquatMsg(`Saved ${squatState.count} bodyweight squats (Set ${setNo}).`);
    } catch {
      setSavedSquatMsg("Could not save squat set. Sign in and try again.");
    }
  }

  return (
    <main className="space-y-4">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">CAMERA & CV</p>
        <h1 className="text-[28px] font-bold">Scan & Squat Counter</h1>
      </header>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant={tab === "equipment" ? "primary" : "secondary"}
          onClick={() => {
            stopCamera();
            setTab("equipment");
          }}
        >
          Equipment Scan
        </Button>
        <Button
          variant={tab === "squats" ? "primary" : "secondary"}
          onClick={() => setTab("squats")}
        >
          Squat Counter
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
                {scanItems.map((item, idx) => (
                  <div
                    key={`${item.equipment}-${idx}`}
                    className="flex items-center justify-between rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 text-[14px]"
                  >
                    <span>
                      {item.label}{" "}
                      {!item.supported ? (
                        <span className="text-[#FF6B6B]">(unsupported)</span>
                      ) : item.lowConfidence ? (
                        <span className="text-[#A7B0BE]">(low confidence)</span>
                      ) : null}
                    </span>
                    <span className="font-semibold text-[#B8F34A] tabular-nums">
                      {Math.round(item.confidence * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </Card>

          <Card className="space-y-3">
            <p className="text-[16px] font-semibold">Confirm your equipment list</p>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map((opt) => {
                const active = selectedEq.includes(opt.id);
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
              Save equipment list
            </Button>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          {cvError ? <Alert variant="warning">{cvError}</Alert> : null}
          {savedSquatMsg ? <Alert variant="info">{savedSquatMsg}</Alert> : null}

          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[13px] text-[#A7B0BE]">Full squats counted</p>
                <p className="text-[40px] font-bold leading-none tabular-nums text-[#B8F34A]">
                  {squatState.count}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[12px] uppercase font-bold text-[#F5F7FA]">
                  Phase: {squatState.phase}
                </p>
                <p className="text-[13px] text-[#A7B0BE] tabular-nums">
                  Knee: {squatState.lastAngle !== null ? `${squatState.lastAngle}°` : "—"}
                  {squatState.torsoAngle !== null ? ` · Torso: ${squatState.torsoAngle}°` : ""}
                </p>
              </div>
            </div>

            <div
              className={`rounded-[12px] border p-3 flex items-start justify-between gap-2 ${
                squatState.cue.severity === "warn"
                  ? "border-[#FF6B6B] bg-[#2A1719]"
                  : "border-[#B8F34A]/60 bg-[#192413]"
              }`}
            >
              <div className="space-y-0.5">
                <p className="text-[12px] font-bold uppercase text-[#F5F7FA]">
                  {squatState.cue.severity === "warn" ? "POSTURE FIX" : "POSTURE OK"}
                </p>
                <p className="text-[14px] font-medium text-[#F5F7FA]">
                  {squatState.cue.message}
                </p>
                <p className="text-[12px] text-[#A7B0BE]">{squatState.cue.hinglish}</p>
              </div>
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
            </div>

            {squatState.warning ? (
              <Alert variant="warning">{squatState.warning}</Alert>
            ) : null}

            <div className="relative overflow-hidden rounded-[12px] border border-[#2C323D] bg-[#0F1115]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-auto max-h-[60vh]"
                style={{ objectFit: "contain" as const }}
              />
              <canvas
                ref={canvasRef}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
              {!cameraActive ? (
                <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-[14px] text-[#A7B0BE]">
                  Camera is off. Tap Start Camera below. Video stays on your device.
                  {(navigator as any).standalone || window.location.protocol === 'file:' ? (
                    <div className="mt-2 text-[12px] text-[#FF6B6B]">
                      💡 Tip: If camera doesn't work, use the website URL in browser — don't add to Home Screen / Install as App.
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {cameraActive ? (
                <Button variant="danger" onClick={stopCamera}>
                  Stop Camera
                </Button>
              ) : (
                <Button disabled={cvLoading} onClick={startSquatCamera}>
                  {cvLoading ? "Starting..." : "Start Camera"}
                </Button>
              )}
              <Button variant="secondary" onClick={saveSquatSet}>
                Save as set
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button variant="secondary" onClick={() => adjustCount(-1)}>
                -1
              </Button>
              <Button variant="secondary" onClick={() => adjustCount(1)}>
                +1
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  stateRef.current = createSquatState();
                  setSquatState(stateRef.current);
                }}
              >
                Reset
              </Button>
            </div>

            <p className="text-[12px] text-[#A7B0BE]">
              Runs on-device with MediaPipe. Only full reps (hip below parallel then standing tall) are counted; video never leaves your device.
            </p>
          </Card>
        </div>
      )}

      <BottomNav />
    </main>
  );
}
