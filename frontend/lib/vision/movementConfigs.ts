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

export const UPPER_BODY_EDGES: Array<[number, number]> = [
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_ELBOW],
  [POSE_IDX.LEFT_ELBOW, POSE_IDX.LEFT_WRIST],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_ELBOW],
  [POSE_IDX.RIGHT_ELBOW, POSE_IDX.RIGHT_WRIST],
  [POSE_IDX.LEFT_SHOULDER, POSE_IDX.LEFT_HIP],
  [POSE_IDX.RIGHT_SHOULDER, POSE_IDX.RIGHT_HIP],
  [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
];

export const UPPER_BODY_JOINTS: number[] = [
  POSE_IDX.LEFT_SHOULDER,
  POSE_IDX.RIGHT_SHOULDER,
  POSE_IDX.LEFT_ELBOW,
  POSE_IDX.RIGHT_ELBOW,
  POSE_IDX.LEFT_WRIST,
  POSE_IDX.RIGHT_WRIST,
  POSE_IDX.LEFT_HIP,
  POSE_IDX.RIGHT_HIP,
];

export const FULL_BODY_EDGES: Array<[number, number]> = [
  ...UPPER_BODY_EDGES,
  [POSE_IDX.LEFT_HIP, POSE_IDX.LEFT_KNEE],
  [POSE_IDX.RIGHT_HIP, POSE_IDX.RIGHT_KNEE],
  [POSE_IDX.LEFT_KNEE, POSE_IDX.LEFT_ANKLE],
  [POSE_IDX.RIGHT_KNEE, POSE_IDX.RIGHT_ANKLE],
];

export const FULL_BODY_JOINTS: number[] = [
  ...UPPER_BODY_JOINTS,
  POSE_IDX.LEFT_KNEE,
  POSE_IDX.RIGHT_KNEE,
  POSE_IDX.LEFT_ANKLE,
  POSE_IDX.RIGHT_ANKLE,
];

const GOOD_CUE: PoseCue = {
  id: "good",
  severity: "ok",
  message: "Good posture — keep moving smoothly.",
  hinglish: "Sahi posture hai — aaram se rep poora karo.",
  highlightJoints: [],
};

// ── Batch (a): Squat & Lunge ─────────────────────────────────────────────────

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
    good: GOOD_CUE,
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

export const LUNGE_CONFIG: MovementConfig = {
  movement: "lunge",
  label: "Lunge",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view works best so the front knee bend and upright torso are clearly visible.",
  minVisibility: 0.5,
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
    startAngleDeg: 155,
    partialAngleDeg: 135,
    targetAngleDeg: 105,
    invertDirection: false,
  },
  overlayJoints: LOWER_BODY_JOINTS,
  overlayEdges: LOWER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Solid lunge rep! Keep your balance steady.",
      hinglish: "Badhiya lunge rep! Balance banaye rakho.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_lunge",
      severity: "warn",
      message: "Lower your back knee gently closer to the floor.",
      hinglish: "Pichla ghutna thoda aur neeche lao.",
      highlightJoints: [POSE_IDX.LEFT_KNEE, POSE_IDX.RIGHT_KNEE],
    },
    missingBody: "Step back so hips, knees, and ankles fit inside the frame.",
    lowLight: "Poor visibility — brighten the room and stand side-on.",
  },
  checkPosture({ phase, torsoAngle }) {
    if (phase === "up") return null;
    if (torsoAngle !== null && torsoAngle > 35) {
      return {
        id: "lunge_lean",
        severity: "warn",
        message: "Keep your torso tall instead of leaning over the front knee.",
        hinglish: "Seena seedha rakho, aage mat jhuko.",
        highlightJoints: [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER, POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      };
    }
    return null;
  },
};

// ── Batch (b): Push & Pull ───────────────────────────────────────────────────

export const HORIZONTAL_PUSH_CONFIG: MovementConfig = {
  movement: "horizontal_push",
  label: "Push / Press",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks elbow bend and straight body line clearly.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  repThresholds: {
    startAngleDeg: 155,
    partialAngleDeg: 125,
    targetAngleDeg: 95,
    invertDirection: false,
  },
  overlayJoints: FULL_BODY_JOINTS,
  overlayEdges: FULL_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Clean press rep! Keep core braced.",
      hinglish: "Sahi rep! Core tight rakho.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_push",
      severity: "warn",
      message: "Bend elbows closer to 90 degrees for a full range rep.",
      hinglish: "Kohni thoda aur modo, full range mein jao.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Position camera side-on so shoulder, elbow, and wrist are visible.",
    lowLight: "Poor visibility — ensure shoulders, elbows, and wrists are well lit.",
  },
};

export const VERTICAL_PUSH_CONFIG: MovementConfig = {
  movement: "vertical_push",
  label: "Overhead Press",
  mode: "auto_count",
  cameraView: "front",
  cameraTip: "Front view tracks both arms pressing overhead smoothly.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  torsoJoints: {
    left: { shoulder: POSE_IDX.LEFT_SHOULDER, hip: POSE_IDX.LEFT_HIP },
    right: { shoulder: POSE_IDX.RIGHT_SHOULDER, hip: POSE_IDX.RIGHT_HIP },
  },
  repThresholds: {
    startAngleDeg: 100,
    partialAngleDeg: 130,
    targetAngleDeg: 155,
    invertDirection: true,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Strong overhead press! Lower with control.",
      hinglish: "Badhiya press! Dheere se neeche lao.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_press",
      severity: "warn",
      message: "Press fully overhead without arching your lower back.",
      hinglish: "Haath poora upar le jao, kamar mat jhukao.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Stand facing the camera so shoulders, elbows, and wrists fit in frame.",
    lowLight: "Poor visibility — ensure arms and shoulders are clearly lit.",
  },
};

export const HORIZONTAL_PULL_CONFIG: MovementConfig = {
  movement: "horizontal_pull",
  label: "Row / Pull",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks elbow pull toward your ribs/hip.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  repThresholds: {
    startAngleDeg: 145,
    partialAngleDeg: 120,
    targetAngleDeg: 95,
    invertDirection: false,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Great pull! Squeeze shoulder blades gently.",
      hinglish: "Badhiya row! Back squeeze karo.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_row",
      severity: "warn",
      message: "Pull your elbow closer toward your ribs before extending.",
      hinglish: "Kohni thoda aur peeche kheencho.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Stand side-on so shoulder, elbow, and wrist are visible.",
    lowLight: "Poor visibility — brighten the area around your working arm.",
  },
};

export const VERTICAL_PULL_CONFIG: MovementConfig = {
  movement: "vertical_pull",
  label: "Vertical Pull",
  mode: "auto_count",
  cameraView: "front",
  cameraTip: "Front or slightly angled view tracks elbow drive downward.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  repThresholds: {
    startAngleDeg: 150,
    partialAngleDeg: 120,
    targetAngleDeg: 90,
    invertDirection: false,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Controlled vertical pull!",
      hinglish: "Sahi pull! Control banaye rakho.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_pulldown",
      severity: "warn",
      message: "Drive elbows further down toward your sides.",
      hinglish: "Kohni thoda aur neeche lao.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Make sure shoulders, elbows, and wrists stay inside frame.",
    lowLight: "Poor visibility — improve lighting for arm tracking.",
  },
};

// ── Batch (c): Curl, Triceps, Raises ─────────────────────────────────────────

export const ELBOW_FLEXION_CONFIG: MovementConfig = {
  movement: "elbow_flexion",
  label: "Bicep Curl",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks full elbow curl from straight down to shoulder height.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  torsoJoints: {
    left: { shoulder: POSE_IDX.LEFT_SHOULDER, hip: POSE_IDX.LEFT_HIP },
    right: { shoulder: POSE_IDX.RIGHT_SHOULDER, hip: POSE_IDX.RIGHT_HIP },
  },
  repThresholds: {
    startAngleDeg: 150,
    partialAngleDeg: 110,
    targetAngleDeg: 65,
    invertDirection: false,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Clean curl! Lower all the way down slowly.",
      hinglish: "Badhiya curl! Dheere se neeche lao.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_curl",
      severity: "warn",
      message: "Curl higher with elbows steady at your ribs.",
      hinglish: "Haath poora upar curl karo, kohni mat hilaao.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Stand side-on so shoulder, elbow, and wrist are visible.",
    lowLight: "Poor visibility — brighten the area around your arms.",
  },
  checkPosture({ phase, torsoAngle }) {
    if (phase === "up") return null;
    if (torsoAngle !== null && torsoAngle > 22) {
      return {
        id: "curl_swing",
        severity: "warn",
        message: "Avoid swinging your back — keep torso tall.",
        hinglish: "Kamar mat jhulaao, seedhe khade raho.",
        highlightJoints: [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER, POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
      };
    }
    return null;
  },
};

export const ELBOW_EXTENSION_CONFIG: MovementConfig = {
  movement: "elbow_extension",
  label: "Tricep Extension / Dip",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks elbow bend and lockout cleanly.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  repThresholds: {
    startAngleDeg: 100,
    partialAngleDeg: 130,
    targetAngleDeg: 155,
    invertDirection: true,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Solid tricep extension!",
      hinglish: "Badhiya tricep rep!",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_extension",
      severity: "warn",
      message: "Extend arms more fully while keeping upper arms steady.",
      hinglish: "Kohni poori seedhi karo, upper arm steady rakho.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Stand side-on so shoulder, elbow, and wrist are visible.",
    lowLight: "Poor visibility — ensure arms are clearly lit.",
  },
};

export const LATERAL_RAISE_CONFIG: MovementConfig = {
  movement: "lateral_raise",
  label: "Lateral Raise",
  mode: "auto_count",
  cameraView: "front",
  cameraTip: "Front view tracks both arms lifting to shoulder height.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_HIP, vertex: POSE_IDX.LEFT_SHOULDER, b: POSE_IDX.LEFT_ELBOW },
    right: { a: POSE_IDX.RIGHT_HIP, vertex: POSE_IDX.RIGHT_SHOULDER, b: POSE_IDX.RIGHT_ELBOW },
  },
  repThresholds: {
    startAngleDeg: 28,
    partialAngleDeg: 55,
    targetAngleDeg: 78,
    invertDirection: true,
  },
  overlayJoints: UPPER_BODY_JOINTS,
  overlayEdges: UPPER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Clean lateral raise! Lower slowly.",
      hinglish: "Sahi raise! Dheere se neeche lao.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_raise",
      severity: "warn",
      message: "Lift smoothly up to shoulder height.",
      hinglish: "Haath kandhe ki height tak uthao.",
      highlightJoints: [POSE_IDX.LEFT_SHOULDER, POSE_IDX.RIGHT_SHOULDER],
    },
    missingBody: "Stand facing the camera with space on both sides.",
    lowLight: "Poor visibility — ensure shoulders and elbows are well lit.",
  },
};

// ── Batch (d): Hinge, Calf Raise, Knee Flexion ───────────────────────────────

export const HINGE_CONFIG: MovementConfig = {
  movement: "hinge",
  label: "Hip Hinge / RDL",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks hip angle from tall standing to hinge.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_HIP, b: POSE_IDX.LEFT_KNEE },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_HIP, b: POSE_IDX.RIGHT_KNEE },
  },
  repThresholds: {
    startAngleDeg: 158,
    partialAngleDeg: 135,
    targetAngleDeg: 112,
    invertDirection: false,
  },
  overlayJoints: LOWER_BODY_JOINTS,
  overlayEdges: LOWER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Strong hip hinge! Keep spine neutral.",
      hinglish: "Badhiya hinge! Peeth seedhi rakho.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_hinge",
      severity: "warn",
      message: "Push hips a bit further back with a flat back.",
      hinglish: "Hips thoda aur peeche bhejo, peeth seedhi rakho.",
      highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
    },
    missingBody: "Stand side-on so shoulder, hip, and knee are visible.",
    lowLight: "Poor visibility — improve lighting along your side profile.",
  },
};

export const MANUAL_ONLY_CONFIG: MovementConfig = {
  movement: "manual_only",
  label: "Manual Log Only",
  mode: "manual_only",
  cameraView: "any",
  cameraTip: "Use manual logging for this exercise — single-camera tracking would not be reliable.",
  minVisibility: 0.5,
  smoothingAlpha: 1,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_HIP, vertex: POSE_IDX.LEFT_KNEE, b: POSE_IDX.LEFT_ANKLE },
    right: { a: POSE_IDX.RIGHT_HIP, vertex: POSE_IDX.RIGHT_KNEE, b: POSE_IDX.RIGHT_ANKLE },
  },
  overlayJoints: [],
  overlayEdges: [],
  cues: {
    good: GOOD_CUE,
    repDone: GOOD_CUE,
    shallow: GOOD_CUE,
    missingBody: "Manual logging only.",
    lowLight: "Manual logging only.",
  },
};

// ── Batch (e): Core Holds ────────────────────────────────────────────────────

export const CORE_HOLD_CONFIG: MovementConfig = {
  movement: "core_brace",
  label: "Plank (Timed Hold)",
  mode: "timed_hold",
  cameraView: "side",
  cameraTip: "Side view tracks horizontal straight shoulder–hip–ankle line for timed holds.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_HIP, b: POSE_IDX.LEFT_ANKLE },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_HIP, b: POSE_IDX.RIGHT_ANKLE },
  },
  torsoJoints: {
    left: { shoulder: POSE_IDX.LEFT_SHOULDER, hip: POSE_IDX.LEFT_HIP },
    right: { shoulder: POSE_IDX.RIGHT_SHOULDER, hip: POSE_IDX.RIGHT_HIP },
  },
  holdThresholds: {
    minAngleDeg: 155,
    maxAngleDeg: 185,
    minTorsoLeanDeg: 60,
  },
  overlayJoints: FULL_BODY_JOINTS,
  overlayEdges: FULL_BODY_EDGES,
  cues: {
    good: {
      id: "good",
      severity: "ok",
      message: "Solid horizontal plank — keep breathing steadily!",
      hinglish: "Body seedhi horizontal line mein hai — saans lete raho!",
      highlightJoints: [],
    },
    repDone: GOOD_CUE,
    shallow: {
      id: "plank_sag",
      severity: "warn",
      message: "Get horizontal and align hips with shoulders and ankles.",
      hinglish: "Floor par horizontal raho aur hips seedhi line mein lao.",
      highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
    },
    missingBody: "Place camera side-on so shoulder, hip, and ankle fit in frame.",
    lowLight: "Poor visibility — brighten floor area for plank tracking.",
  },
};

export const GLUTE_BRIDGE_CONFIG: MovementConfig = {
  movement: "glute_bridge",
  label: "Glute Bridge",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view on floor tracks hips lifting from floor to straight bridge.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_HIP, b: POSE_IDX.LEFT_KNEE },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_HIP, b: POSE_IDX.RIGHT_KNEE },
  },
  repThresholds: {
    startAngleDeg: 135,
    partialAngleDeg: 150,
    targetAngleDeg: 162,
    invertDirection: true,
  },
  overlayJoints: LOWER_BODY_JOINTS,
  overlayEdges: LOWER_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Strong glute bridge! Lower hips with control.",
      hinglish: "Badhiya glute bridge! Hips dheere se neeche lao.",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_hinge",
      severity: "warn",
      message: "Lift hips higher until thighs and torso form a straight line.",
      hinglish: "Hips thoda aur upar uthao.",
      highlightJoints: [POSE_IDX.LEFT_HIP, POSE_IDX.RIGHT_HIP],
    },
    missingBody: "Place camera side-on so shoulder, hip, and knee are visible on the mat.",
    lowLight: "Poor visibility — brighten floor area for glute bridge tracking.",
  },
};

export const PIKE_PUSH_UP_CONFIG: MovementConfig = {
  movement: "pike_push_up",
  label: "Pike Push-Up",
  mode: "auto_count",
  cameraView: "side",
  cameraTip: "Side view tracks arms bending in inverted-V from straight to 100° and back.",
  minVisibility: 0.5,
  smoothingAlpha: 0.45,
  primaryJoints: {
    left: { a: POSE_IDX.LEFT_SHOULDER, vertex: POSE_IDX.LEFT_ELBOW, b: POSE_IDX.LEFT_WRIST },
    right: { a: POSE_IDX.RIGHT_SHOULDER, vertex: POSE_IDX.RIGHT_ELBOW, b: POSE_IDX.RIGHT_WRIST },
  },
  repThresholds: {
    startAngleDeg: 155,
    partialAngleDeg: 125,
    targetAngleDeg: 100,
    invertDirection: false,
  },
  overlayJoints: FULL_BODY_JOINTS,
  overlayEdges: FULL_BODY_EDGES,
  cues: {
    good: GOOD_CUE,
    repDone: {
      id: "good",
      severity: "ok",
      message: "Clean pike push-up rep!",
      hinglish: "Badhiya pike push-up rep!",
      highlightJoints: [],
    },
    shallow: {
      id: "shallow_push",
      severity: "warn",
      message: "Bend elbows deeper toward the floor before pressing back up.",
      hinglish: "Kohni thoda aur modo, phir upar press karo.",
      highlightJoints: [POSE_IDX.LEFT_ELBOW, POSE_IDX.RIGHT_ELBOW],
    },
    missingBody: "Place camera side-on so shoulder, elbow, and wrist fit in frame.",
    lowLight: "Poor visibility — brighten floor area for pike push-up tracking.",
  },
};

export const MOVEMENT_CONFIGS: Record<string, MovementConfig> = {
  squat: SQUAT_CONFIG,
  lunge: LUNGE_CONFIG,
  horizontal_push: HORIZONTAL_PUSH_CONFIG,
  vertical_push: VERTICAL_PUSH_CONFIG,
  pike_push_up: PIKE_PUSH_UP_CONFIG,
  horizontal_pull: HORIZONTAL_PULL_CONFIG,
  vertical_pull: VERTICAL_PULL_CONFIG,
  elbow_flexion: ELBOW_FLEXION_CONFIG,
  elbow_extension: ELBOW_EXTENSION_CONFIG,
  lateral_raise: LATERAL_RAISE_CONFIG,
  hinge: HINGE_CONFIG,
  glute_bridge: GLUTE_BRIDGE_CONFIG,
  core_brace: CORE_HOLD_CONFIG,
  calf_raise: MANUAL_ONLY_CONFIG,
  knee_flexion: MANUAL_ONLY_CONFIG,
};
