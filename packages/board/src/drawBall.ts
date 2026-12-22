import { ballArt, type BallSpin } from '@tmc/core';

export interface BallLook {
  fill: string;
  /** Patches and seams. */
  ink: string;
  rim: string;
  rimWidth: number;
  spin?: BallSpin | null;
}

/** Below these sizes (canvas pixels) fine details only make the ball grey. */
const SEAMS_FROM = 11;
const FULL_SHADE_FROM = 14;

function trace(ctx: CanvasRenderingContext2D, points: number[], x: number, y: number, radius: number): void {
  for (let i = 0; i < points.length; i += 2) {
    const px = x + points[i] * radius;
    const py = y + points[i + 1] * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
}

/** Paints the football (see core/ballArt) around (x, y). Keeps the opacity set on the context. */
export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, look: BallLook): void {
  const { a, b } = ctx.getTransform();
  const pixels = radius * Math.hypot(a, b);
  const { patches, seams } = ballArt(look.spin);
  const circle = () => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  circle();
  ctx.fillStyle = look.fill;
  ctx.fill();

  ctx.beginPath();
  for (const patch of patches) {
    trace(ctx, patch, x, y, radius);
    ctx.closePath();
  }
  ctx.fillStyle = look.ink;
  ctx.fill();

  if (pixels >= SEAMS_FROM) {
    ctx.beginPath();
    for (const seam of seams) trace(ctx, seam, x, y, radius);
    ctx.strokeStyle = look.ink;
    ctx.lineWidth = Math.max(radius * 0.045, (0.9 * radius) / pixels);
    ctx.stroke();
  }

  const light = ctx.createRadialGradient(
    x - radius * 0.35, y - radius * 0.42, radius * 0.1,
    x - radius * 0.1, y - radius * 0.12, radius * 1.15,
  );
  light.addColorStop(0, 'rgba(255,255,255,0.25)');
  light.addColorStop(0.35, 'rgba(255,255,255,0)');
  light.addColorStop(0.7, 'rgba(11,18,32,0.08)');
  light.addColorStop(1, `rgba(11,18,32,${pixels < FULL_SHADE_FROM ? 0.19 : 0.4})`);
  circle();
  ctx.fillStyle = light;
  ctx.fill();

  ctx.strokeStyle = look.rim;
  ctx.lineWidth = look.rimWidth;
  ctx.stroke();
  ctx.restore();
}
