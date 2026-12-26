export interface UserProfile {
  isAdult: boolean;
  goal: "strength" | "muscle" | "fat_loss" | "fitness" | "general";
  language: "en" | "hi" | "hinglish";
  dietPref: "veg" | "non_veg" | "eggetarian" | "vegan" | "any";
  equipment: string[];
  hideCalories: boolean;
  beginnerMode: boolean;
}

export interface UserData {
  id: string;
  email: string;
  role: "user" | "admin";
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
  setsCount: number;
  avgRpe: number | null;
  avgRir: number | null;
  hadDiscomfort: boolean;
}

export interface ProgressionEntry {
  exerciseId: string;
  name: string;
  action: "increase" | "keep" | "reduce" | "baseline";
  lastWeightKg: number | null;
  suggestedWeightKg: number | null;
  targetRepRange?: { min: number; max: number };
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
  reps: number;
  rpe?: number;
  rir?: number;
  clientEventId: string;
  createdAt?: string;
}

export interface WorkoutRecord {
  _id: string;
  minutesAvailable: number;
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
  equipmentUnavailable?: { equipment: string; expiresAt: string }[];
  sets?: SetLogItem[];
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

// Use NEXT_PUBLIC_API_URL environment variable for production builds,
// fallback to localhost:4000 for local development
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");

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

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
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
