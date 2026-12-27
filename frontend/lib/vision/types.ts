export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export type RepPhase = "up" | "down" | "transition" | "hold";

export type TrackingMode = "auto_count" | "timed_hold" | "manual_only";

export type CameraView = "side" | "front" | "side_or_front" | "any";

export interface PoseCue {
  id: string;
  severity: "ok" | "warn" | "unknown";
  message: string;
  hinglish: string;
  highlightJoints: number[];
}

export interface JointTriplet {
  /** Proximal landmark (e.g. hip for knee angle, shoulder for elbow angle) */
  a: number;
  /** Vertex landmark (e.g. knee, elbow, hip) */
  vertex: number;
  /** Distal landmark (e.g. ankle, wrist, knee) */
  b: number;
}

export interface PostureCheckContext {
  landmarks: PoseLandmark[];
  aspectRatio: number;
  useLeft: boolean;
  leftVis: number;
  rightVis: number;
  phase: RepPhase;
  angle: number;
  torsoAngle: number | null;
  minVisibility: number;
}

export interface MovementConfig {
  /** Matches the `movement` field in backend/data/exercises.json */
  movement: string;
  label: string;
  mode: TrackingMode;
  cameraView: CameraView;
  cameraTip: string;
  minVisibility: number;
  smoothingAlpha: number;
  primaryJoints: {
    left: JointTriplet;
    right: JointTriplet;
  };
  /** Optional torso angle check joints (shoulder -> hip) */
  torsoJoints?: {
    left: { shoulder: number; hip: number };
    right: { shoulder: number; hip: number };
  };
  /** Thresholds for auto_count mode */
  repThresholds?: {
    /** Start/finish position (usually extended, e.g. 155° for squat) */
    startAngleDeg: number;
    /** Partial threshold to detect incomplete reps (e.g. 135° for squat) */
    partialAngleDeg: number;
    /** Target bottom/contracted threshold (e.g. 105° for squat) */
    targetAngleDeg: number;
    /** True when rep goes high->low->high (squat/curl); false for low->high->low (raises) */
    invertDirection?: boolean;
  };
  /** Thresholds for timed_hold mode */
  holdThresholds?: {
    minAngleDeg: number;
    maxAngleDeg: number;
    /** Minimum torso angle from vertical (e.g. 60° so plank only counts when horizontal) */
    minTorsoLeanDeg?: number;
    maxTorsoLeanDeg?: number;
  };
  /** Joints drawn in the skeleton overlay */
  overlayJoints: number[];
  overlayEdges: Array<[number, number]>;
  cues: {
    good: PoseCue;
    repDone: PoseCue;
    shallow: PoseCue;
    missingBody: string;
    lowLight: string;
  };
  checkPosture?: (ctx: PostureCheckContext) => PoseCue | null;
}

export interface RepEngineState {
  movement: string;
  count: number;
  holdSeconds: number;
  phase: RepPhase;
  reachedTarget: boolean;
  reachedPartial: boolean;
  lastAngle: number | null;
  smoothedAngle: number | null;
  torsoAngle: number | null;
  visible: boolean;
  warning: string | null;
  cue: PoseCue;
  lastTimestampMs: number | null;
}

// MediaPipe BlazePose landmark indices
export const POSE_IDX = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;
