import { describe, it, expect } from "vitest";
import {
  AUTO_HOLD_ENDED_MS,
  AUTO_SET_OUT_OF_FRAME_MS,
  createAutoSaveTracker,
  evaluateAutoSetEnd,
  evaluateStopCameraSave,
  saveCameraSetWithAutoWorkout,
  undoSavedCameraSet,
} from "./autoSave";
import { EXERCISE_TRACKING_MAP } from "./exerciseRegistry";
import type { RepEngineState } from "./types";

function makeState(overrides: Partial<RepEngineState> = {}): RepEngineState {
  return {
    movement: "squat",
    count: 0,
    holdSeconds: 0,
    phase: "up",
    reachedTarget: false,
    reachedPartial: false,
    lastAngle: null,
    smoothedAngle: null,
    torsoAngle: null,
    visible: true,
    warning: null,
    cue: {
      id: "ok",
      severity: "ok",
      message: "OK",
      hinglish: "OK",
      highlightJoints: [],
    },
    lastTimestampMs: null,
    ...overrides,
  };
}

describe("camera auto-save rules", () => {
  it("never saves empty sets (0 reps or < 2s hold)", () => {
    const t0 = createAutoSaveTracker();
    const emptyReps = evaluateAutoSetEnd(t0, makeState({ count: 0, visible: false }), "auto_count", 5000);
    expect(emptyReps.shouldSave).toBe(false);

    const shortHold = evaluateAutoSetEnd(
      t0,
      makeState({ holdSeconds: 1.2, phase: "up", visible: false }),
      "timed_hold",
      5000
    );
    expect(shortHold.shouldSave).toBe(false);
    expect(evaluateStopCameraSave(makeState({ count: 0 }), "auto_count").shouldSave).toBe(false);
  });

  it("auto-saves rep set 3.5s after leaving frame and creates active workout if none exists", async () => {
    let tracker = createAutoSaveTracker();
    const s1 = evaluateAutoSetEnd(tracker, makeState({ count: 8, visible: false }), "auto_count", 1000);
    expect(s1.shouldSave).toBe(false);
    tracker = s1.nextTracker;

    const s2 = evaluateAutoSetEnd(
      tracker,
      makeState({ count: 8, visible: false }),
      "auto_count",
      1000 + AUTO_SET_OUT_OF_FRAME_MS
    );
    expect(s2.shouldSave).toBe(true);
    expect(s2.amount).toBe(8);

    const calls: string[] = [];
    const fakeFetch = async (path: string, init?: RequestInit) => {
      calls.push(`${init?.method || "GET"} ${path}`);
      if (path === "/api/workouts/active") return { workout: null };
      if (path === "/api/workouts" && init?.method === "POST") {
        return { workout: { _id: "w-new", minutesAvailable: 20, status: "active", sets: [], createdAt: "" } };
      }
      if (path === "/api/workouts/w-new/sets" && init?.method === "POST") {
        const body = JSON.parse(String(init.body));
        expect(body.reps).toBe(8);
        expect(body.durationSeconds).toBeUndefined();
        return { set: { _id: "set-1", ...body }, duplicate: false };
      }
      throw new Error(`Unexpected call: ${path}`);
    };

    const res = await saveCameraSetWithAutoWorkout(
      {
        entry: EXERCISE_TRACKING_MAP["bodyweight-squat"],
        repsOrSeconds: s2.amount,
        weightInput: "",
        mode: "home",
        clientEventId: "evt-auto-1",
      },
      { fetchFn: fakeFetch as any }
    );

    expect(res.ok).toBe(true);
    expect(calls).toEqual([
      "GET /api/workouts/active",
      "POST /api/workouts",
      "POST /api/workouts/w-new/sets",
    ]);
  });

  it("saves timed hold durationSeconds 3s after hold ends", async () => {
    let tracker = createAutoSaveTracker();
    const t1 = evaluateAutoSetEnd(
      tracker,
      makeState({ holdSeconds: 24.6, phase: "up", visible: true }),
      "timed_hold",
      2000
    );
    expect(t1.shouldSave).toBe(false);
    tracker = t1.nextTracker;

    const t2 = evaluateAutoSetEnd(
      tracker,
      makeState({ holdSeconds: 24.6, phase: "up", visible: true }),
      "timed_hold",
      2000 + AUTO_HOLD_ENDED_MS
    );
    expect(t2.shouldSave).toBe(true);
    expect(t2.amount).toBe(25);

    const fakeFetch = async (path: string, init?: RequestInit) => {
      if (path === "/api/workouts/active") {
        return { workout: { _id: "w-hold", minutesAvailable: 20, status: "active", sets: [], createdAt: "" } };
      }
      const body = JSON.parse(String(init?.body));
      expect(body.durationSeconds).toBe(25);
      expect(body.reps).toBeUndefined();
      return { set: { _id: "set-hold-1", ...body }, duplicate: false };
    };

    const res = await saveCameraSetWithAutoWorkout(
      {
        entry: EXERCISE_TRACKING_MAP["plank"],
        repsOrSeconds: t2.amount,
        weightInput: "",
        clientEventId: "evt-hold-1",
      },
      { fetchFn: fakeFetch as any }
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.isHold).toBe(true);
      expect(res.repsOrSeconds).toBe(25);
    }
  });

  it("keeps failed set for retry with same clientEventId and supports duplicate + undo", async () => {
    let shouldFail = true;
    const seenIds: string[] = [];
    const fakeFetch = async (path: string, init?: RequestInit) => {
      if (path === "/api/workouts/active") {
        return { workout: { _id: "w-1", minutesAvailable: 20, status: "active", sets: [], createdAt: "" } };
      }
      if (path === "/api/workouts/w-1/sets" && init?.method === "POST") {
        const body = JSON.parse(String(init.body));
        if (shouldFail) throw new Error("Network offline");
        const dup = seenIds.includes(body.clientEventId);
        seenIds.push(body.clientEventId);
        return { set: { _id: "set-99", ...body }, duplicate: dup };
      }
      if (path === "/api/workouts/w-1/sets/set-99" && init?.method === "DELETE") {
        return { ok: true, deletedSetId: "set-99" };
      }
      throw new Error(`Unexpected ${path}`);
    };

    const failed = await saveCameraSetWithAutoWorkout(
      {
        entry: EXERCISE_TRACKING_MAP["bodyweight-squat"],
        repsOrSeconds: 12,
        weightInput: "",
        clientEventId: "evt-retry-1",
      },
      { fetchFn: fakeFetch as any }
    );
    expect(failed.ok).toBe(false);
    if (!failed.ok) {
      shouldFail = false;
      const retried = await saveCameraSetWithAutoWorkout(failed.retryPayload, {
        fetchFn: fakeFetch as any,
      });
      expect(retried.ok).toBe(true);
      if (retried.ok) {
        expect(retried.duplicate).toBe(false);
        const dupRetry = await saveCameraSetWithAutoWorkout(failed.retryPayload, {
          fetchFn: fakeFetch as any,
        });
        expect(dupRetry.ok && dupRetry.duplicate).toBe(true);
      }
    }

    const undone = await undoSavedCameraSet("w-1", "set-99", { fetchFn: fakeFetch as any });
    expect(undone.ok).toBe(true);
  });
});
