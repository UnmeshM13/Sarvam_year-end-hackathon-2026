import { describe, it, expect } from "vitest";
import {
  createSquatState,
  processPoseLandmarks,
  computeKneeAngle,
  computeTorsoLeanAngle,
  type PoseLandmark,
} from "./squatCounter";

function makePoseWithKneeAngle(
  bend: "standing" | "partial" | "bottom",
  visibility = 0.95,
  { forwardLean = false, kneeCave = false }: { forwardLean?: boolean; kneeCave?: boolean } = {}
): PoseLandmark[] {
  const pts: PoseLandmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const hipY = bend === "standing" ? 0.3 : bend === "partial" ? 0.45 : 0.62;
  const hipX = bend === "standing" ? 0.5 : bend === "partial" ? 0.30 : 0.25;

  const shoulder = forwardLean
    ? { x: hipX + 0.35, y: hipY - 0.15, visibility } // steep forward lean (>45°)
    : { x: hipX + 0.02, y: hipY - 0.25, visibility };

  if (kneeCave) {
    // Front view: knees noticeably narrower than ankles
    pts[11] = { x: 0.4, y: 0.2, visibility };
    pts[12] = { x: 0.6, y: 0.2, visibility };
    pts[23] = { x: 0.42, y: 0.55, visibility };
    pts[24] = { x: 0.58, y: 0.55, visibility };
    pts[25] = { x: 0.48, y: 0.72, visibility }; // collapsed inward
    pts[26] = { x: 0.52, y: 0.72, visibility };
    pts[27] = { x: 0.36, y: 0.9, visibility };
    pts[28] = { x: 0.64, y: 0.9, visibility };
    return pts;
  }

  const hip = { x: hipX, y: hipY, visibility };
  const knee = { x: 0.5, y: 0.6, visibility };
  const ankle = { x: 0.5, y: 0.9, visibility };

  pts[11] = shoulder;
  pts[12] = shoulder;
  pts[23] = hip;
  pts[25] = knee;
  pts[27] = ankle;
  pts[24] = hip;
  pts[26] = knee;
  pts[28] = ankle;
  return pts;
}

describe("Squat counter & live posture coaching (Test 19)", () => {
  it("counts full squat cycles only", () => {
    let s = createSquatState();
    s = processPoseLandmarks(s, makePoseWithKneeAngle("standing"));
    s = processPoseLandmarks(s, makePoseWithKneeAngle("bottom"));
    expect(s.count).toBe(0);
    s = processPoseLandmarks(s, makePoseWithKneeAngle("standing"));
    expect(s.count).toBe(1);
    expect(s.cue.severity).toBe("ok");
  });

  it("does NOT count partial squats and emits shallow depth cue", () => {
    let s = createSquatState();
    s = processPoseLandmarks(s, makePoseWithKneeAngle("standing"));
    s = processPoseLandmarks(s, makePoseWithKneeAngle("partial"));
    s = processPoseLandmarks(s, makePoseWithKneeAngle("standing"));
    expect(s.count).toBe(0);
    expect(s.cue.id).toBe("shallow_depth");
    expect(s.cue.severity).toBe("warn");
  });

  it("detects excessive forward torso lean", () => {
    let s = createSquatState();
    s = processPoseLandmarks(s, makePoseWithKneeAngle("standing"));
    s = processPoseLandmarks(s, makePoseWithKneeAngle("bottom", 0.95, { forwardLean: true }));
    expect(s.cue.id).toBe("forward_lean");
    expect(s.cue.severity).toBe("warn");
  });

  it("detects knee cave in front view", () => {
    let s = createSquatState();
    s = processPoseLandmarks(s, makePoseWithKneeAngle("partial", 0.95, { kneeCave: true }));
    expect(s.cue.id).toBe("knee_cave");
    expect(s.cue.severity).toBe("warn");
  });

  it("shows warning when visibility / lighting is poor", () => {
    let s = createSquatState();
    s = processPoseLandmarks(s, makePoseWithKneeAngle("bottom", 0.2));
    expect(s.visible).toBe(false);
    expect(s.warning).toBeTruthy();
    expect(s.count).toBe(0);
  });

  it("accounts for video aspect ratio when computing knee and torso angles", () => {
    // 16:9 landscape frame: a 45° diagonal in real pixels has dx_px == dy_px
    // so in normalized coords dx = dy / (16/9).
    const aspect16x9 = 16 / 9;
    const knee = { x: 0.5, y: 0.6, visibility: 0.95 };
    const ankle = { x: 0.5, y: 0.9, visibility: 0.95 }; // straight vertical shin (dy = 0.3)
    const hip45 = {
      x: knee.x - 0.3 / aspect16x9, // real dx = 0.3 == dy = 0.3 -> 45° from vertical
      y: knee.y - 0.3,
      visibility: 0.95,
    };

    // With aspect ratio correction, angle between hip->knee (45° from vertical) and ankle->knee (vertical) is 135°.
    expect(Math.round(computeKneeAngle(hip45, knee, ankle, aspect16x9))).toBe(135);
    // Without aspect ratio correction, it would be skewed (~148°).
    expect(Math.round(computeKneeAngle(hip45, knee, ankle, 1))).not.toBe(135);

    // Torso lean of true 45° on 9:16 portrait video
    const aspect9x16 = 9 / 16;
    const hip = { x: 0.5, y: 0.6, visibility: 0.95 };
    const shoulder45 = {
      x: hip.x + 0.2 / aspect9x16,
      y: hip.y - 0.2,
      visibility: 0.95,
    };
    expect(Math.round(computeTorsoLeanAngle(shoulder45, hip, aspect9x16))).toBe(45);
    expect(Math.round(computeTorsoLeanAngle(shoulder45, hip, 1))).not.toBe(45);
  });
});
