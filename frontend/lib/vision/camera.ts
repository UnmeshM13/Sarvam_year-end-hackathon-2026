import { createEngineState, processFrame } from "./engine";
import { drawPoseOverlay } from "./overlay";
import type { MovementConfig, PoseLandmark, RepEngineState } from "./types";

const MEDIAPIPE_WASM_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";

export interface PoseCameraCallbacks {
  onState: (state: RepEngineState) => void;
  onRepCompleted?: (count: number) => void;
  onWarnCue?: (message: string, cueId: string) => void;
  onPoseFrame?: (landmarks: PoseLandmark[] | null, aspectRatio: number) => void;
}

/**
 * Single reusable controller for camera stream, MediaPipe PoseLandmarker loading,
 * smoothed rep/hold tracking, and skeleton overlay rendering.
 * All video processing stays on device.
 */
export class PoseCameraController {
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private landmarker: any = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private config: MovementConfig;
  private state: RepEngineState;
  private callbacks: PoseCameraCallbacks;
  private lastVideoTime = -1;

  constructor(config: MovementConfig, callbacks: PoseCameraCallbacks) {
    this.config = config;
    this.state = createEngineState(config);
    this.callbacks = callbacks;
  }

  getState(): RepEngineState {
    return this.state;
  }

  setConfig(config: MovementConfig): void {
    this.config = config;
    this.state = createEngineState(config);
    this.callbacks.onState(this.state);
  }

  reset(): void {
    this.state = createEngineState(this.config);
    this.callbacks.onState(this.state);
  }

  adjustCount(delta: number): void {
    const nextCount = Math.max(0, this.state.count + delta);
    this.state = { ...this.state, count: nextCount };
    this.callbacks.onState(this.state);
  }

  isActive(): boolean {
    return this.stream !== null;
  }

  async start(video: HTMLVideoElement, canvas: HTMLCanvasElement | null): Promise<void> {
    if (typeof window === "undefined") return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        `Camera requires HTTPS or localhost. On this page (${window.location.origin}), browsers block camera access. Open http://localhost:3000 on this PC or use HTTPS on your phone.`
      );
    }

    this.video = video;
    this.canvas = canvas;

    let facingMode: "environment" | "user" = "environment";
    if (navigator.mediaDevices?.enumerateDevices) {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasRear = devices.some(
          (d) =>
            d.kind === "videoinput" &&
            (d.label.toLowerCase().includes("rear") ||
              d.label.toLowerCase().includes("back") ||
              d.label === "")
        );
        if (!hasRear) facingMode = "user";
      } catch {
        // Fallback to environment
      }
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode,
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    this.stream = stream;

    video.srcObject = stream;
    await video.play();

    if (!this.landmarker) {
      const vision = await import("@mediapipe/tasks-vision");
      const wasmFileset = await vision.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_CDN);
      this.landmarker = await vision.PoseLandmarker.createFromModelPath(
        wasmFileset,
        POSE_MODEL_URL
      );
    }
    await this.landmarker.setOptions({ runningMode: "VIDEO" });

    this.state = createEngineState(this.config);
    this.callbacks.onState(this.state);
    this.lastVideoTime = -1;

    const loop = () => {
      if (!this.video || !this.landmarker || !this.stream) return;

      if (this.video.readyState >= 2 && this.video.currentTime !== this.lastVideoTime) {
        this.lastVideoTime = this.video.currentTime;
        const nowMs = performance.now();
        const result = this.landmarker.detectForVideo(this.video, nowMs);
        const landmarks = result?.landmarks?.[0] || null;
        const aspectRatio =
          this.video.videoWidth > 0 && this.video.videoHeight > 0
            ? this.video.videoWidth / this.video.videoHeight
            : 1;

        const prevCount = this.state.count;
        const nextState = processFrame(this.state, this.config, landmarks, {
          aspectRatio,
          timestampMs: nowMs,
        });
        this.state = nextState;
        this.callbacks.onState(nextState);
        this.callbacks.onPoseFrame?.(landmarks, aspectRatio);

        if (nextState.visible && nextState.cue.severity === "warn") {
          this.callbacks.onWarnCue?.(nextState.cue.message, nextState.cue.id);
        } else if (nextState.count > prevCount) {
          this.callbacks.onRepCompleted?.(nextState.count);
        }

        if (this.canvas) {
          drawPoseOverlay(
            this.canvas,
            this.video,
            this.config,
            landmarks,
            nextState.cue.highlightJoints
          );
        }
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }
    this.canvas = null;
  }
}
