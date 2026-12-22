/**
 * Turns recorded with a finger: how a body or a gaze moves into a step.
 *
 * Like a motion path, a turn is stored on the player in the step where it
 * ends. It keeps the way round the coach chose (also over the back) and the
 * places where the finger turned back, so a look over the shoulder and back
 * is played as it was made.
 */

import { turnTowards } from './facing.js';
import type { PlayerElement, PlayerOrientationSettings } from './types.js';

/** Going back less than this is a trembling finger, not a new turn. */
const MIN_SWING = 25;
/** Most changes of direction kept in one gesture. */
const MAX_SWINGS = 8;
/** Nobody looks further than straight behind them. */
export const MAX_GAZE = 180;

const normalize = (degrees: number): number => ((degrees % 360) + 360) % 360;
/** The same angle as a turn of -180 (exclusive) to 180. */
const shortest = (degrees: number): number => 180 - normalize(180 - degrees);

/** The values where a movement turned back, then its end. Small swings are left out. */
export function swingsOf(start: number, values: readonly number[]): number[] {
  const swings: number[] = [];
  let extreme = start;
  let heading = 0;
  for (const value of values) {
    if (heading === 0) {
      if (Math.abs(value - start) < MIN_SWING) continue;
      heading = Math.sign(value - start);
      extreme = value;
    } else if ((value - extreme) * heading > 0) extreme = value;
    else if ((extreme - value) * heading >= MIN_SWING) {
      swings.push(extreme);
      heading = -heading;
      extreme = value;
    }
  }
  return [...swings.slice(0, MAX_SWINGS), values[values.length - 1] ?? start].map(Math.round);
}

export interface TurnRecorder {
  /** Next angle of the gesture; returns how far it has turned since the start. */
  add: (angle: number) => number;
  /** Places where the gesture turned back, then its end, in degrees from the start. */
  path: () => number[];
}

/** Follows angles (0..360) as one continuous turn. */
export function recordTurn(startAngle: number, limits: readonly [number, number] = [-Infinity, Infinity]): TurnRecorder {
  let angle = startAngle;
  let turned = 0;
  const values: number[] = [];
  return {
    add: (next) => {
      turned = Math.max(limits[0], Math.min(limits[1], turned + shortest(next - angle)));
      angle = next;
      values.push(turned);
      return turned;
    },
    path: () => swingsOf(0, values),
  };
}

/** All angles are finite, so the turn can be played and saved. */
const usable = (path: readonly number[] | undefined): path is readonly number[] =>
  Array.isArray(path) && path.length > 0 && path.every((n) => Number.isFinite(n));

/**
 * The turn from one direction to another as degrees from the start. A recorded
 * turn gives the way round; it still ends at `to` when either end changed later.
 */
export function bodyTurn(from: number, to: number, recorded?: readonly number[]): number[] {
  const direct = shortest(to - from);
  if (!usable(recorded)) return [direct];
  const total = direct + 360 * Math.round((recorded[recorded.length - 1] - direct) / 360);
  return [...recorded.slice(0, -1), total];
}

/**
 * Add a gesture to the turn a player already makes into this step, which now
 * ends at `start`. Undefined when the result is just the shortest way round.
 */
export function extendTurn(from: number, start: number, recorded: readonly number[] | undefined, gesture: readonly number[]): number[] | undefined {
  const turn = bodyTurn(from, start, recorded);
  const before = turn[turn.length - 1];
  const path = swingsOf(0, [...turn, ...gesture.map((n) => before + n)]);
  return path.length === 1 && Math.abs(path[0]) <= 180 ? undefined : path;
}

/** Add a gesture to the looks on the way into this step; `previous` is the gaze in the step before. */
export function extendGaze(previous: number, player: Pick<PlayerElement, 'gaze' | 'gazePath'>, gesture: readonly number[]): { gaze: number; gazePath?: number[] } {
  const start = player.gaze ?? 0;
  const path = swingsOf(previous, [...(player.gazePath ?? []), start, ...gesture.map((n) => start + n)]);
  const gaze = path[path.length - 1];
  return path.length > 1 ? { gaze, gazePath: path.slice(0, -1) } : { gaze };
}

const smoothstep = (t: number): number => t * t * (3 - 2 * t);

/** Place on the way through `stops` at `t` (0..1). Every leg gets time for its length and starts and ends softly. */
export function alongTurn(start: number, stops: readonly number[], t: number): number {
  if (t <= 0 || stops.length === 0) return start;
  const end = stops[stops.length - 1];
  if (t >= 1) return end;
  if (stops.length === 1) return start + (end - start) * t;
  const points = [start, ...stops];
  // Short legs still take a moment, or the head would twitch.
  const lengths = stops.map((stop, i) => Math.abs(stop - points[i]) + 30);
  let left = lengths.reduce((sum, n) => sum + n, 0) * t;
  for (let i = 0; i < lengths.length; i += 1) {
    if (left <= lengths[i]) return points[i] + (stops[i] - points[i]) * smoothstep(left / lengths[i]);
    left -= lengths[i];
  }
  return end;
}

/** Degrees turned on the way, there and back. */
export function turnLength(start: number, stops: readonly number[]): number {
  return stops.reduce((sum, stop, i) => sum + Math.abs(stop - (i === 0 ? start : stops[i - 1])), 0);
}

/** Direction at `t` of a recorded turn, 0..360. */
export function turnedDirection(from: number, to: number, recorded: readonly number[] | undefined, t: number): number {
  if (!usable(recorded)) return turnTowards(from, to, t);
  return normalize(from + alongTurn(0, bodyTurn(from, to, recorded), t));
}

/** Where a player looks, in degrees from the way the body faces; 0 unless the coach separated the two. */
export function gazeOf(player: PlayerElement, settings?: Pick<PlayerOrientationSettings, 'separateVision'>): number {
  if (settings?.separateVision !== true || !Number.isFinite(player.gaze)) return 0;
  return Math.max(-MAX_GAZE, Math.min(MAX_GAZE, player.gaze!));
}

/** Gaze on the way into the next step: always round the front, like a real head. */
export function gazeAt(from: PlayerElement, to: PlayerElement | undefined, settings: Pick<PlayerOrientationSettings, 'separateVision'> | undefined, t: number): number {
  const start = gazeOf(from, settings);
  if (!to || settings?.separateVision !== true) return start;
  const swings = usable(to.gazePath) ? to.gazePath : [];
  return alongTurn(start, [...swings, gazeOf(to, settings)], t);
}
