/** What joins a bubble with its player: dots of a thought, the tail of speech or the line of a detail. */

import type { BubblePointer, TextElement } from '@tmc/core';

type Pen = Pick<
  CanvasRenderingContext2D,
  'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'closePath' | 'fill' | 'stroke' | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'lineJoin' | 'lineCap'
>;

export function drawPointer(ctx: Pen, pointer: BubblePointer, bubble: TextElement, unit = 1): void {
  ctx.fillStyle = bubble.backgroundColor ?? '#ffffff';
  ctx.strokeStyle = bubble.borderColor ?? '#cbd5e1';
  ctx.lineWidth = (bubble.borderWidth ?? 2) * unit;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (pointer.shape === 'dots') {
    for (const { x, y, r } of pointer.dots) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  ctx.beginPath();
  if (pointer.shape === 'line') {
    ctx.lineWidth = 3 * unit;
    ctx.moveTo(pointer.from.x, pointer.from.y);
    ctx.lineTo(pointer.to.x, pointer.to.y);
    ctx.stroke();
    return;
  }
  const [from, tip, to] = pointer.points;
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(to.x, to.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
