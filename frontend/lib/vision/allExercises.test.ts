import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { createEngineState, processFrame } from "./engine";
import {
  EXERCISE_TRACKING_LIST,
  EXERCISE_TRACKING_MAP,
  buildCameraSetPayload,
  resolveMovementConfig,
} from "./exerciseRegistry";
import { suggestMovementFromPose } from "./autoRecognize";
import { POSE_IDX, type PoseLandmark } from "./types";

function makeBlankPose(visibility = 0.95): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility }));
}

function makeTripletPose(
  aIdx: number,
  vIdx: number,
  bIdx: number,
  deg: number,
  visibility = 0.95
): PoseLandmark[] {
  const pts = makeBlankPose(visibility);
  const rad = (deg * Math.PI) / 180;
  pts[vIdx] = { x: 0.5, y: 0.5, visibility };
  pts[aIdx] = { x: 0.5, y: 0.2, visibility }; // straight up from vertex
  pts[bIdx] = {
    x: 0.5 + 0.3 * Math.sin(rad),
    y: 0.5 - 0.3 * Math.cos(rad),
    visibility,
  };
  return pts;
}

describe("Phase 3: All 38 exercises & conservative auto-recognition", () => {
  it("registers every single one of the 38 exercises from backend/data/exercises.json", () => {
    const raw = fs.readFileSync(
      path.resolve(__dirname, "../../../backend/data/exercises.json"),
      "utf8"
    );
    const catalog = JSON.parse(raw) as Array<{ slug: string; movement: string }>;
    expect(catalog.length).toBe(38);
    expect(EXERCISE_TRACKING_LIST.length).toBe(38);

    for (const ex of catalog) {
      const entry = EXERCISE_TRACKING_MAP[ex.slug];
      expect(entry, `Missing registry entry for ${ex.slug}`).toBeDefined();
      expect(entry.movement).toBe(ex.movement);
      expect(["auto_count", "timed_hold", "manual_only"]).toContain(entry.trackingMode);
      if (entry.trackingMode === "manual_only") {
        expect(entry.manualReason, `Manual exercise ${ex.slug} needs reason`).toBeTruthy();
      }
    }
  });

  it("counts full reps for representative exercises across batches (a)-(d)", () => {
    const cases: Array<{ slug: string; startDeg: number; targetDeg: number }> = [
      { slug: "reverse-lunge", startDeg: 170, targetDeg: 95 }, // (a) lunge
      { slug: "push-up", startDeg: 170, targetDeg: 85 }, // (b) horizontal_push
      { slug: "dumbbell-shoulder-press", startDeg: 90, targetDeg: 165 }, // (b) vertical_push
      { slug: "dumbbell-row", startDeg: 160, targetDeg: 85 }, // (b) horizontal_pull
      { slug: "pull-up", startDeg: 165, targetDeg: 80 }, // (b) vertical_pull
      { slug: "dumbbell-bicep-curl", startDeg: 165, targetDeg: 55 }, // (c) elbow_flexion
      { slug: "cable-tricep-pushdown", startDeg: 90, targetDeg: 165 }, // (c) elbow_extension
      { slug: "dumbbell-lateral-raise", startDeg: 15, targetDeg: 85 }, // (c) lateral_raise
      { slug: "dumbbell-romanian-deadlift", startDeg: 170, targetDeg: 100 }, // (d) hinge
    ];

    for (const tc of cases) {
      const cfg = resolveMovementConfig(tc.slug);
      const { a, vertex, b } = cfg.primaryJoints.left;
      let s = createEngineState(cfg);
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.startDeg), { smoothingAlpha: 1 });
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.targetDeg), { smoothingAlpha: 1 });
      expect(s.count, `${tc.slug} should not count halfway`).toBe(0);
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.startDeg), { smoothingAlpha: 1 });
      expect(s.count, `${tc.slug} should count 1 full rep`).toBe(1);
    }
  });

  it("tracks timed_hold for plank only when horizontal and blocks counting on manual_only exercises", () => {
    const plankCfg = resolveMovementConfig("plank");
    expect(plankCfg.mode).toBe("timed_hold");
    const horizPlank = makeBlankPose(0.95);
    horizPlank[POSE_IDX.LEFT_SHOULDER] = { x: 0.2, y: 0.6, visibility: 0.95 };
    horizPlank[POSE_IDX.LEFT_HIP] = { x: 0.5, y: 0.6, visibility: 0.95 };
    horizPlank[POSE_IDX.LEFT_ANKLE] = { x: 0.8, y: 0.6, visibility: 0.95 };
    let s = createEngineState(plankCfg);
    s = processFrame(s, plankCfg, horizPlank, { timestampMs: 1000, smoothingAlpha: 1 });
    s = processFrame(s, plankCfg, horizPlank, { timestampMs: 1400, smoothingAlpha: 1 });
    expect(s.holdSeconds).toBe(0.4);

    for (const manualSlug of ["leg-press-machine", "barbell-bench-press", "calf-raise", "dead-bug"]) {
      const cfg = resolveMovementConfig(manualSlug);
      expect(cfg.mode).toBe("manual_only");
      const out = processFrame(createEngineState(cfg), cfg, horizPlank);
      expect(out.visible).toBe(false);
      expect(out.count).toBe(0);
    }
  });

  it("auto-recognize returns null on low visibility and suggests conservatively when clear", () => {
    expect(suggestMovementFromPose(makeBlankPose(0.2), 1, "squat")).toBeNull();

    // Clear horizontal torso -> suggests plank
    const horiz = makeBlankPose(0.95);
    horiz[POSE_IDX.LEFT_SHOULDER] = { x: 0.25, y: 0.6, visibility: 0.95 };
    horiz[POSE_IDX.LEFT_HIP] = { x: 0.6, y: 0.62, visibility: 0.95 };
    horiz[POSE_IDX.LEFT_KNEE] = { x: 0.85, y: 0.63, visibility: 0.95 };
    const plankSug = suggestMovementFromPose(horiz, 1, "squat");
    expect(plankSug?.suggestedExerciseId).toBe("plank");
    // Already in core_brace -> returns null (never nag)
    expect(suggestMovementFromPose(horiz, 1, "core_brace")).toBeNull();
  });

  it("Bug 1: weighted camera-tracked sets require weight > 0 and never default to 0 kg", () => {
    const goblet = EXERCISE_TRACKING_MAP["goblet-squat"];
    expect(goblet.isWeighted).toBe(true);
    expect(goblet.trackingMode).toBe("auto_count");

    const missingWeight = buildCameraSetPayload({
      entry: goblet,
      repsOrSeconds: 10,
      weightInput: "",
    });
    expect(missingWeight.ok).toBe(false);

    const zeroWeight = buildCameraSetPayload({
      entry: goblet,
      repsOrSeconds: 10,
      weightInput: "0",
    });
    expect(zeroWeight.ok).toBe(false);

    const validWeighted = buildCameraSetPayload({
      entry: goblet,
      repsOrSeconds: 10,
      weightInput: "16",
    });
    expect(validWeighted).toEqual({ ok: true, weightKg: 16, reps: 10 });

    const bwSquat = EXERCISE_TRACKING_MAP["bodyweight-squat"];
    expect(bwSquat.isWeighted).toBe(false);
    expect(
      buildCameraSetPayload({ entry: bwSquat, repsOrSeconds: 12, weightInput: "" })
    ).toEqual({ ok: true, weightKg: 0, reps: 12 });
  });

  it("Step 2: plank counts hold seconds ONLY when horizontal, and saves durationSeconds instead of reps", () => {
    const plankCfg = resolveMovementConfig("plank");
    // Standing straight upright: shoulder directly above hip above ankle (angle=180°, torsoLean=0°)
    const standing = makeBlankPose(0.95);
    standing[POSE_IDX.LEFT_SHOULDER] = { x: 0.5, y: 0.2, visibility: 0.95 };
    standing[POSE_IDX.LEFT_HIP] = { x: 0.5, y: 0.5, visibility: 0.95 };
    standing[POSE_IDX.LEFT_ANKLE] = { x: 0.5, y: 0.85, visibility: 0.95 };

    let s = createEngineState(plankCfg);
    s = processFrame(s, plankCfg, standing, { timestampMs: 1000, smoothingAlpha: 1 });
    s = processFrame(s, plankCfg, standing, { timestampMs: 1500, smoothingAlpha: 1 });
    expect(s.holdSeconds).toBe(0);

    // Horizontal plank: shoulder-hip-ankle along a horizontal line (torsoLean ~90°, angle ~180°)
    const horizontal = makeBlankPose(0.95);
    horizontal[POSE_IDX.LEFT_SHOULDER] = { x: 0.2, y: 0.6, visibility: 0.95 };
    horizontal[POSE_IDX.LEFT_HIP] = { x: 0.5, y: 0.6, visibility: 0.95 };
    horizontal[POSE_IDX.LEFT_ANKLE] = { x: 0.8, y: 0.6, visibility: 0.95 };

    s = processFrame(s, plankCfg, horizontal, { timestampMs: 2000, smoothingAlpha: 1 });
    s = processFrame(s, plankCfg, horizontal, { timestampMs: 2500, smoothingAlpha: 1 });
    expect(s.holdSeconds).toBe(0.5);

    const payload = buildCameraSetPayload({
      entry: EXERCISE_TRACKING_MAP["plank"],
      repsOrSeconds: 30,
      weightInput: "",
    });
    expect(payload).toEqual({ ok: true, weightKg: 0, durationSeconds: 30 });
    expect("reps" in payload).toBe(false);
  });

  it("Step 2: counts full reps for glute-bridge, pike-push-up, and barbell-romanian-deadlift", () => {
    const cases: Array<{ slug: string; startDeg: number; targetDeg: number }> = [
      { slug: "glute-bridge", startDeg: 125, targetDeg: 170 },
      { slug: "pike-push-up", startDeg: 165, targetDeg: 95 },
      { slug: "barbell-romanian-deadlift", startDeg: 170, targetDeg: 105 },
    ];

    for (const tc of cases) {
      const cfg = resolveMovementConfig(tc.slug);
      const { a, vertex, b } = cfg.primaryJoints.left;
      let s = createEngineState(cfg);
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.startDeg), { smoothingAlpha: 1 });
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.targetDeg), { smoothingAlpha: 1 });
      expect(s.count, `${tc.slug} should not count at target`).toBe(0);
      s = processFrame(s, cfg, makeTripletPose(a, vertex, b, tc.startDeg), { smoothingAlpha: 1 });
      expect(s.count, `${tc.slug} should count 1 rep`).toBe(1);
    }
  });
});
