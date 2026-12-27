import { MANUAL_ONLY_CONFIG, MOVEMENT_CONFIGS } from "./movementConfigs";
import type { MovementConfig, TrackingMode } from "./types";

export interface ExerciseTrackingEntry {
  slug: string;
  name: string;
  movement: string;
  configKey?: string;
  trackingMode: TrackingMode;
  isWeighted: boolean;
  manualReason?: string;
}

const RAW_EXERCISE_TRACKING_LIST: Array<Omit<ExerciseTrackingEntry, "isWeighted"> & { isWeighted?: boolean }> = [
  // Batch (a): squat & lunge
  { slug: "bodyweight-squat", name: "Bodyweight Squat", movement: "squat", trackingMode: "auto_count" },
  { slug: "goblet-squat", name: "Goblet Squat", movement: "squat", trackingMode: "auto_count" },
  { slug: "barbell-back-squat", name: "Barbell Back Squat", movement: "squat", trackingMode: "auto_count" },
  { slug: "kettlebell-goblet-squat", name: "Kettlebell Goblet Squat", movement: "squat", trackingMode: "auto_count" },
  {
    slug: "leg-press-machine",
    name: "Leg Press Machine",
    movement: "squat",
    trackingMode: "manual_only",
    manualReason: "Seated sled frame commonly hides hip and ankle joints.",
  },
  { slug: "reverse-lunge", name: "Reverse Lunge", movement: "lunge", trackingMode: "auto_count" },
  { slug: "dumbbell-reverse-lunge", name: "Dumbbell Reverse Lunge", movement: "lunge", trackingMode: "auto_count" },

  // Batch (b): push & pull
  { slug: "push-up", name: "Push-Up", movement: "horizontal_push", trackingMode: "auto_count" },
  { slug: "incline-push-up", name: "Incline Push-Up", movement: "horizontal_push", trackingMode: "auto_count" },
  {
    slug: "barbell-bench-press",
    name: "Barbell Bench Press",
    movement: "horizontal_push",
    trackingMode: "manual_only",
    manualReason: "Barbell plates and supine bench angle occlude elbows and wrists.",
  },
  {
    slug: "dumbbell-bench-press",
    name: "Dumbbell Bench Press",
    movement: "horizontal_push",
    trackingMode: "manual_only",
    manualReason: "Supine bench angle hides elbow lockout from a single camera.",
  },
  {
    slug: "dumbbell-floor-press",
    name: "Dumbbell Floor Press",
    movement: "horizontal_push",
    trackingMode: "manual_only",
    manualReason: "Floor-lying angle makes wrist/elbow tracking unreliable.",
  },
  { slug: "cable-chest-press", name: "Cable Chest Press", movement: "horizontal_push", trackingMode: "auto_count" },
  {
    slug: "chest-press-machine",
    name: "Chest Press Machine",
    movement: "horizontal_push",
    trackingMode: "manual_only",
    manualReason: "Machine arms obstruct shoulder and elbow landmarks.",
  },
  { slug: "dumbbell-shoulder-press", name: "Dumbbell Shoulder Press", movement: "vertical_push", trackingMode: "auto_count" },
  { slug: "pike-push-up", name: "Pike Push-Up", movement: "vertical_push", configKey: "pike_push_up", trackingMode: "auto_count" },
  { slug: "dumbbell-row", name: "One-Arm Dumbbell Row", movement: "horizontal_pull", trackingMode: "auto_count" },
  { slug: "barbell-bent-over-row", name: "Barbell Bent-Over Row", movement: "horizontal_pull", trackingMode: "auto_count" },
  { slug: "seated-cable-row", name: "Seated Cable Row", movement: "horizontal_pull", trackingMode: "auto_count" },
  { slug: "inverted-row", name: "Inverted Row", movement: "horizontal_pull", trackingMode: "auto_count" },
  {
    slug: "prone-y-t-raise",
    name: "Prone Floor T-Raise",
    movement: "horizontal_pull",
    trackingMode: "manual_only",
    manualReason: "Face-down floor angle has low single-camera joint visibility.",
  },
  { slug: "lat-pulldown", name: "Lat Pulldown", movement: "vertical_pull", trackingMode: "auto_count" },
  { slug: "pull-up", name: "Pull-Up", movement: "vertical_pull", trackingMode: "auto_count" },

  // Batch (c): curl, triceps, raises
  { slug: "dumbbell-bicep-curl", name: "Dumbbell Bicep Curl", movement: "elbow_flexion", trackingMode: "auto_count" },
  { slug: "cable-bicep-curl", name: "Cable Bicep Curl", movement: "elbow_flexion", trackingMode: "auto_count" },
  { slug: "cable-tricep-pushdown", name: "Cable Tricep Pushdown", movement: "elbow_extension", trackingMode: "auto_count" },
  { slug: "dumbbell-tricep-extension", name: "Dumbbell Overhead Tricep Extension", movement: "elbow_extension", trackingMode: "auto_count" },
  { slug: "bench-dip", name: "Bench Dip", movement: "elbow_extension", trackingMode: "auto_count" },
  { slug: "dumbbell-lateral-raise", name: "Dumbbell Lateral Raise", movement: "lateral_raise", trackingMode: "auto_count" },
  { slug: "cable-lateral-raise", name: "Cable Lateral Raise", movement: "lateral_raise", trackingMode: "auto_count" },

  // Batch (d): hinge, calf, knee flexion
  { slug: "dumbbell-romanian-deadlift", name: "Dumbbell Romanian Deadlift", movement: "hinge", trackingMode: "auto_count" },
  { slug: "barbell-romanian-deadlift", name: "Barbell Romanian Deadlift", movement: "hinge", trackingMode: "auto_count" },
  { slug: "glute-bridge", name: "Glute Bridge", movement: "hinge", configKey: "glute_bridge", trackingMode: "auto_count" },
  { slug: "kettlebell-swing", name: "Kettlebell Hinge Swing", movement: "hinge", trackingMode: "auto_count" },
  {
    slug: "calf-raise",
    name: "Standing Calf Raise",
    movement: "calf_raise",
    trackingMode: "manual_only",
    manualReason: "Small ankle rise is too noisy on a single phone camera to count accurately.",
  },
  {
    slug: "leg-curl-machine",
    name: "Seated Leg Curl Machine",
    movement: "knee_flexion",
    trackingMode: "manual_only",
    manualReason: "Machine pads hide the knee pivot joint.",
  },

  // Batch (e): core holds & alternating moves
  { slug: "plank", name: "Forearm Plank", movement: "core_brace", trackingMode: "timed_hold" },
  {
    slug: "dead-bug",
    name: "Dead Bug",
    movement: "core_brace",
    trackingMode: "manual_only",
    manualReason: "Alternating floor arm/leg moves frequently self-occlude.",
  },
];

const BODYWEIGHT_ONLY_SLUGS = new Set([
  "bodyweight-squat",
  "reverse-lunge",
  "push-up",
  "incline-push-up",
  "pike-push-up",
  "inverted-row",
  "prone-y-t-raise",
  "pull-up",
  "bench-dip",
  "glute-bridge",
  "calf-raise",
  "plank",
  "dead-bug",
]);

export const EXERCISE_TRACKING_LIST: ExerciseTrackingEntry[] = RAW_EXERCISE_TRACKING_LIST.map(
  (entry) => ({
    ...entry,
    isWeighted: entry.isWeighted ?? !BODYWEIGHT_ONLY_SLUGS.has(entry.slug),
  })
);

export function buildCameraSetPayload(params: {
  entry: ExerciseTrackingEntry;
  repsOrSeconds: number;
  weightInput: string;
}):
  | { ok: true; weightKg: number; reps?: number; durationSeconds?: number }
  | { ok: false; error: string } {
  const { entry, repsOrSeconds, weightInput } = params;
  const value = Math.max(0, Math.round(repsOrSeconds));
  if (value < 1) {
    return {
      ok: false,
      error:
        entry.trackingMode === "timed_hold"
          ? "Hold for at least 1 second before saving."
          : "Complete or add at least 1 rep before saving.",
    };
  }

  let weightKg = 0;
  if (entry.isWeighted) {
    const trimmed = String(weightInput ?? "").trim();
    const parsedWeight = Number(trimmed);
    if (!trimmed || !Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      return {
        ok: false,
        error: `Enter the weight in kg for ${entry.name} before saving.`,
      };
    }
    weightKg = parsedWeight;
  } else {
    const optionalWeight = Number(String(weightInput ?? "").trim());
    weightKg = Number.isFinite(optionalWeight) && optionalWeight > 0 ? optionalWeight : 0;
  }

  if (entry.trackingMode === "timed_hold") {
    return { ok: true, weightKg, durationSeconds: value };
  }
  return { ok: true, weightKg, reps: value };
}

export const EXERCISE_TRACKING_MAP: Record<string, ExerciseTrackingEntry> = Object.fromEntries(
  EXERCISE_TRACKING_LIST.map((entry) => [entry.slug, entry])
);

export const TRACKING_MODE_LABEL: Record<TrackingMode, string> = {
  auto_count: "Auto count",
  timed_hold: "Timed hold",
  manual_only: "Manual only",
};

export function resolveMovementConfig(exerciseId: string): MovementConfig {
  const entry = EXERCISE_TRACKING_MAP[exerciseId];
  if (!entry || entry.trackingMode === "manual_only") {
    return {
      ...MANUAL_ONLY_CONFIG,
      label: entry?.name || "Manual Log Only",
      cameraTip: entry?.manualReason || MANUAL_ONLY_CONFIG.cameraTip,
    };
  }
  const base = MOVEMENT_CONFIGS[entry.configKey || entry.movement];
  if (!base) {
    return { ...MANUAL_ONLY_CONFIG, label: entry.name };
  }
  return {
    ...base,
    label: entry.name,
    mode: entry.trackingMode,
  };
}
