import { computeJointAngle, computeTorsoLeanAngle, sideVisibility, smoothValue } from "./geometry";
import type { MovementConfig, PoseCue, PoseLandmark, RepEngineState } from "./types";

export interface ProcessFrameOptions {
  aspectRatio?: number;
  timestampMs?: number;
  /** Override config smoothing alpha (e.g. pass 1 to disable smoothing in step tests) */
  smoothingAlpha?: number;
}

export function createEngineState(config: MovementConfig): RepEngineState {
  return {
    movement: config.movement,
    count: 0,
    holdSeconds: 0,
    phase: config.mode === "timed_hold" ? "hold" : "up",
    reachedTarget: false,
    reachedPartial: false,
    lastAngle: null,
    smoothedAngle: null,
    torsoAngle: null,
    visible: false,
    warning: config.cameraTip || config.cues.missingBody,
    cue: {
      id: "unable_to_assess",
      severity: "unknown",
      message: "Unable to assess — start camera and step into frame.",
      hinglish: "Posture check nahi ho pa raha — camera chalu karke frame mein aao.",
      highlightJoints: [],
    },
    lastTimestampMs: null,
  };
}

function makeUnableCue(message: string): PoseCue {
  return {
    id: "unable_to_assess",
    severity: "unknown",
    message,
    hinglish: "Posture check nahi ho pa raha — camera ke saamne aao.",
    highlightJoints: [],
  };
}

/**
 * Pure config-driven frame processor for all movements:
 * - Never fakes rep counts or form cues when required joints are hidden.
 * - Supports `auto_count` (full cycles only) and `timed_hold`.
 * - Applies aspect-ratio correction and optional EMA angle smoothing.
 */
export function processFrame(
  prev: RepEngineState,
  config: MovementConfig,
  landmarks: PoseLandmark[] | null | undefined,
  options: ProcessFrameOptions = {}
): RepEngineState {
  const aspectRatio = options.aspectRatio ?? 1;
  const timestampMs = options.timestampMs ?? null;
  const alpha = options.smoothingAlpha ?? config.smoothingAlpha;

  if (!landmarks) {
    const msg = "No person detected. Make sure you're facing the camera with good lighting.";
    return {
      ...prev,
      visible: false,
      lastTimestampMs: timestampMs,
      warning: msg,
      cue: makeUnableCue(msg),
    };
  }

  if (landmarks.length < 29) {
    return {
      ...prev,
      visible: false,
      lastTimestampMs: timestampMs,
      warning: config.cues.missingBody,
      cue: makeUnableCue(config.cues.missingBody),
    };
  }

  if (config.mode === "manual_only") {
    const msg = "Manual logging only — this exercise cannot be reliably tracked by one camera.";
    return {
      ...prev,
      visible: false,
      lastTimestampMs: timestampMs,
      warning: msg,
      cue: makeUnableCue(msg),
    };
  }

  const leftTrip = config.primaryJoints.left;
  const rightTrip = config.primaryJoints.right;
  const leftVis = sideVisibility(landmarks, [leftTrip.a, leftTrip.vertex, leftTrip.b]);
  const rightVis = sideVisibility(landmarks, [rightTrip.a, rightTrip.vertex, rightTrip.b]);
  const useLeft = leftVis >= rightVis;
  const bestVis = Math.max(leftVis, rightVis);

  if (bestVis < config.minVisibility) {
    return {
      ...prev,
      visible: false,
      lastTimestampMs: timestampMs,
      warning: config.cues.lowLight,
      cue: makeUnableCue(config.cues.lowLight),
    };
  }

  const chosen = useLeft ? leftTrip : rightTrip;
  const rawAngle = computeJointAngle(
    landmarks[chosen.a],
    landmarks[chosen.vertex],
    landmarks[chosen.b],
    aspectRatio
  );
  const smoothedAngle = smoothValue(prev.smoothedAngle, rawAngle, alpha);
  const angle = Math.round(smoothedAngle);

  let torsoAngle: number | null = null;
  if (config.torsoJoints) {
    const t = useLeft ? config.torsoJoints.left : config.torsoJoints.right;
    const shoulder = landmarks[t.shoulder];
    const hip = landmarks[t.hip];
    if (
      shoulder &&
      hip &&
      (shoulder.visibility ?? 0) >= config.minVisibility &&
      (hip.visibility ?? 0) >= config.minVisibility
    ) {
      torsoAngle = Math.round(computeTorsoLeanAngle(shoulder, hip, aspectRatio));
    }
  }

  let { count, holdSeconds, phase, reachedTarget, reachedPartial } = prev;
  let cue: PoseCue = config.cues.good;

  if (config.mode === "timed_hold" && config.holdThresholds) {
    const { minAngleDeg, maxAngleDeg, minTorsoLeanDeg, maxTorsoLeanDeg } = config.holdThresholds;
    const bodyStraight = angle >= minAngleDeg && angle <= maxAngleDeg;
    const torsoOk =
      (minTorsoLeanDeg === undefined || (torsoAngle !== null && torsoAngle >= minTorsoLeanDeg)) &&
      (maxTorsoLeanDeg === undefined || torsoAngle === null || torsoAngle <= maxTorsoLeanDeg);

    if (bodyStraight && torsoOk) {
      phase = "hold";
      if (
        prev.visible &&
        prev.phase === "hold" &&
        prev.lastTimestampMs !== null &&
        timestampMs !== null &&
        timestampMs > prev.lastTimestampMs
      ) {
        const dtSec = Math.min(0.5, (timestampMs - prev.lastTimestampMs) / 1000);
        holdSeconds = Math.round((holdSeconds + dtSec) * 10) / 10;
      }
    } else {
      phase = "transition";
      cue = config.cues.shallow;
    }
  } else if (config.repThresholds) {
    const { startAngleDeg, partialAngleDeg, targetAngleDeg, invertDirection = false } =
      config.repThresholds;

    // Normal direction: high -> low -> high (squat, lunge, push-up, curl)
    // Inverted direction: low -> high -> low (lateral raise, calf raise)
    const atTarget = invertDirection ? angle >= targetAngleDeg : angle <= targetAngleDeg;
    const atStart = invertDirection ? angle <= startAngleDeg : angle >= startAngleDeg;
    const atPartial = invertDirection ? angle >= partialAngleDeg : angle <= partialAngleDeg;

    if (atTarget) {
      phase = "down";
      reachedTarget = true;
      reachedPartial = false;
    } else if (atStart) {
      if (reachedTarget) {
        count += 1;
        cue = config.cues.repDone;
      } else if (reachedPartial) {
        cue = config.cues.shallow;
      }
      phase = "up";
      reachedTarget = false;
      reachedPartial = false;
    } else {
      phase = "transition";
      if (!reachedTarget && atPartial) {
        reachedPartial = true;
      }
    }
  }

  if (config.checkPosture) {
    const postureCue = config.checkPosture({
      landmarks,
      aspectRatio,
      useLeft,
      leftVis,
      rightVis,
      phase,
      angle,
      torsoAngle,
      minVisibility: config.minVisibility,
    });
    if (postureCue) {
      cue = postureCue;
    }
  }

  return {
    movement: config.movement,
    count,
    holdSeconds,
    phase,
    reachedTarget,
    reachedPartial,
    lastAngle: angle,
    smoothedAngle,
    torsoAngle,
    visible: true,
    warning: null,
    cue,
    lastTimestampMs: timestampMs,
  };
}
