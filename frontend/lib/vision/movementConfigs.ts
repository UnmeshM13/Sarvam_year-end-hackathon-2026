import { POSE_IDX, type MovementConfig, type PoseCue } from "./types";

export const SQUAT_THRESHOLDS = {
  minVisibility: 0.5,
  standingAngleDeg: 155,
  partialAngleDeg: 135,
  bottomAngleDeg: 105,
  maxTorsoLeanDeg: 45,
  maxHipTiltRatio: 0.08,
  minKneeToAnkleWidthRatio: 0.72,
};

export const LOWER_BODY_EDGES: Array<[number, number]> = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
  [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
  [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
  [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
];

export const LOWER_BODY_JOINTS: number[] = [
  POSE_IDX.LEFT_SHOULDER,
  POSE_IDX.RIGHT_SHOULDER,
  POSE_IDX.LEFT_HIP,
  POSE_IDX.RIGHT_HIP,
  POSE_IDX.LEFT_KNEE,
  POSE_IDX.RIGHT_KNEE,
  POSE_IDX.LEFT_ANKLE,
  POSE_IDX.RIGHT_ANKLE,
];

const SQUAT_GOOD: PoseCue = {
  id: "good",
  severity: "ok",
  message: "Good posture — keep moving smoothly.",
  hinglish: "Sahi posture hai — aaram se rep poora karo.",
  highlightJoints: [],
};

export const SQUAT_CONFIG: MovementConfig = {
  movement: "squat",
  label: "Squat",
  mode: "auto_count",
  cameraView: "side_or_front",
  cameraTip: "Side view checks depth & forward lean; front view checks knee cave & uneven hips.",
  minVisibility: SQUAT_THRESHOLDS.minVisibility,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_HIP, vertex: POSE_IDX.LEFT_KNEE, b: POSE_IDX.LEFT_ANKLE },
    right: { a: POSE_IDX.RIGHT_HIP, vertex: POSE_IDX.RIGHT_KNEE, b: POSE_IDX.RIGHT_ANKLE },
  },
  torsoJoints: {
    left: { shoulder: POSE_IDX.LEFT_SHOULDER, hip: POSE_IDX.LEFT_HIP },
    right: { shoulder: POSE_IDX.RIGHT_SHOULDER, hip: POSE_IDX.RIGHT_HIP },
  },
  repThresholds: {
    startAngleDeg: SQUAT_THRESHOLDS.standingAngleDeg,
    partialAngleDeg: SQUAT_THRESHOLDS.partialAngleDeg,
    targetAngleDeg: SQUAT_THRESHOLDS.bottomAngleDeg,
    invertDirection: false,
  },
  overlayJoints: LOWER_BODY_JOINTS,
  overlayEdges: LOWER_BODY_EDGES,
  cues: {
    good: SQUAT_GOOD,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Clean full rep! Stay steady on the next one.",
      hinglish: "Badhiya full rep! Agla bhi control se karo.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_depth",
      severity: "warn",
      message: "Go a bit deeper — bend closer to knee height before standing up.",
      hinglish: "Thoda aur neeche jaao, phir khade ho.",
      highlightJoints: [
        POSE_IDX.LEFT_HIP,
        POSE_IDX.RIGHT_HIP,
        POSE_IDX.LEFT_KNEE,
        POSE_IDX.RIGHT_KNEE,
      ],
    },
    missingBody: "Body not clearly visible. Check lighting and step back into frame.",
    lowLight: "Poor visibility or low light — make sure hips, knees, and ankles are in view.",
  },
  checkPosture({ landmarks, leftVis, rightVis, phase, torsoAngle, minVisibility }) {
    if (phase === "up") return null;

    if (torsoAngle !== null && torsoAngle > SQUAT_THRESHOLDS.maxTorsoLeanDeg) {
      return {
        id: "forward_lean",
        severity: "warn",
        message: "Keep your chest up — avoid leaning too far forward.",
        hinglish: "Seena upar rakho — zyada aage mat jhuko.",
        highlightJoints: [
          POSE_IDX.LEFT_SHOULDER,
          POSE_IDX.RIGHT_SHOULDER,
          POSE_IDX.LEFT_HIP,
          POSE_IDX.RIGHT_HIP,
        ],
      };
    }

    const bothSidesVisible = leftVis >= minVisibility && rightVis >= minVisibility;
    if (!bothSidesVisible) return null;

    const lHip = landmarks[POSE_IDX.LEFT_HIP];
    const rHip = landmarks[POSE_IDX.RIGHT_HIP];
    const lKnee = landmarks[POSE_IDX.LEFT_KNEE];
    const rKnee = landmarks[POSE_IDX.RIGHT_KNEE];
    const lAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
    const rAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];

    const ankleWidth = Math.abs(lAnkle.x - rAnkle.x);
    const kneeWidth = Math.abs(lKnee.x - rKnee.x);
    const hipTilt = Math.abs(lHip.y - rHip.y);

    if (ankleWidth > 0.08 && kneeWidth < ankleWidth * SQUAT_THRESHOLDS.minKneeToAnkleWidthRatio) {
      return {
        id: "knee_cave",
        severity: "warn",
        message: "Push your knees gently outward over your toes.",
        hinglish: "Ghutne bahar ki taraf rakho, andar mat girne do.",
        highlightJoints: [POSE_IDX.LEFT_KNEE, POSE_IDX.RIGHT_KNEE],
      };
    }

    if (hipTilt > SQUAT_THRESHOLDS.maxHipTiltRatio) {
      return {
        id: "uneven_hips",
        severity: "warn",
        message: "Keep both hips level and share weight evenly on both feet.",
        hinglish: "Dono pairon par barabar wazan rakho.",
        highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      };
    }

    return null;
  },
};

export const MOVEMENT_CONFIGS: Record<string, MovementConfig> = {
  squat: SQUAT_CONFIG,
};
