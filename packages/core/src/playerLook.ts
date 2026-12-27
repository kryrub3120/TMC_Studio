/**
 * The shape and the colours of a player seen from above. The board, the 2.5D
 * film, the pictures in a PDF all draw from here, so a player looks the same
 * everywhere. Sizes are given for a player of radius 18.
 */

import type { PlayerElement, PlayerShape, Team } from './types.js';

const BASE = 18;
export type Point = readonly [number, number];

/** Corners of a regular body: how many, how far out, where the first one is, how much of a side the rounding takes. */
const BODIES: Record<Exclude<PlayerShape, 'circle'>, { corners: number; reach: number; from: number; round: number }> = {
  // A triangle reads smaller than a disc, so it is set larger and its number has room.
  triangle: { corners: 3, reach: 26, from: 0, round: 9.5 },
  square: { corners: 4, reach: 16.6 * Math.SQRT2, from: 45, round: 8 },
  diamond: { corners: 4, reach: 22.4, from: 0, round: 7 },
};

const STEPS = 6;

/** The edge of a player of this radius around its centre, the front (the apex of a triangle) up. */
export function playerOutline(shape: PlayerShape | undefined, radius: number): Point[] {
  const body = shape && shape !== 'circle' ? BODIES[shape] : undefined;
  if (!body) {
    return Array.from({ length: 40 }, (_, i) => {
      const angle = (i / 40) * Math.PI * 2;
      return [radius * Math.sin(angle), -radius * Math.cos(angle)] as const;
    });
  }
  const unit = radius / BASE;
  const corners = Array.from({ length: body.corners }, (_, i): Point => {
    const angle = ((body.from + (i * 360) / body.corners) * Math.PI) / 180;
    return [body.reach * unit * Math.sin(angle), -body.reach * unit * Math.cos(angle)];
  });
  const toward = (from: Point, to: Point): Point => {
    const share = (body.round * unit) / Math.hypot(to[0] - from[0], to[1] - from[1]);
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  };
  return corners.flatMap((corner, i) => {
    const start = toward(corner, corners[(i + corners.length - 1) % corners.length]);
    const end = toward(corner, corners[(i + 1) % corners.length]);
    return Array.from({ length: STEPS + 1 }, (_, step): Point => {
      const t = step / STEPS;
      const at = (axis: 0 | 1) => (1 - t) ** 2 * start[axis] + 2 * (1 - t) * t * corner[axis] + t ** 2 * end[axis];
      return [at(0), at(1)];
    });
  });
}

/** How far below its centre a player turned by `facing` reaches. */
export function playerReach(shape: PlayerShape | undefined, radius: number, facing: number): number {
  if (!shape || shape === 'circle') return radius;
  const angle = (facing * Math.PI) / 180;
  return Math.max(...playerOutline(shape, radius).map(([x, y]) => x * Math.sin(angle) + y * Math.cos(angle)));
}

/** A hex colour moved toward white (255) or black (0) by a share. */
export function mixColor(hex: string, toward: 0 | 255, share: number): string {
  const value = /^#([0-9a-f]{6})$/i.exec(hex.trim())?.[1];
  if (!value) return hex;
  const number = parseInt(value, 16);
  return `#${[16, 8, 0].map((shift) => Math.round(((number >> shift) & 255) + (toward - ((number >> shift) & 255)) * share)
    .toString(16).padStart(2, '0')).join('')}`;
}

export const MONO_INK = '#0b0b0b';
const PAPER = '#ffffff';
/** The second ring of a goalkeeper, as a share of the body. */
export const KEEPER_RING = { grow: 1.36, width: 1.7 } as const;
/** The white plate that keeps a number readable on stripes. */
export const NUMBER_PLATE = { width: 23, height: 19, radius: 5 } as const;

/** How a player looks without any colour. */
export interface MonoLook {
  fill: string;
  stripes: boolean;
  /** Width of the outline for a radius of 18. */
  width: number;
  dash?: readonly [number, number];
  number: string;
  keeper: boolean;
}

const MONO_TEAMS: Record<Team, Omit<MonoLook, 'keeper'>> = {
  home: { fill: MONO_INK, stripes: false, width: 2, number: PAPER },
  away: { fill: PAPER, stripes: false, width: 3.4, number: MONO_INK },
  team3: { fill: PAPER, stripes: true, width: 2.6, number: MONO_INK },
  team4: { fill: '#bdbdbd', stripes: false, width: 2.2, number: MONO_INK },
};

/** Team 1 black, 2 white with a heavy edge, 3 striped, 4 light grey; an own colour: white, dashed. */
export function monoLook(player: Pick<PlayerElement, 'team' | 'color' | 'isGoalkeeper' | 'number'>): MonoLook {
  const keeper = player.isGoalkeeper ?? player.number === 1;
  // The goalkeeper's colour wins over an own colour, as on the board.
  const own: Omit<MonoLook, 'keeper'> = { fill: PAPER, stripes: false, width: 2.4, dash: [4.5, 3], number: MONO_INK };
  return { ...(player.color && !keeper ? own : MONO_TEAMS[player.team] ?? MONO_TEAMS.home), keeper };
}

/** What a canvas must offer to have a mono body drawn on it. */
export interface MonoCanvas {
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  lineJoin: unknown;
  save(): void;
  restore(): void;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  clip(): void;
  fill(): void;
  stroke(): void;
  fillRect(x: number, y: number, width: number, height: number): void;
  setLineDash(segments: number[]): void;
  rotate(angle: number): void;
  translate(x: number, y: number): void;
}

/** Draws a body around (x, y). `trace` makes its path, `radius` is its size on this canvas. */
export function drawMonoBody(ctx: MonoCanvas, trace: () => void, look: MonoLook, radius: number, x = 0, y = 0): void {
  const unit = radius / BASE;
  ctx.save();
  ctx.lineJoin = 'round';
  trace();
  ctx.fillStyle = look.fill;
  ctx.fill();
  if (look.stripes) {
    ctx.save();
    trace();
    ctx.clip();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = MONO_INK;
    for (let at = -32 * unit; at < 32 * unit; at += 6.4 * unit) ctx.fillRect(at, -32 * unit, 3 * unit, 64 * unit);
    ctx.restore();
  }
  trace();
  ctx.strokeStyle = MONO_INK;
  ctx.lineWidth = look.width * unit;
  ctx.setLineDash(look.dash ? look.dash.map((length) => length * unit) : []);
  ctx.stroke();
  ctx.restore();
}
