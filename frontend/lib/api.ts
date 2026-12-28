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
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function redirectIfAdultRequired(
  status: number,
  data: { code?: string } | null | undefined
): boolean {
  if (status === 403 && data?.code === "ADULT_REQUIRED") {
    if (typeof window !== "undefined" && window.location.pathname !== "/onboarding") {
      window.location.assign("/onboarding");
    }
    return true;
  }
  return false;
}

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function parseRetryAfterMs(headerVal: string | null): number | null {
  if (!headerVal) return null;
  const secs = Number(headerVal);
  if (Number.isFinite(secs) && secs >= 0) return Math.min(secs * 1000, 5000);
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) return Math.max(0, Math.min(dateMs - Date.now(), 5000));
  return null;
}

export interface ApiFetchOptions extends RequestInit {
  /** Explicitly allow bounded retries on non-GET idempotent requests */
  idempotent?: boolean;
  /** Override max retries (capped at 2) */
  maxRetries?: number;
  /** Override base backoff delay in ms (for tests) */
  baseDelayMs?: number;
  /** Total time budget across attempts in ms */
  totalBudgetMs?: number;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    idempotent = false,
    maxRetries: requestedRetries,
    baseDelayMs = 250,
    totalBudgetMs = 15000,
    ...fetchOpts
  } = options;

  const method = (fetchOpts.method || "GET").toUpperCase();
  const canRetry = SAFE_METHODS.has(method) || idempotent;
  const maxRetries = canRetry ? Math.min(requestedRetries ?? 2, 2) : 0;
  const deadline = Date.now() + totalBudgetMs;

  const headers: Record<string, string> = {
    ...(fetchOpts.headers as Record<string, string> | undefined),
  };
  if (fetchOpts.body && !(fetchOpts.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    let res: Response;
    try {
      res = await fetch(path, {
        ...fetchOpts,
        headers,
        credentials: "include",
      });
    } catch {
      if (attempt < maxRetries) {
        const delay = baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 100);
        if (Date.now() + delay < deadline) {
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
      }
      throw new ApiError("Cannot reach server. Check your internet connection and try again.", 0);
    }

    if (!res.ok && RETRYABLE_STATUSES.has(res.status) && attempt < maxRetries) {
      const retryAfter = parseRetryAfterMs(res.headers.get("retry-after"));
      const delay = retryAfter ?? baseDelayMs * 2 ** attempt + Math.floor(Math.random() * 100);
      if (Date.now() + delay < deadline) {
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
    }

    const text = await res.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      redirectIfAdultRequired(res.status, data);
      if (res.status === 429) {
        throw new ApiError(
          data?.error || "Too many requests right now. Please wait a moment and try again.",
          429,
          data?.code
        );
      }
      throw new ApiError(data?.error || `Request failed (${res.status})`, res.status, data?.code);
    }
    return data as T;
  }

  throw new ApiError("Cannot reach server. Check your internet connection and try again.", 0);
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
