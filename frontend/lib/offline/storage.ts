import type { WorkoutRecord } from "../api";

const ACTIVE_WORKOUT_KEY = "gb_active_workout_v1";

export function saveLocalActiveWorkout(workout: WorkoutRecord | null) {
  if (typeof window === "undefined") return;
  try {
    if (!workout) {
      window.localStorage.removeItem(ACTIVE_WORKOUT_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(workout));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalActiveWorkout(): WorkoutRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_WORKOUT_KEY);
    return raw ? (JSON.parse(raw) as WorkoutRecord) : null;
  } catch {
    return null;
  }
}
