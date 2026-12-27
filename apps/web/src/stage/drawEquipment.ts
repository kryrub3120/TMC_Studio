/**
 * Training equipment standing on the grass in 2.5D: goals, mannequins, cones,
 * poles, hurdles, hoops and ladders, all built from places on the ground and
 * heights above it, so they turn and shrink together with the pitch.
 */

import { hurdleStripe, type EquipmentElement, type Position } from '@tmc/core';
import type { Camera, ScreenPoint } from './camera';
import { shade } from './shade';

type Point = Pick<ScreenPoint, 'x' | 'y'>;

const SHADOW = 'rgba(0,0,0,0.3)';
const WHITE = '#f8faf8';

function trace(ctx: CanvasRenderingContext2D, points: readonly Point[], closed = false): void {
  ctx.beginPath();
  points.forEach(({ x, y }, i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
}

/** On a gently tilted pitch things would look like stumps, so they are drawn taller than they are. */
function rise({ tilt }: Camera): number {
  const lean = Math.sin(tilt);
  return lean < 0.01 ? 0 : (0.9 * Math.min(1, lean / 0.45)) / lean;
}

export interface GoalShape {
  /** Middle of the goal line. */
  center: Position;
  /** Unit vector from the mouth to the net. */
  out: Position;
  mouth: number;
  tall: number;
  deep: number;
  color: string;
}

export function drawGoal(ctx: CanvasRenderingContext2D, camera: Camera, { center, out, mouth, tall, deep, color }: GoalShape, alpha = 1): void {
  const up = rise(camera);
  const corner = (side: number, back: number, height: number) =>
    camera.project(center.x - (out.y * mouth * side) / 2 + out.x * back, center.y + (out.x * mouth * side) / 2 + out.y * back, height * up);
  const line = (points: ScreenPoint[], width: number, strength: number) => {
    ctx.globalAlpha = alpha * strength;
    ctx.lineWidth = Math.max(1, width * points[0].scale);
    trace(ctx, points);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  trace(ctx, [corner(-1, 0, 0), corner(1, 0, 0), corner(1, deep, 0), corner(-1, deep, 0)], true);
  ctx.fill();
  ctx.strokeStyle = color;
  // The roof goes back a little before the net falls to the ground.
  const roof = deep * 0.4;
  for (let i = 0; i <= 10; i += 1) {
    const side = -1 + i / 5;
    line([corner(side, 0, tall), corner(side, roof, tall), corner(side, deep, 0)], 0.7, 0.32);
  }
  for (let i = 0; i <= 3; i += 1) {
    const part = i / 4;
    const back = roof + (deep - roof) * part;
    const height = tall * (1 - part);
    line([corner(-1, 0, height), corner(-1, back, height), corner(1, back, height), corner(1, 0, height)], 0.7, 0.32);
  }
  line([corner(-1, 0, 0), corner(-1, deep, 0), corner(1, deep, 0), corner(1, 0, 0)], 1.2, 0.6);
  line([corner(-1, 0, 0), corner(-1, 0, tall), corner(1, 0, tall), corner(1, 0, 0)], 3.4, 1);
  ctx.restore();
}

/** Draws the equipment; `alpha` is its opacity. */
export function drawEquipment(ctx: CanvasRenderingContext2D, camera: Camera, item: EquipmentElement, place: Position, alpha: number): void {
  const { squash } = camera;
  const { color, scale: size, variant } = item;
  const turn = (item.rotation * Math.PI) / 180;
  const up = rise(camera);
  const along = { x: Math.cos(turn), y: Math.sin(turn) };
  /** `u` along the front of the thing, `v` towards the viewer of the board, in its own size. */
  const spot = (u: number, v: number, height = 0) =>
    camera.project(place.x + (along.x * u - along.y * v) * size, place.y + (along.y * u + along.x * v) * size, height * size * up);
  const disc = (at: ScreenPoint, radius: number, fill: string) => {
    const r = radius * size * at.scale;
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, r, r * squash, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const shadow = (at: ScreenPoint, radius: number) =>
    disc({ ...at, x: at.x + radius * size * at.scale * 0.22, y: at.y + radius * size * at.scale * 0.16 }, radius, SHADOW);
  /** A round thing with its sides, wide `low` at the bottom and `high` at the top. */
  const barrel = (low: ScreenPoint, lowRadius: number, high: ScreenPoint, highRadius: number, fill: string) => {
    const a = lowRadius * size * low.scale;
    const b = highRadius * size * high.scale;
    const light = ctx.createLinearGradient(low.x - a, 0, low.x + a, 0);
    light.addColorStop(0, shade(fill, -0.1));
    light.addColorStop(0.35, shade(fill, 0.22));
    light.addColorStop(1, shade(fill, -0.38));
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.ellipse(low.x, low.y, a, a * squash, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(low.x, low.y, a, a * squash, 0, 0, Math.PI);
    ctx.lineTo(high.x - b, high.y);
    ctx.ellipse(high.x, high.y, b, b * squash, 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  };
  /** A round bar between two places. */
  const bar = (from: ScreenPoint, to: ScreenPoint, width: number, fill = color) => {
    ctx.lineCap = 'round';
    for (const [grow, stroke] of [[1, shade(fill, -0.42)], [0.62, fill]] as const) {
      ctx.lineWidth = Math.max(1.2, width * size * from.scale) * grow;
      ctx.strokeStyle = stroke;
      trace(ctx, [from, to]);
      ctx.stroke();
    }
  };

  const cone = (radius: number, tall: number, stripes: readonly [number, number][]) => {
    shadow(spot(0, 0), radius * 1.05);
    barrel(spot(0, 0), radius, spot(0, 0, 2.5), radius, shade(color, -0.45));
    disc(spot(0, 0, 2.5), radius, shade(color, -0.25));
    const wide = (part: number) => radius * (0.72 - 0.54 * part);
    const piece = (a: number, b: number, fill: string) =>
      barrel(spot(0, 0, 2.5 + tall * a), wide(a), spot(0, 0, 2.5 + tall * b), wide(b), fill);
    piece(0, 1, color);
    for (const [a, b] of stripes) piece(a, b, WHITE);
    disc(spot(0, 0, 2.5 + tall), wide(1), shade(color, -0.45));
  };

  const mannequin = (u: number) => {
    const foot = spot(u, 0);
    const k = size * foot.scale;
    const high = (height: number) => spot(u, 0, height);
    // Seen from the side it is thinner, but never a line.
    const front = Math.abs(camera.look(along.x, along.y).right);
    const wide = (0.62 + 0.38 * front) * k;
    shadow(foot, 11);
    barrel(foot, 10.5, high(2), 10.5, shade(color, -0.55));
    disc(high(2), 10.5, shade(color, -0.4));
    for (const side of [-1, 1]) {
      const low = high(2);
      const top = high(18);
      bar({ ...low, x: low.x + side * 4.6 * wide }, { ...top, x: top.x + side * 4.6 * wide }, 3);
    }
    const hip = high(16);
    const chest = high(39);
    const neck = high(46);
    const head = high(55);
    const body = (dx: number, dy: number) => {
      ctx.beginPath();
      ctx.moveTo(hip.x - 8 * wide + dx, hip.y + dy);
      ctx.lineTo(chest.x - 11.5 * wide + dx, chest.y + dy);
      ctx.quadraticCurveTo(neck.x - 11.5 * wide + dx, neck.y + dy, neck.x - 4 * wide + dx, neck.y + dy);
      ctx.lineTo(neck.x + 4 * wide + dx, neck.y + dy);
      ctx.quadraticCurveTo(neck.x + 11.5 * wide + dx, neck.y + dy, chest.x + 11.5 * wide + dx, chest.y + dy);
      ctx.lineTo(hip.x + 8 * wide + dx, hip.y + dy);
      ctx.closePath();
      ctx.moveTo(head.x + 5.2 * k + dx, head.y + dy);
      ctx.ellipse(head.x + dx, head.y + dy, 5.2 * k, 6.4 * k, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = shade(color, -0.45);
    for (let i = 3; i > 0; i -= 1) {
      body(i * 0.9 * k, i * 0.25 * k);
      ctx.fill();
    }
    const light = ctx.createLinearGradient(0, head.y, 0, hip.y);
    light.addColorStop(0, shade(color, 0.2));
    light.addColorStop(1, shade(color, -0.08));
    ctx.fillStyle = light;
    body(0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(0.8, 1.1 * k);
    ctx.stroke();
  };

  if (item.equipmentType === 'goal') {
    const mini = variant === 'mini';
    const mouth = (mini ? 54 : 110) * size;
    drawGoal(ctx, camera, {
      center: place, out: { x: along.y, y: -along.x }, mouth, tall: mouth * (mini ? 0.5 : 0.38), deep: mouth * 0.28, color,
    }, alpha);
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';
  switch (item.equipmentType) {
    case 'mannequin':
      if (variant === 'flat') {
        // Lying on the grass, as thick as a mattress.
        const outline = (height: number, dx = 0) => Array.from({ length: 28 }, (_, i) => {
          const angle = (i / 28) * Math.PI * 2;
          const p = spot(Math.cos(angle) * 25, Math.sin(angle) * 9, height);
          return { x: p.x + dx, y: p.y + dx * 0.6 };
        });
        for (const [height, fill, dx] of [[0, SHADOW, 3 * size * spot(0, 0).scale], [0, shade(color, -0.42), 0], [2, shade(color, -0.42), 0], [4, color, 0]] as const) {
          trace(ctx, outline(height, dx), true);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      } else {
        const places = variant === 'wall_3' ? [-25, 0, 25] : [0];
        // The farthest one first.
        places.sort((a, b) => spot(a, 0).y - spot(b, 0).y).forEach(mannequin);
      }
      break;
    case 'cone':
      if (variant === 'flat') {
        shadow(spot(0, 0), 17);
        barrel(spot(0, 0), 16, spot(0, 0, 7), 6, color);
        disc(spot(0, 0, 7), 6, shade(color, -0.45));
      } else if (variant === 'tall') cone(12.5, 44, [[0.3, 0.46], [0.62, 0.76]]);
      else cone(13.5, 30, [[0.42, 0.66]]);
      break;
    case 'pole':
      shadow(spot(0, 0), 8);
      barrel(spot(0, 0), 7.5, spot(0, 0, 3), 6, shade(color, -0.35));
      disc(spot(0, 0, 3), 6, shade(color, -0.2));
      bar(spot(0, 0, 3), spot(0, 0, 50), 4.4);
      break;
    case 'hurdle': {
      const stripe = hurdleStripe(color);
      const legs = stripe === '#000000' ? stripe : '#cbd5e1';
      for (const u of [-23, 23]) {
        bar({ ...spot(u, -6), x: spot(u, -6).x + 2 }, spot(u, 8), 3, '#1f2937');
        bar(spot(u, -6), spot(u, 6), 3.4, legs);
        bar(spot(u, 0), spot(u, 0, 17), 3.4, legs);
      }
      bar(spot(-24, 0, 17), spot(24, 0, 17), 4.6, '#f1f5f9');
      // Red pieces on the white bar.
      ctx.strokeStyle = stripe;
      ctx.lineCap = 'butt';
      ctx.lineWidth = Math.max(1.2, 3.4 * size * spot(0, 0).scale);
      for (const u of [-24, -4.8, 14.4]) {
        trace(ctx, [spot(u, 0, 17), spot(u + 9.6, 0, 17)]);
        ctx.stroke();
      }
      break;
    }
    case 'rebounder': {
      // The frame leans back: its foot on the grass in front, its top edge high behind it.
      const low = [spot(-26, 8, 0), spot(26, 8, 0)];
      const high = [spot(-19, -8, 30), spot(19, -8, 30)];
      const between = (a: ScreenPoint, b: ScreenPoint, part: number) => ({ x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part, scale: a.scale + (b.scale - a.scale) * part });
      shadow(spot(0, 2), 18);
      for (const [i, u] of [-22, 22].entries()) {
        bar(high[i], spot(u, -18, 0), 2.6, '#64748b');
        bar(spot(u, -18, 0), low[i], 2.6, '#64748b');
      }
      trace(ctx, [high[0], high[1], low[1], low[0]], true);
      ctx.save();
      ctx.globalAlpha = alpha * 0.25;
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = color === '#000000' ? color : 'rgba(226,232,240,0.85)';
      ctx.lineWidth = Math.max(0.6, 0.9 * size * low[0].scale);
      for (const part of [0.25, 0.5, 0.75]) {
        trace(ctx, [between(high[0], high[1], part), between(low[0], low[1], part)]);
        ctx.stroke();
      }
      for (const part of [0.33, 0.66]) {
        trace(ctx, [between(high[0], low[0], part), between(high[1], low[1], part)]);
        ctx.stroke();
      }
      for (const [from, to] of [[high[0], high[1]], [high[1], low[1]], [low[1], low[0]], [low[0], high[0]]]) bar(from, to, 3.6);
      break;
    }
    case 'hoop': {
      const ring = (height: number) => Array.from({ length: 36 }, (_, i) => spot(Math.cos((i / 18) * Math.PI) * 20, Math.sin((i / 18) * Math.PI) * 20, height));
      for (const [height, stroke] of [[0, shade(color, -0.45)], [2.4, color]] as const) {
        trace(ctx, ring(height), true);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = Math.max(1.5, 4 * size * spot(0, 0).scale);
        ctx.stroke();
      }
      break;
    }
    case 'ladder':
      for (const [height, fill] of [[0, shade(color, -0.5)], [1.6, color]] as const) {
        ctx.strokeStyle = fill;
        ctx.lineCap = 'butt';
        const line = (a: ScreenPoint, b: ScreenPoint) => {
          ctx.lineWidth = Math.max(1.2, 3 * size * a.scale);
          trace(ctx, [a, b]);
          ctx.stroke();
        };
        for (const u of [-18.5, 18.5]) line(spot(u, -31.5, height), spot(u, 31.5, height));
        for (let i = 0; i < 5; i += 1) line(spot(-18.5, -30 + i * 15, height), spot(18.5, -30 + i * 15, height));
      }
      break;
  }
  ctx.restore();
}
