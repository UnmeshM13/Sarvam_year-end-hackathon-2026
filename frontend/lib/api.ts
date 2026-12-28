export interface UserProfile {
  isAdult: boolean;
  mode?: "gym" | "home";
  goal: "fat_loss" | "recomposition" | "muscle" | "strength" | "fitness" | "general";
  language: string;
  dietPref: "veg" | "non_veg" | "eggetarian" | "vegan" | "any";
  equipment: string[];
  homeEquipment?: string[];
  hideCalories: boolean;
  beginnerMode: boolean;
  workoutDays?: string[];
  preferredTime?: string;
  timezone?: string;
}

export interface ConsistencySummary {
  schedule: {
    workoutDays: string[];
    preferredTime: string;
    timezone: string;
  };
  weeklyGoal: number;
  thisWeek: {
    completed: number;
    goal: number;
    remaining: number;
  };
  streakWorkouts: number;
  streakDays: number;
  missedWeek: boolean;
  easierRestart: {
    active: boolean;
    suggestedMinutes: number | null;
    headline: string | null;
    message: string | null;
  };
}

export interface CalendarDayWorkout {
  _id: string;
  title: string;
  mode: "gym" | "home";
  status: string;
  minutesAvailable: number;
  addedManually?: boolean;
  progressNote?: WorkoutProgressNote | null;
  progressStats?: WorkoutProgressStats | null;
  sets: SetLogItem[];
}

export interface CalendarDayEntry {
  dateKey: string;
  dayOfMonth: number;
  weekday: string;
  isPlanned: boolean;
  state: "done" | "partly_done" | "missed" | "rest";
  editable?: boolean;
  deadlineText?: string;
  lockMessage?: string;
  workouts: CalendarDayWorkout[];
}

export interface CalendarMonthResponse {
  month: string;
  timezone: string;
  signupDateKey: string;
  todayKey: string;
  leadingEmptyDays: number;
  days: CalendarDayEntry[];
}

export interface UserData {
  id: string;
  email: string;
  role: "user" | "admin";
  isDemo?: boolean;
  profile: UserProfile;
}

export interface PlanExercise {
  exerciseId: string;
  name: string;
  muscles: string[];
  equipment: string[];
  movement: string;
  compound: boolean;
  sets: number;
  repRange: { min: number; max: number };
  restSeconds: number;
  cues: string[];
  rampUpNote?: string | null;
  lastWeightKg?: number | null;
  suggestedWeightKg?: number | null;
  progressionAction?: "increase" | "keep" | "reduce" | "baseline";
  progressionReason?: string | null;
}

export interface ProgressionHistoryPoint {
  workoutId: string;
  date: string;
  maxWeightKg: number;
  avgReps: number;
  totalReps: number;
  avgDurationSeconds?: number;
  totalDurationSeconds?: number;
  setsCount: number;
  avgRpe: number | null;
  avgRir: number | null;
  hadDiscomfort: boolean;
}

export interface ProgressionEntry {
  exerciseId: string;
  name: string;
  action: "increase" | "keep" | "reduce" | "baseline";
  isTimed?: boolean;
  lastWeightKg: number | null;
  suggestedWeightKg: number | null;
  lastDurationSeconds?: number | null;
  suggestedDurationSeconds?: number | null;
  targetDurationRange?: { min: number; max: number } | null;
  targetRepRange?: { min: number; max: number } | null;
  reason: string;
  sessionsAnalyzed: number;
  history: ProgressionHistoryPoint[];
}

export interface ProgressionResponse {
  config: {
    weightStepKg: number;
    sessionsToIncrease: number;
    minRirToIncrease: number;
    comebackDaysThreshold: number;
  };
  daysSinceLastWorkout: number;
  comebackMode: boolean;
  exercises: ProgressionEntry[];
  disclaimer: string;
}

export interface WorkoutPlan {
  mode?: "gym" | "home";
  title: string;
  focus: string;
  minutesAvailable: number;
  estimatedMinutes: number;
  warmup: {
    minutes: number;
    steps: string[];
  };
  exercises: PlanExercise[];
  comebackMode: boolean;
  comebackMessage?: string | null;
  trimmedReason?: string | null;
  modifications?: string[];
  coachNote?: string;
  speechText?: string;
  foodGuidance: {
    preWorkout: string;
    postWorkout: string;
    hydration: string;
    caloriesShown: boolean;
  };
  source: string;
}

export interface SetLogItem {
  _id?: string;
  exerciseId: string;
  setNo: number;
  weightKg: number;
  reps?: number;
  durationSeconds?: number;
  rpe?: number;
  rir?: number;
  clientEventId: string;
  addedManually?: boolean;
  createdAt?: string;
}

export interface WorkoutExerciseProgressStat {
  exerciseId: string;
  name: string;
  sets: number;
  plannedSets: number | null;
  completedSets: number;
  totalReps: number;
  totalHoldSeconds: number;
  topWeightKg: number;
  previousTopWeightKg: number | null;
  previousTotalReps: number | null;
  previousTotalHoldSeconds: number | null;
  weightDeltaKg: number | null;
  repsDelta: number | null;
  holdSecondsDelta: number | null;
  status: "first_session" | "improved" | "dropped" | "same";
}

export interface WorkoutProgressStats {
  computedAt: string;
  totalSets: number;
  exercises: WorkoutExerciseProgressStat[];
}

export interface WorkoutProgressNote {
  text: string;
  source: "sarvam" | "template";
  language?: string;
  updatedAt?: string;
}

export interface WorkoutRecord {
  _id: string;
  minutesAvailable: number;
  mode?: "gym" | "home";
  plan: WorkoutPlan | null;
  status: "planned" | "active" | "paused" | "abandoned" | "done" | "stopped";
  currentExerciseId?: string | null;
  exerciseState?: {
    selectedIdx?: number;
    effortPromptedIds?: string[];
  };
  restEndsAt?: string | null;
  completedAt?: string | null;
  stoppedReason?: string | null;
  addedManually?: boolean;
  equipmentUnavailable?: { equipment: string; expiresAt: string }[];
  sets?: SetLogItem[];
  progressStats?: WorkoutProgressStats | null;
  progressNote?: WorkoutProgressNote | null;
  journal?: {
    text: string;
    rawTranscript?: string | null;
    source?: "dictate" | "manual";
    updatedAt?: string;
  } | null;
  createdAt: string;
  updatedAt?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(path, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Cannot reach server. Check your internet connection and try again.", 0);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 429) {
      throw new ApiError(
        data?.error || "Too many requests right now. Please wait a moment and try again.",
        429
      );
    }
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export const EQUIPMENT_OPTIONS = [
  { id: "bodyweight", label: "Bodyweight" },
  { id: "dumbbells", label: "Dumbbells" },
  { id: "barbell", label: "Barbell" },
  { id: "bench", label: "Bench" },
  { id: "cable", label: "Cable Machine" },
  { id: "machine", label: "Gym Machines" },
  { id: "pullup_bar", label: "Pull-up Bar" },
  { id: "kettlebell", label: "Kettlebell" },
];
