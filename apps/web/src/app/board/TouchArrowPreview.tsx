/**
 * TouchArrowPreview - lightweight SVG group preview for arrows drawn on touch
 * devices. Colors, stroke widths and the run dash pattern mirror ArrowNode so
 * the preview matches the finished arrow. "curve" previews a pass arrow bent
 * along a quadratic bezier with control point midpoint + (-dy/4, dx/4).
 */
import type { ArrowType, Position } from "@tmc/core";

export type TouchArrowPreviewProps = {
  start: Position;
  end: Position;
  kind: ArrowType | "curve";
};

const COLORS: Record<ArrowType, string> = {
  pass: "#1a1a1a",
  run: "#f97316",
  shoot: "#ef4444",
  dribble: "#1d4ed8",
};

export function TouchArrowPreview({
  start,
  end,
  kind,
}: TouchArrowPreviewProps) {
  const arrowType: ArrowType = kind === "curve" ? "pass" : kind;
  const color = COLORS[arrowType];
  const strokeWidth = arrowType === "pass" ? 3 : 2;
  const dash = arrowType === "run" ? "8 4" : undefined;
  const curved = kind === "curve";

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const control = curved
    ? {
        x: (start.x + end.x) / 2 - dy / 4,
        y: (start.y + end.y) / 2 + dx / 4,
      }
    : null;

  let path = control
    ? `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`
    : `M ${start.x} ${start.y} L ${end.x} ${end.y}`;

  const length = Math.hypot(dx, dy);
  if (arrowType === "dribble" && length >= 24) {
    const body = length - Math.min(20, length * 0.22);
    const waves = Math.max(3, Math.min(9, Math.round(body / 28)));
    const amplitude = Math.max(8, Math.min(13, length * 0.05));
    path = `M ${start.x} ${start.y}`;
    for (let i = 1; i <= waves; i++) {
      const t = (body * i) / ((waves + 1) * length);
      const offset = (i % 2 ? amplitude : -amplitude) / length;
      path += ` L ${start.x + dx * t - dy * offset} ${start.y + dy * t + dx * offset}`;
    }
    path += ` L ${start.x + dx * body / length} ${start.y + dy * body / length} L ${end.x} ${end.y}`;
  }

  // Head geometry matches ArrowNode's renderArrowHead.
  const headLen = Math.max(8, strokeWidth * 4);
  const headW = Math.max(6, strokeWidth * 3);
  const tx = control ? end.x - control.x : dx;
  const ty = control ? end.y - control.y : dy;
  const tl = Math.hypot(tx, ty);
  const head =
    tl > 0
      ? (() => {
          const ux = tx / tl;
          const uy = ty / tl;
          const baseX = end.x - ux * headLen;
          const baseY = end.y - uy * headLen;
          const px = -uy * headW;
          const py = ux * headW;
          return `${end.x},${end.y} ${baseX + px},${baseY + py} ${baseX - px},${baseY - py}`;
        })()
      : null;

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
      />
      {head && <polygon points={head} fill={color} />}
    </g>
  );
}
