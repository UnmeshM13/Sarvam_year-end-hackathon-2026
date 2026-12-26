import { computeJointAngle, computeTorsoLeanAngle } from "./geometry";
import { SQUAT_CONFIG, SQUAT_THRESHOLDS } from "./movementConfigs";
import { createEngineState, processFrame } from "./engine";
import { POSE_IDX, type PoseCue, type PoseLandmark, type RepEngineState, type RepPhase } from "./types";

export { POSE_IDX, SQUAT_THRESHOLDS };
export type { PoseLandmark };
export type SquatPhase = RepPhase;
export type PostureCue = PoseCue;
export type SquatCounterState = RepEngineState & { reachedBottom: boolean };

function toSquatState(state: RepEngineState): SquatCounterState {
  return {
    ...state,
    reachedBottom: state.reachedTarget,
  };
}

export function createSquatState(): SquatCounterState {
  return toSquatState(createEngineState(SQUAT_CONFIG));
}

export function computeKneeAngle(
  hip: PoseLandmark,
  knee: PoseLandmark,
  ankle: PoseLandmark,
  aspectRatio = 1
): number {
  return computeJointAngle(hip, knee, ankle, aspectRatio);
}

export { computeTorsoLeanAngle };

/**
 * Compatibility wrapper over the unified pose engine using `SQUAT_CONFIG`.
 * Preserves exact single-frame behavior for callers and tests (smoothing disabled unless live camera).
 */
export function processPoseLandmarks(
  prev: SquatCounterState,
  landmarks: PoseLandmark[] | null | undefined,
  aspectRatio = 1
): SquatCounterState {
  const next = processFrame(prev, SQUAT_CONFIG, landmarks, {
    aspectRatio,
    smoothingAlpha: 1,
  });
  return toSquatState(next);
}
