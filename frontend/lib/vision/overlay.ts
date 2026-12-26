import type { MovementConfig, PoseLandmark } from "./types";

const COLOR_OK = "#B8F34A";
const COLOR_WARN = "#FF6B6B";

/**
 * Draws the pose skeleton overlay onto a canvas matched to the video frame.
 * Highlights any warned joints/bones in danger red (#FF6B6B).
 */
export function drawPoseOverlay(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  config: MovementConfig,
  landmarks: PoseLandmark[] | null | undefined,
  highlightJoints: number[] = []
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  ctx.clearRect(0, 0, width, height);
  if (!landmarks) return;

  const warnJoints = new Set(highlightJoints);

  for (const [a, b] of config.overlayEdges) {
    const p1 = landmarks[a];
    const p2 = landmarks[b];
    if (!p1 || !p2) continue;
    if ((p1.visibility ?? 0) < 0.4 || (p2.visibility ?? 0) < 0.4) continue;
    const isWarn = warnJoints.has(a) || warnJoints.has(b);
    ctx.strokeStyle = isWarn ? COLOR_WARN : COLOR_OK;
    ctx.lineWidth = isWarn ? 5 : 4;
    ctx.beginPath();
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
    ctx.stroke();
  }

  for (const pt of config.overlayJoints) {
    const lm = landmarks[pt];
    if (!lm || (lm.visibility ?? 0) < 0.4) continue;
    const isWarn = warnJoints.has(pt);
    ctx.fillStyle = isWarn ? COLOR_WARN : COLOR_OK;
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, isWarn ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
