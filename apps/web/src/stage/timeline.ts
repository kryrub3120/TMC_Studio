/** Timing of the show: how long each move takes and when phase titles appear. */

import { hasPosition, isPlayerElement, stepSeconds, turnLength, type BoardElement } from '@tmc/core';
import { easeInOutCubic } from '../hooks/useAnimationPlayback';

/** The camera tilts from the flat board during the first moments. */
export const INTRO_MS = 900;
const FINAL_HOLD_MS = 1800;
const TITLED_HOLD_MS = 1000;
const PLAIN_HOLD_MS = 260;
const READING_MS = 45;
const LONGEST_HOLD_MS = 4000;
/** Step duration (s) that lets every run take the time it needs; any other is kept exactly. */
const AUTO_STEP = 0.8;

export interface TimelineStep {
  elements: readonly BoardElement[];
  /** The phase has a title or a highlight to look at. */
  emphasized: boolean;
  /** Letters in the bubbles of this step, which need time to be read. */
  letters?: number;
  /** Own time (s) of the move into this step. */
  moveSeconds?: number;
}

export interface Moment {
  /** Step being left (or shown). */
  index: number;
  /** 0..1 of the move to the next step, evenly in time. */
  time: number;
  /** 0..1 of the move to the next step, as the players see it. */
  progress: number;
  /** Visibility of the title and highlight of this step and of the next one. */
  emphasis: number;
  nextEmphasis: number;
  /** 0..1 of the closing hold. */
  ending: number;
}

export interface Timeline {
  duration: number;
  /** When step `index` stands still with all its highlights visible. */
  restAt: (index: number) => number;
  at: (ms: number) => Moment;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Longer runs get more time, so the speed of the players looks natural, unless the coach set the time. */
export function moveDuration(from: readonly BoardElement[], to: readonly BoardElement[], stepDuration: number): number {
  if (stepDuration !== AUTO_STEP) return stepDuration * 1000;
  let longest = 0;
  for (const element of to) {
    if (!isPlayerElement(element)) continue;
    const before = from.find((e) => e.id === element.id);
    if (!before || !hasPosition(before)) continue;
    const points = [before.position, ...(element.motionPath ?? []), element.position];
    const run = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
    // A turn on the spot needs time to be seen, too.
    const turn = element.turnPath ? turnLength(0, element.turnPath) : 0;
    const gaze = turnLength((isPlayerElement(before) && before.gaze) || 0, [...(element.gazePath ?? []), element.gaze ?? 0]);
    longest = Math.max(longest, run, Math.max(turn, gaze) * 0.9);
  }
  return Math.max(1100, Math.min(2600, 900 + longest * 4.6));
}

export function buildTimeline(steps: readonly TimelineStep[], stepDuration: number): Timeline {
  const last = steps.length - 1;
  const segments: { start: number; hold: number; move: number }[] = [];
  let duration = 0;
  steps.forEach((step, i) => {
    const reading = step.letters ? Math.min(LONGEST_HOLD_MS, 700 + step.letters * READING_MS) : 0;
    const hold = i === last
      ? Math.max(FINAL_HOLD_MS, reading)
      : (i === 0 ? INTRO_MS : 0) + Math.max(step.emphasized ? TITLED_HOLD_MS : PLAIN_HOLD_MS, reading);
    const move = i === last ? 0 : moveDuration(step.elements, steps[i + 1].elements, stepSeconds(steps[i + 1], stepDuration));
    segments.push({ start: duration, hold, move });
    duration += hold + move;
  });

  return {
    duration,
    restAt: (index) => {
      const { start, hold } = segments[Math.max(0, Math.min(last, index))];
      return start + hold;
    },
    at: (ms) => {
      const now = Math.max(0, Math.min(duration, ms));
      let index = last;
      while (index > 0 && segments[index].start > now) index -= 1;
      const { start, hold, move } = segments[index];
      const time = move > 0 ? clamp01((now - start - hold) / move) : 0;
      return {
        index,
        time,
        progress: easeInOutCubic(time),
        emphasis: index === 0 ? Math.min(clamp01((now - INTRO_MS * 0.6) / 300), 1 - clamp01(time * 5)) : 1 - clamp01(time * 5),
        nextEmphasis: clamp01((time - 0.78) / 0.22),
        ending: index === last ? clamp01((now - start) / 500) : 0,
      };
    },
  };
}

/** The part of the show that leads to step `index` and stops there; the first step starts at the beginning. */
export function stepRange(timeline: Pick<Timeline, 'restAt'>, index: number): { from: number; to: number } {
  return { from: index > 0 ? timeline.restAt(index - 1) : 0, to: timeline.restAt(index) };
}

/** The step on the screen: the one being left, or the one arrived at when the move is more than half done. */
export function stepAt({ index, time }: Pick<Moment, 'index' | 'time'>): number {
  return time > 0.5 ? index + 1 : index;
}
