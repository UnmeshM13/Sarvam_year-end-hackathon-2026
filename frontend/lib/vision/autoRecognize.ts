import { computeTorsoLeanAngle, sideVisibility } from "./geometry";
import { POSE_IDX, type PoseLandmark } from "./types";

export interface AutoRecognizeSuggestion {
  movement: string;
  suggestedExerciseId: string;
  label: string;
  confidence: number;
  reason: string;
}

/**
 * Conservative movement suggestion helper.
 * Returns `null` when uncertain, joints are hidden, or posture is ambiguous.
 * UI must ALWAYS ask the user before switching — never switch silently.
 */
export function suggestMovementFromPose(
  landmarks: PoseLandmark[] | null | undefined,
  aspectRatio = 1,
  currentMovement?: string
): AutoRecognizeSuggestion | null {
  if (!landmarks || landmarks.length < 29) return null;

  const coreVis = Math.min(
    sideVisibility(landmarks, [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE]),
    1
  );
  const rightVis = sideVisibility(landmarks, [
    POSE_IDX.RIGHT_SHOULDER,
    POSE_IDX.RIGHT_HIP,
    POSE_IDX.RIGHT_KNEE,
  ]);
  const bestVis = Math.max(coreVis, rightVis);
  if (bestVis < 0.65) return null;

  const useLeft = coreVis >= rightVis;
  const shoulder = landmarks[useLeft ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
  const hip = landmarks[useLeft ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
  const wrist = landmarks[useLeft ? POSE_IDX.LEFT_WRIST : POSE_IDX.RIGHT_WRIST];
  const torsoLean = computeTorsoLeanAngle(shoulder, hip, aspectRatio);

  // Horizontal body posture (near 65°-90° from vertical) -> Plank / Push-Up
  if (torsoLean >= 68 && torsoLean <= 105) {
    if (currentMovement === "core_brace" || currentMovement === "horizontal_push") {
      return null;
    }
    return {
      movement: "core_brace",
      suggestedExerciseId: "plank",
      label: "Forearm Plank",
      confidence: 0.72,
      reason: "Horizontal body line detected — looks like a plank or push-up.",
    };
  }

  // Arms clearly raised above shoulder height while upright -> Overhead press
  if (
    torsoLean < 25 &&
    (wrist?.visibility ?? 0) >= 0.65 &&
    wrist.y < shoulder.y - 0.12 &&
    currentMovement !== "vertical_push" &&
    currentMovement !== "vertical_pull"
  ) {
    return {
      movement: "vertical_push",
      suggestedExerciseId: "dumbbell-shoulder-press",
      label: "Dumbbell Shoulder Press",
      confidence: 0.68,
      reason: "Wrists raised overhead while standing upright.",
    };
  }

  return null;
}
