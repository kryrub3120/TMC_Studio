/**
 * Motion paths: how a player or the ball travels into a step.
 *
 * A path is stored on the element in the step where the movement ends, as the
 * points BETWEEN the previous position and the final one. Both ends come from
 * the elements themselves, so moving either end later never breaks the path.
 */

import type { Position } from './types.js';

/** Most points kept between the two ends of a movement. */
export const MAX_MOTION_POINTS = 16;

/** Movements that stray less than this from a straight line are straight. */
const STRAIGHT_BASE_PX = 6;
const STRAIGHT_RATIO = 0.08;

const distance = (a: Position, b: Position): number => Math.hypot(b.x - a.x, b.y - a.y);

const lerp = (a: Position, b: Position, t: number): Position => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

function distanceToSegment(p: Position, a: Position, b: Position): number {
  const lengthSq = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (lengthSq === 0) return distance(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / lengthSq));
  return distance(p, lerp(a, b, t));
}

/** Position `t` (0..1) of the way along a path, measured by its length. */
export function positionAlongPath(
  from: Position,
  via: readonly Position[] | undefined,
  to: Position,
  t: number,
): Position {
  if (!via || via.length === 0) return lerp(from, to, t);
  if (t <= 0) return from;
  if (t >= 1) return to;

  const points = [from, ...via, to];
  const lengths = points.slice(1).map((point, i) => distance(points[i], point));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let left = total * t;
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i] && lengths[i] > 0) return lerp(points[i], points[i + 1], left / lengths[i]);
    left -= lengths[i];
  }
  return to;
}

/**
 * Turn the raw trail of a finger into the points of a run: a nearly straight
 * trail gives no points, a bent one is smoothed and evenly resampled.
 */
export function motionPathFromTrail(
  from: Position,
  trail: readonly Position[],
  to: Position,
): Position[] | undefined {
  const inner = trail.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const bend = Math.max(0, ...inner.map((p) => distanceToSegment(p, from, to)));
  if (bend <= STRAIGHT_BASE_PX + distance(from, to) * STRAIGHT_RATIO) return undefined;

  // Evenly spaced points first, so a finger that paused does not weigh more.
  const samples = Array.from({ length: MAX_MOTION_POINTS }, (_, i) =>
    positionAlongPath(from, inner, to, (i + 1) / (MAX_MOTION_POINTS + 1)),
  );
  let points = [from, ...samples, to];
  for (let pass = 0; pass < 2; pass += 1) {
    points = points.map((p, i) =>
      i === 0 || i === points.length - 1
        ? p
        : {
            x: (points[i - 1].x + 2 * p.x + points[i + 1].x) / 4,
            y: (points[i - 1].y + 2 * p.y + points[i + 1].y) / 4,
          },
    );
  }
  const round = (n: number): number => Math.round(n * 10) / 10;
  return points.slice(1, -1).map((p) => ({ x: round(p.x), y: round(p.y) }));
}
