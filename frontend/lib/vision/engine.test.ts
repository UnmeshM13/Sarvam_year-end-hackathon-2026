import { describe, it, expect } from "vitest";
import { createEngineState, processFrame } from "./engine";
import { computeJointAngle, smoothValue } from "./geometry";
import { SQUAT_CONFIG } from "./movementConfigs";
import type { MovementConfig, PoseLandmark } from "./types";

function makeBlankPose(visibility = 0.95): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility }));
}

describe("Unified camera pose engine", () => {
  it("smooths noisy angle readings using EMA", () => {
    const first = smoothValue(null, 160, 0.5);
    expect(first).toBe(160);
    const second = smoothValue(first, 120, 0.5);
    expect(second).toBe(140);
    // alpha = 1 disables smoothing
    expect(smoothValue(140, 100, 1)).toBe(100);
  });

  it("supports inverted-direction configs (low -> high -> low)", () => {
    const raiseCfg: MovementConfig = {
      ...SQUAT_CONFIG,
      movement: "test_raise",
      label: "Test Raise",
      repThresholds: {
        startAngleDeg: 30,
        partialAngleDeg: 55,
        targetAngleDeg: 80,
        invertDirection: true,
      },
      checkPosture: undefined,
    };

    const makeAnglePose = (deg: number) => {
      const pts = makeBlankPose(0.95);
      const rad = (deg * Math.PI) / 180;
      // vertex at (0.5, 0.5), a straight down (0.5, 0.8), b rotated by deg
      pts[23] = { x: 0.5, y: 0.8, visibility: 0.95 };
      pts[25] = { x: 0.5, y: 0.5, visibility: 0.95 };
      pts[27] = {
        x: 0.5 + 0.3 * Math.sin(rad),
        y: 0.5 + 0.3 * Math.cos(rad),
        visibility: 0.95,
      };
      return pts;
    };

    let s = createEngineState(raiseCfg);
    s = processFrame(s, raiseCfg, makeAnglePose(15), { smoothingAlpha: 1 });
    expect(s.count).toBe(0);
    s = processFrame(s, raiseCfg, makeAnglePose(90), { smoothingAlpha: 1 });
    expect(s.reachedTarget).toBe(true);
    s = processFrame(s, raiseCfg, makeAnglePose(15), { smoothingAlpha: 1 });
    expect(s.count).toBe(1);
    expect(Math.round(computeJointAngle(makeAnglePose(90)[23], makeAnglePose(90)[25], makeAnglePose(90)[27], 1))).toBe(90);
  });

  it("tracks timed_hold seconds only when angle stays in range", () => {
    const holdCfg: MovementConfig = {
      ...SQUAT_CONFIG,
      movement: "test_hold",
      mode: "timed_hold",
      holdThresholds: { minAngleDeg: 155, maxAngleDeg: 185 },
      checkPosture: undefined,
    };

    const straight = makeBlankPose(0.95);
    straight[23] = { x: 0.2, y: 0.5, visibility: 0.95 };
    straight[25] = { x: 0.5, y: 0.5, visibility: 0.95 };
    straight[27] = { x: 0.8, y: 0.5, visibility: 0.95 };

    let s = createEngineState(holdCfg);
    s = processFrame(s, holdCfg, straight, { timestampMs: 1000, smoothingAlpha: 1 });
    s = processFrame(s, holdCfg, straight, { timestampMs: 1500, smoothingAlpha: 1 });
    expect(s.phase).toBe("hold");
    expect(s.holdSeconds).toBe(0.5);
  });

  it("returns manual_only warning without faking counts", () => {
    const manualCfg: MovementConfig = {
      ...SQUAT_CONFIG,
      movement: "test_manual",
      mode: "manual_only",
    };
    const s = processFrame(createEngineState(manualCfg), manualCfg, makeBlankPose(0.95));
    expect(s.visible).toBe(false);
    expect(s.count).toBe(0);
    expect(s.warning).toMatch(/Manual logging only/i);
  });

  it("Bug 3: shows Unable to assess (unknown severity), never Posture OK, when no person or joints are visible", () => {
    const initial = createEngineState(SQUAT_CONFIG);
    expect(initial.visible).toBe(false);
    expect(initial.cue.severity).toBe("unknown");
    expect(initial.cue.message).toMatch(/Unable to assess/i);

    const noPerson = processFrame(initial, SQUAT_CONFIG, null);
    expect(noPerson.visible).toBe(false);
    expect(noPerson.cue.severity).toBe("unknown");

    const hiddenJoints = processFrame(initial, SQUAT_CONFIG, makeBlankPose(0.1));
    expect(hiddenJoints.visible).toBe(false);
    expect(hiddenJoints.cue.severity).toBe("unknown");
  });
});
