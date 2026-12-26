import type { PoseLandmark } from "./types";

/**
 * Computes the angle (degrees, 0..180) at `vertex` between vectors vertex->a and vertex->b.
 * Scales horizontal deltas by `aspectRatio` (videoWidth / videoHeight) so non-square frames
 * do not distort joint angles.
 */
export function computeJointAngle(
  a: PoseLandmark,
  vertex: PoseLandmark,
  b: PoseLandmark,
  aspectRatio = 1
): number {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const v1x = (a.x - vertex.x) * safeAspect;
  const v1y = a.y - vertex.y;
  const v2x = (b.x - vertex.x) * safeAspect;
  const v2y = b.y - vertex.y;
  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 === 0 || mag2 === 0) return 180;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Angle of torso from vertical (0° = upright, 90° = horizontal).
 * Scales horizontal delta by `aspectRatio` (videoWidth / videoHeight).
 */
export function computeTorsoLeanAngle(
  shoulder: PoseLandmark,
  hip: PoseLandmark,
  aspectRatio = 1
): number {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
  const dx = Math.abs(shoulder.x - hip.x) * safeAspect;
  const dy = Math.abs(hip.y - shoulder.y);
  if (dy === 0 && dx === 0) return 0;
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

/**
 * Returns the minimum visibility score across the given landmark indices.
 */
export function sideVisibility(landmarks: PoseLandmark[], indices: number[]): number {
  if (indices.length === 0) return 0;
  let min = 1;
  for (const i of indices) {
    const v = landmarks[i]?.visibility ?? 0;
    if (v < min) min = v;
  }
  return min;
}

/**
 * Exponential moving average smoothing for noisy live landmark angles.
 * alpha = 1 disables smoothing (uses raw value directly).
 */
export function smoothValue(prev: number | null, next: number, alpha = 0.45): number {
  if (prev === null || !Number.isFinite(prev)) return next;
  const safeAlpha = Math.max(0.05, Math.min(1, alpha));
  return prev + safeAlpha * (next - prev);
}
