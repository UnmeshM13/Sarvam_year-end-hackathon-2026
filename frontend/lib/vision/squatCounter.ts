export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export type SquatPhase = "up" | "down" | "transition";

export interface PostureCue {
  id: "good" | "forward_lean" | "shallow_depth" | "knee_cave" | "uneven_hips";
  severity: "ok" | "warn";
  message: string;
  hinglish: string;
  highlightJoints: number[];
}

export interface SquatCounterState {
  count: number;
  phase: SquatPhase;
  reachedBottom: boolean;
  reachedPartial: boolean;
  lastAngle: number | null;
  torsoAngle: number | null;
  visible: boolean;
  warning: string | null;
  cue: PostureCue;
}

export const SQUAT_THRESHOLDS = {
  minVisibility: 0.5,
  standingAngleDeg: 155,
  partialAngleDeg: 135,
  bottomAngleDeg: 105,
  maxTorsoLeanDeg: 45,
  maxHipTiltRatio: 0.08,
  minKneeToAnkleWidthRatio: 0.72,
};

// MediaPipe BlazePose landmark indices
export const POSE_IDX = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
};

const GOOD_CUE: PostureCue = {
  id: "good",
  severity: "ok",
  message: "Good posture — keep moving smoothly.",
  hinglish: "Sahi posture hai — aaram se rep poora karo.",
  highlightJoints: [],
};

export function createSquatState(): SquatCounterState {
  return {
    count: 0,
    phase: "up",
    reachedBottom: false,
    reachedPartial: false,
    lastAngle: null,
    torsoAngle: null,
    visible: false,
    warning: "Stand back so your shoulders, hips, knees, and ankles are visible.",
    cue: GOOD_CUE,
  };
}

export function computeKneeAngle(
  hip: PoseLandmark,
  knee: PoseLandmark,
  ankle: PoseLandmark,
  aspectRatio = 1
): number {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const v1x = (hip.x - knee.x) * safeAspect;
  const v1y = hip.y - knee.y;
  const v2x = (ankle.x - knee.x) * safeAspect;
  const v2y = ankle.y - knee.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 === 0 || mag2 === 0) return 180;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Angle of torso from vertical (0° = upright, 90° = horizontal).
 * Scales horizontal delta by video aspect ratio (width / height).
 */
export function computeTorsoLeanAngle(
  shoulder: PoseLandmark,
  hip: PoseLandmark,
  aspectRatio = 1
): number {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const dx = Math.abs(shoulder.x - hip.x) * safeAspect;
  const dy = Math.abs(hip.y - shoulder.y);
  if (dy === 0 && dx === 0) return 0;
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

function sideVisibility(landmarks: PoseLandmark[], indices: number[]): number {
  const values = indices.map((i) => landmarks[i]?.visibility ?? 0);
  return Math.min(...values);
}

/**
 * Counts FULL squat cycles only (standing >=155° -> bottom <=105° -> standing >=155°)
 * and emits real-time posture cues (torso lean, shallow depth, knee cave, uneven hips).
 */
export function processPoseLandmarks(
  prev: SquatCounterState,
  landmarks: PoseLandmark[] | null | undefined,
  aspectRatio = 1
): SquatCounterState {
  if (!landmarks) {
    return {
      ...prev,
      visible: false,
      warning: "No person detected. Make sure you're facing the camera with good lighting.",
    };
  }

  // MediaPipe returns exactly 33 landmarks per detected person (0-32)
  // We require at least 29 to avoid false negatives from partial detections
  if (landmarks.length < 29) {
    return {
      ...prev,
      visible: false,
      warning: "Body not clearly visible. Check lighting and step back into frame.",
    };
  }

  const leftVis = sideVisibility(landmarks, [
    POSE_IDX.LEFT_HIP,
    POSE_IDX.LEFT_KNEE,
    POSE_IDX.LEFT_ANKLE,
  ]);
  const rightVis = sideVisibility(landmarks, [
    POSE_IDX.RIGHT_HIP,
    POSE_IDX.RIGHT_KNEE,
    POSE_IDX.RIGHT_ANKLE,
  ]);
  const useLeft = leftVis >= rightVis;
  const bestVis = Math.max(leftVis, rightVis);

  if (bestVis < SQUAT_THRESHOLDS.minVisibility) {
    return {
      ...prev,
      visible: false,
      warning: "Poor visibility or low light — make sure hips, knees, and ankles are in view.",
    };
  }

  const hip = landmarks[useLeft ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
  const knee = landmarks[useLeft ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
  const ankle = landmarks[useLeft ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];
  const shoulder = landmarks[useLeft ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
  const angle = Math.round(computeKneeAngle(hip, knee, ankle, aspectRatio));

  const shoulderVis = shoulder?.visibility ?? 0;
  const torsoAngle =
    shoulder && shoulderVis >= SQUAT_THRESHOLDS.minVisibility
      ? Math.round(computeTorsoLeanAngle(shoulder, hip, aspectRatio))
      : null;

  let { count, phase, reachedBottom, reachedPartial } = prev;
  let cue: PostureCue = GOOD_CUE;

  if (angle <= SQUAT_THRESHOLDS.bottomAngleDeg) {
    phase = "down";
    reachedBottom = true;
    reachedPartial = false;
  } else if (angle >= SQUAT_THRESHOLDS.standingAngleDeg) {
    if (reachedBottom) {
      count += 1;
      cue = {
        id: "good",
        severity: "ok",
        message: "Clean full rep! Stay steady on the next one.",
        hinglish: "Badhiya full rep! Agla bhi control se karo.",
        highlightJoints: [],
      };
    } else if (reachedPartial) {
      cue = {
        id: "shallow_depth",
        severity: "warn",
        message: "Go a bit deeper — bend closer to knee height before standing up.",
        hinglish: "Thoda aur neeche jaao, phir khade ho.",
        highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP, POSE_IDX.LEFT_KNEE, POSE_IDX.RIGHT_KNEE],
      };
    }
    phase = "up";
    reachedBottom = false;
    reachedPartial = false;
  } else {
    phase = "transition";
    if (!reachedBottom && angle <= SQUAT_THRESHOLDS.partialAngleDeg) {
      reachedPartial = true;
    }
  }

  // Real-time posture checks while descending / at bottom / mid-rep
  if (phase !== "up") {
    const bothSidesVisible =
      leftVis >= SQUAT_THRESHOLDS.minVisibility &&
      rightVis >= SQUAT_THRESHOLDS.minVisibility;

    if (torsoAngle !== null && torsoAngle > SQUAT_THRESHOLDS.maxTorsoLeanDeg) {
      cue = {
        id: "forward_lean",
        severity: "warn",
        message: "Keep your chest up — avoid leaning too far forward.",
        hinglish: "Seena upar rakho — zyada aage mat jhuko.",
        highlightJoints: [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER, POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      };
    } else if (bothSidesVisible) {
      const lHip = landmarks[POSE_IDX.LEFT_HIP];
      const rHip = landmarks[POSE_IDX.RIGHT_HIP];
      const lKnee = landmarks[POSE_IDX.LEFT_KNEE];
      const rKnee = landmarks[POSE_IDX.RIGHT_KNEE];
      const lAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
      const rAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];

      const ankleWidth = Math.abs(lAnkle.x - rAnkle.x);
      const kneeWidth = Math.abs(lKnee.x - rKnee.x);
      const hipTilt = Math.abs(lHip.y - rHip.y);

      // Front-view check: meaningful ankle width means user is facing the camera
      if (ankleWidth > 0.08 && kneeWidth < ankleWidth * SQUAT_THRESHOLDS.minKneeToAnkleWidthRatio) {
        cue = {
          id: "knee_cave",
          severity: "warn",
          message: "Push your knees gently outward over your toes.",
          hinglish: "Ghutne bahar ki taraf rakho, andar mat girne do.",
          highlightJoints: [POSE_IDX.LEFT_KNEE, POSE_IDX.RIGHT_KNEE],
        };
      } else if (hipTilt > SQUAT_THRESHOLDS.maxHipTiltRatio) {
        cue = {
          id: "uneven_hips",
          severity: "warn",
          message: "Keep both hips level and share weight evenly on both feet.",
          hinglish: "Dono pairon par barabar wazan rakho.",
          highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
        };
      }
    }
  }

  return {
    count,
    phase,
    reachedBottom,
    reachedPartial,
    lastAngle: angle,
    torsoAngle,
    visible: true,
    warning: null,
    cue,
  };
}
