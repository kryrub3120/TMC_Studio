/**
 * Motion paths: how a player or the ball travels into a step.
 *
 * A path is stored on the element in the step where the movement ends, as the
 * points BETWEEN the previous position and the final one. Both ends come from
 * the elements themselves, so moving either end later never breaks the path.
 */

import type { Position } from './types.js';

/** Most points kept between the two ends of a movement. */
export const MAX_MOTION_POINTS = 40;

/** Movements that stray less than this from a straight line are straight: only a trembling hand. */
const STRAIGHT_BASE_PX = 5;
const STRAIGHT_RATIO = 0.02;

/** A stored run may differ this much from what was drawn; nobody can see it. */
const DETAIL_PX = 1.5;
/** The trail is read at this spacing before the trembling is taken out. */
const TRAIL_SPACING = 6;

/** A run has a handle where it strays this much from the line between its other handles. */
const HANDLE_DETAIL_PX = 14;
const MAX_CORNER_HANDLES = 6;
/** Room a leg needs for a handle in its middle. */
const MIN_LEG_WITH_HANDLE = 56;
/** From this turn (in degrees) on, a place on the run is a corner and stays one. */
const CORNER_DEGREES = 40;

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

const round = (n: number): number => Math.round(n * 10) / 10;

/** Indexes of the points that keep the shape within `tolerance` (Douglas-Peucker), ends included. */
function keyIndexes(points: readonly Position[], tolerance: number): number[] {
  const keep = new Set([0, points.length - 1]);
  const spans: [number, number][] = [[0, points.length - 1]];
  while (spans.length > 0) {
    const [a, b] = spans.pop()!;
    let farthest = -1;
    let most = tolerance;
    for (let i = a + 1; i < b; i += 1) {
      const d = distanceToSegment(points[i], points[a], points[b]);
      if (d > most) {
        farthest = i;
        most = d;
      }
    }
    if (farthest < 0) continue;
    keep.add(farthest);
    spans.push([a, farthest], [farthest, b]);
  }
  return [...keep].sort((a, b) => a - b);
}

/** At most `limit` points between the ends, giving up detail only when it has to. */
function keysWithin(points: readonly Position[], tolerance: number, limit: number): number[] {
  let detail = tolerance;
  let keys = keyIndexes(points, detail);
  while (keys.length - 2 > limit) {
    detail *= 1.35;
    keys = keyIndexes(points, detail);
  }
  return keys;
}

/** The whole run at an even spacing, corners between the samples included. */
function dense(points: readonly Position[], spacing: number): Position[] {
  const result: Position[] = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    // An even number, so that the middle of a straight leg is a point.
    const parts = 2 * Math.max(1, Math.ceil(distance(points[i - 1], points[i]) / spacing / 2));
    for (let part = 1; part <= parts; part += 1) result.push(lerp(points[i - 1], points[i], part / parts));
  }
  return result;
}

/** What is stored of a run: its points without the ends, or nothing for a straight one. */
function stored(points: readonly Position[]): Position[] | undefined {
  const from = points[0];
  const to = points[points.length - 1];
  const bend = Math.max(0, ...points.map((p) => distanceToSegment(p, from, to)));
  if (bend <= STRAIGHT_BASE_PX + distance(from, to) * STRAIGHT_RATIO) return undefined;
  const keys = keysWithin(points, DETAIL_PX, MAX_MOTION_POINTS).slice(1, -1);
  return keys.map((i) => ({ x: round(points[i].x), y: round(points[i].y) }));
}

/**
 * Turn the raw trail of a finger into the points of a run. The run goes where
 * the finger went: only its trembling is taken out, bends and corners stay.
 */
export function motionPathFromTrail(
  from: Position,
  trail: readonly Position[],
  to: Position,
): Position[] | undefined {
  const inner = trail.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  const points = dense([from, ...inner, to], TRAIL_SPACING);
  return stored(points.map((p, i) => (i === 0 || i === points.length - 1 ? p : {
    x: (points[i - 1].x + 2 * p.x + points[i + 1].x) / 4,
    y: (points[i - 1].y + 2 * p.y + points[i + 1].y) / 4,
  })));
}

/**
 * The same drawing between two other ends. For a run drawn again from where
 * the player already stands: its shape counts, its start is the previous step.
 */
export function moveTrail(trail: readonly Position[], drawnFrom: Position, from: Position, to: Position): Position[] {
  if (trail.length === 0) return [];
  const points = [drawnFrom, ...trail];
  const lengths = points.slice(1).map((p, i) => distance(points[i], p));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  const end = trail[trail.length - 1];
  let done = 0;
  return trail.map((p, i) => {
    done += lengths[i];
    const t = done / total;
    return {
      x: p.x + (from.x - drawnFrom.x) * (1 - t) + (to.x - end.x) * t,
      y: p.y + (from.y - drawnFrom.y) * (1 - t) + (to.y - end.y) * t,
    };
  });
}

/** A place on a run that the coach can drag to change its shape. */
export interface RunHandle {
  position: Position;
  /** Between two bends (or in the middle of a straight run): dragging it makes a new one. */
  between: boolean;
}

interface Grip extends RunHandle {
  /** Indexes on the dense run: the place itself and how far its change reaches. */
  at: number;
  start: number;
  end: number;
}

function grips(points: readonly Position[]): Grip[] {
  const keys = keysWithin(points, HANDLE_DETAIL_PX, MAX_CORNER_HANDLES);
  const along = [0];
  for (let i = 1; i < points.length; i += 1) along.push(along[i - 1] + distance(points[i - 1], points[i]));
  const middleOf = (a: number, b: number): number => {
    const half = (along[a] + along[b]) / 2;
    let at = a;
    while (at < b && along[at] < half) at += 1;
    return at;
  };
  return keys.slice(0, -1).flatMap((start, i): Grip[] => {
    const end = keys[i + 1];
    const legs: Grip[] = along[end] - along[start] < MIN_LEG_WITH_HANDLE
      ? []
      : [{ position: points[middleOf(start, end)], between: true, at: middleOf(start, end), start, end }];
    if (i + 2 < keys.length) legs.push({ position: points[end], between: false, at: end, start, end: keys[i + 2] });
    return legs;
  });
}

const HANDLE_SPACING = 8;

/** The handles of a run given by all its points, ends included, in the order of the run. */
export function runHandles(points: readonly Position[]): RunHandle[] {
  return grips(dense(points, HANDLE_SPACING)).map(({ position, between }) => ({ position, between }));
}

function isCorner(points: readonly Position[], at: number): boolean {
  const before = points[Math.max(0, at - 3)];
  const after = points[Math.min(points.length - 1, at + 3)];
  const turn = Math.atan2(after.y - points[at].y, after.x - points[at].x) - Math.atan2(points[at].y - before.y, points[at].x - before.x);
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > (CORNER_DEGREES * Math.PI) / 180;
}

/** The motion path after dragging handle `index` of the run to a new place. */
export function bendRun(points: readonly Position[], index: number, to: Position): Position[] | undefined {
  const run = dense(points, HANDLE_SPACING);
  const grip = grips(run)[index];
  if (!grip) return stored(run);
  const { at, start, end } = grip;
  const dx = to.x - run[at].x;
  const dy = to.y - run[at].y;
  // Corners keep their straight legs; everything else bends like an arc.
  const corner = isCorner(run, at);
  return stored(run.map((p, i) => {
    if (i <= start || i >= end) return p;
    const t = i <= at ? (i - start) / (at - start) : (end - i) / (end - at);
    const share = corner ? t : Math.sin((t * Math.PI) / 2);
    return { x: p.x + dx * share, y: p.y + dy * share };
  }));
}
