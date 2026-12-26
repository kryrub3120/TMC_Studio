/** An arrow of the 2.5D show: a raised shape on the grass, made like the players' tokens. */

import type { Position } from '@tmc/core';
import type { ArrowShape } from './arrowShape';
import type { Camera } from './camera';
import { shade } from './shade';

/** Height above the grass, in board pixels. */
const HEIGHT = 8;
const BADGE = 12;

export function drawArrow(ctx: CanvasRenderingContext2D, camera: Camera, { color, parts, badge }: ArrowShape, font: string, shadow = true): void {
  const outline = (part: readonly Position[], height: number, aside = 0) => {
    part.forEach(({ x, y }, i) => {
      const at = camera.project(x, y, height);
      const [left, top] = [at.x + aside * at.scale, at.y + aside * at.scale];
      if (i === 0) ctx.moveTo(left, top);
      else ctx.lineTo(left, top);
    });
    ctx.closePath();
  };
  // One path for all parts, so that a shadow does not get darker where they meet.
  const fill = (height: number, style: string, aside = 0) => {
    ctx.beginPath();
    parts.forEach((part) => outline(part, height, aside));
    ctx.fillStyle = style;
    ctx.fill();
  };

  const [{ x, y }] = parts[0];
  const thickness = HEIGHT * camera.project(x, y).scale * Math.sin(camera.tilt);
  const layers = Math.max(1, Math.ceil(thickness));
  const side = shade(color, -0.42);
  ctx.save();
  ctx.lineJoin = 'round';
  if (shadow) fill(0, 'rgba(0,0,0,0.32)', 4);
  for (let i = 0; i < layers; i += 1) fill((HEIGHT * i) / layers, side);
  fill(HEIGHT, color);

  if (badge) {
    const at = camera.project(badge.at.x, badge.at.y, HEIGHT);
    const radius = Math.max(BADGE * at.scale, 7);
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, radius, radius * camera.squash, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1a1a1a';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, radius * 0.12);
    ctx.stroke();
    ctx.font = `700 ${radius * 1.1}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(badge.label, at.x, at.y);
  }
  ctx.restore();
}
