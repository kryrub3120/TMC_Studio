/**
 * The classic football: twelve dark patches and thin seams on a real sphere.
 * The board, the 2.5D show, the video and the diagrams on the websites all
 * draw this same ball, so it looks and rolls the same everywhere.
 */

import type { Position } from './types.js';

type Vec = readonly [number, number, number];

/** How far a ball has rolled: around the axis across (x, y), by `turn` radians. */
export interface BallSpin {
  x: number;
  y: number;
  turn: number;
}

/** Flat point lists [x0, y0, x1, y1, …] in ball radii around the centre, y down. */
export interface BallArt {
  patches: number[][];
  seams: number[][];
}

/** From the middle of a patch to its corners, in radians. */
const PATCH = 0.355;
const EDGE_POINTS = 4;
const SEAM_POINTS = 6;
/** Part of true rolling; at full speed the patches would only flicker. */
const ROLL = 0.55;
const RADIUS = 11;
/** Shorter moves do not turn the ball. */
const MIN_ROLL = 20;

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v: Vec): Vec => {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
};

/** The point `t` of the way from a to b over the surface. */
function between(a: Vec, b: Vec, t: number): Vec {
  const angle = Math.acos(Math.min(1, dot(a, b)));
  const s = Math.sin(angle);
  const p = Math.sin((1 - t) * angle) / s;
  const q = Math.sin(t * angle) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}

/** Rotation that rolls the front of the ball towards (x, y). */
function rolled(v: Vec, { x, y, turn }: BallSpin): Vec {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const along = v[0] * x + v[1] * y;
  const move = along * (cos - 1) + v[2] * sin;
  return [v[0] + x * move, v[1] + y * move, v[2] * cos - along * sin];
}

/** Patches and seams of a resting ball: one patch almost in front, the rest evenly around it. */
function build(): { patches: Vec[][]; seams: Vec[][] } {
  const golden = (1 + Math.sqrt(5)) / 2;
  const raw: Vec[] = [];
  for (const a of [-1, 1]) for (const b of [-golden, golden]) raw.push(unit([0, a, b]), unit([a, b, 0]), unit([b, 0, a]));
  const near = (c: Vec, all: Vec[]) => all.filter((o) => o !== c && dot(o, c) > 0.4);

  const front = raw[0];
  const right = unit(cross(front, near(front, raw)[0]));
  const up = cross(front, right);
  const centres = raw.map((v) =>
    rolled(rolled([dot(v, up), -dot(v, right), dot(v, front)], { x: -1, y: 0, turn: 0.2 }), { x: 0, y: -1, turn: 0.16 }),
  );

  const patches: Vec[][] = [];
  const seams: Vec[][] = [];
  centres.forEach((c, index) => {
    const around = near(c, centres);
    const u = unit(cross(c, around[0]));
    const v = cross(c, u);
    const angle = (o: Vec) => Math.atan2(dot(o, v), dot(o, u));
    around.sort((a, b) => angle(a) - angle(b));
    const reach = PATCH / Math.acos(dot(c, around[0]));
    const corners = around.map((o) => between(c, o, reach));
    patches.push(corners.flatMap((corner, i) =>
      Array.from({ length: EDGE_POINTS }, (_, j) => between(corner, corners[(i + 1) % corners.length], j / EDGE_POINTS))));
    for (const o of around) {
      if (centres.indexOf(o) < index) continue;
      seams.push(Array.from({ length: SEAM_POINTS }, (_, i) => between(c, o, reach + ((1 - 2 * reach) * i) / (SEAM_POINTS - 1))));
    }
  });
  return { patches, seams };
}

let sphere: ReturnType<typeof build> | undefined;
let resting: BallArt | undefined;

function project(spin?: BallSpin): BallArt {
  sphere ??= build();
  const turned = (points: Vec[]) => (spin ? points.map((p) => rolled(p, spin)) : points);
  const patches: number[][] = [];
  for (const patch of sphere.patches) {
    const points = turned(patch);
    if (!points.some((p) => p[2] > 0)) continue;
    // What is behind the horizon ends at the edge of the ball.
    patches.push(points.flatMap(([x, y, z]) => {
      const edge = z < 0 ? Math.hypot(x, y) || 1 : 1;
      return [x / edge, y / edge];
    }));
  }
  const seams: number[][] = [];
  for (const seam of sphere.seams) {
    const seen = turned(seam).filter((p) => p[2] > 0);
    if (seen.length > 1) seams.push(seen.flatMap(([x, y]) => [x, y]));
  }
  return { patches, seams };
}

/** What is seen of the ball, looking from above; without `spin` the ball rests. */
export function ballArt(spin?: BallSpin | null): BallArt {
  if (spin && spin.turn !== 0) return project(spin);
  resting ??= project();
  return resting;
}

/**
 * Roll of a ball at `at` on its way between two places. It makes only whole
 * turns, so it ends as it started and does not jump when the next step begins.
 */
export function ballSpin(from: Position, to: Position, at: Position): BallSpin | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < MIN_ROLL) return null;
  const x = dx / length;
  const y = dy / length;
  const done = Math.max(0, Math.min(1, ((at.x - from.x) * x + (at.y - from.y) * y) / length));
  if (done === 0 || done === 1) return null;
  const turns = Math.max(1, Math.round((length * ROLL) / (2 * Math.PI * RADIUS)));
  return { x, y, turn: done * turns * 2 * Math.PI };
}
