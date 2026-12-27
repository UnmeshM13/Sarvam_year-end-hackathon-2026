import { apiFetch, type SetLogItem, type WorkoutRecord } from "../api";
import {
  buildCameraSetPayload,
  type ExerciseTrackingEntry,
} from "./exerciseRegistry";
import type { RepEngineState } from "./types";

export const AUTO_SET_OUT_OF_FRAME_MS = 3500;
export const AUTO_HOLD_ENDED_MS = 3000;
export const MIN_AUTO_HOLD_SECONDS = 2;

export interface AutoSaveTracker {
  idleSinceMs: number | null;
  inFlight: boolean;
  lastSavedSignature: string | null;
}

export function createAutoSaveTracker(): AutoSaveTracker {
  return {
    idleSinceMs: null,
    inFlight: false,
    lastSavedSignature: null,
  };
}

export interface AutoSetEvaluation {
  nextTracker: AutoSaveTracker;
  shouldSave: boolean;
  amount: number;
  reason?: "out_of_frame" | "hold_ended";
}

/**
 * Rule for automatic camera set end:
 * - auto_count: >= 1 rep counted AND person stays out of frame for >= 3.5s.
 * - timed_hold: >= 2s hold time AND hold ends (phase !== "hold" or out of frame) for >= 3.0s.
 */
export function evaluateAutoSetEnd(
  tracker: AutoSaveTracker,
  state: RepEngineState,
  trackingMode: ExerciseTrackingEntry["trackingMode"],
  nowMs: number
): AutoSetEvaluation {
  if (trackingMode === "manual_only" || tracker.inFlight) {
    return { nextTracker: tracker, shouldSave: false, amount: 0 };
  }

  if (trackingMode === "auto_count") {
    if (state.count < 1) {
      return {
        nextTracker: { ...tracker, idleSinceMs: null },
        shouldSave: false,
        amount: 0,
      };
    }
    if (state.visible) {
      return {
        nextTracker: { ...tracker, idleSinceMs: null },
        shouldSave: false,
        amount: 0,
      };
    }
    const idleSince = tracker.idleSinceMs ?? nowMs;
    if (nowMs - idleSince >= AUTO_SET_OUT_OF_FRAME_MS) {
      return {
        nextTracker: { ...tracker, idleSinceMs: null },
        shouldSave: true,
        amount: state.count,
        reason: "out_of_frame",
      };
    }
    return {
      nextTracker: { ...tracker, idleSinceMs: idleSince },
      shouldSave: false,
      amount: 0,
    };
  }

  // timed_hold
  const holdWholeSeconds = Math.round(state.holdSeconds);
  if (holdWholeSeconds < MIN_AUTO_HOLD_SECONDS) {
    return {
      nextTracker: { ...tracker, idleSinceMs: null },
      shouldSave: false,
      amount: 0,
    };
  }
  const stillHolding = state.visible && state.phase === "hold";
  if (stillHolding) {
    return {
      nextTracker: { ...tracker, idleSinceMs: null },
      shouldSave: false,
      amount: 0,
    };
  }
  const idleSince = tracker.idleSinceMs ?? nowMs;
  if (nowMs - idleSince >= AUTO_HOLD_ENDED_MS) {
    return {
      nextTracker: { ...tracker, idleSinceMs: null },
      shouldSave: true,
      amount: holdWholeSeconds,
      reason: "hold_ended",
    };
  }
  return {
    nextTracker: { ...tracker, idleSinceMs: idleSince },
    shouldSave: false,
    amount: 0,
  };
}

export function evaluateStopCameraSave(
  state: RepEngineState,
  trackingMode: ExerciseTrackingEntry["trackingMode"]
): { shouldSave: boolean; amount: number } {
  if (trackingMode === "auto_count" && state.count >= 1) {
    return { shouldSave: true, amount: state.count };
  }
  if (trackingMode === "timed_hold" && Math.round(state.holdSeconds) >= MIN_AUTO_HOLD_SECONDS) {
    return { shouldSave: true, amount: Math.round(state.holdSeconds) };
  }
  return { shouldSave: false, amount: 0 };
}

export interface PendingCameraSave {
  entry: ExerciseTrackingEntry;
  repsOrSeconds: number;
  weightInput: string;
  mode?: "gym" | "home";
  clientEventId: string;
}

export interface AutoSaveDeps {
  fetchFn?: typeof apiFetch;
}

export type CameraSaveOutcome =
  | {
      ok: true;
      workout: WorkoutRecord;
      set: SetLogItem;
      duplicate: boolean;
      repsOrSeconds: number;
      isHold: boolean;
    }
  | {
      ok: false;
      error: string;
      retryPayload: PendingCameraSave;
    };

export async function saveCameraSetWithAutoWorkout(
  params: PendingCameraSave,
  deps: AutoSaveDeps = {}
): Promise<CameraSaveOutcome> {
  const callApi = deps.fetchFn || apiFetch;

  const built = buildCameraSetPayload({
    entry: params.entry,
    repsOrSeconds: params.repsOrSeconds,
    weightInput: params.weightInput,
  });
  if (!built.ok) {
    return { ok: false, error: built.error, retryPayload: params };
  }

  try {
    const active = await callApi<{ workout: WorkoutRecord | null }>("/api/workouts/active");
    let workout = active.workout;

    if (!workout) {
      const created = await callApi<{ workout: WorkoutRecord }>("/api/workouts", {
        method: "POST",
        body: JSON.stringify({
          minutesAvailable: 20,
          mode: params.mode || "gym",
          status: "active",
          currentExerciseId: params.entry.slug,
        }),
      });
      workout = created.workout;
    }

    const existingSets = workout.sets || [];
    const setNo =
      existingSets.filter((s) => s.exerciseId === params.entry.slug).length + 1;

    const res = await callApi<{ set: SetLogItem; duplicate?: boolean }>(
      `/api/workouts/${workout._id}/sets`,
      {
        method: "POST",
        body: JSON.stringify({
          exerciseId: params.entry.slug,
          setNo,
          weightKg: built.weightKg,
          ...(built.durationSeconds !== undefined
            ? { durationSeconds: built.durationSeconds }
            : { reps: built.reps }),
          clientEventId: params.clientEventId,
        }),
      }
    );

    const updatedSets = res.duplicate ? existingSets : [...existingSets, res.set];
    return {
      ok: true,
      workout: { ...workout, sets: updatedSets },
      set: res.set,
      duplicate: Boolean(res.duplicate),
      repsOrSeconds:
        built.durationSeconds !== undefined ? built.durationSeconds : (built.reps ?? 0),
      isHold: built.durationSeconds !== undefined,
    };
  } catch (err) {
    const msg =
      err instanceof Error && err.message
        ? err.message
        : "Could not save set. Your reps/hold are kept — tap Retry.";
    return { ok: false, error: msg, retryPayload: params };
  }
}

export async function undoSavedCameraSet(
  workoutId: string,
  setId: string,
  deps: AutoSaveDeps = {}
): Promise<{ ok: boolean; error?: string }> {
  const callApi = deps.fetchFn || apiFetch;
  try {
    await callApi(`/api/workouts/${workoutId}/sets/${setId}`, {
      method: "DELETE",
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not undo saved set.",
    };
  }
}
