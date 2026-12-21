/**
 * Where elements are between two animation steps.
 *
 * Pure functions: positions, directions, sizes, zones, arrow ends and fading. The board applies
 * them during playback (see app/board/canvas/PlaybackMotion).
 */

import {
  directionTo,
  hasPosition,
  hasSetDirection,
  isArrowElement,
  isBallElement,
  isPlayerElement,
  isZoneElement,
  positionAlongPath,
  standingDirection,
  turnTowards,
  watchedBall,
} from '@tmc/core';
import type { BoardElement, PlayerElement } from '@tmc/core';
import { ballCarrier } from '../store/slices/elementDrag';

type Point = { x: number; y: number };

function lerpPoint(from: Point, to: Point, t: number): Point {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

function findNext(nextStepElements: unknown[] | null, elementId: string): unknown {
  return nextStepElements?.find((e) => (e as { id?: string }).id === elementId);
}

/**
 * Position of an element `progress01` of the way to its place in the next
 * step. An element missing from the next step (it disappears) or with no
 * position there stays where it is until the step changes.
 */
export function interpolatePosition(
  nextStepElements: unknown[] | null,
  elementId: string,
  currentPos: Point,
  progress01: number,
): Point {
  const nextEl = findNext(nextStepElements, elementId);
  if (!nextEl || !hasPosition(nextEl as never)) return currentPos;
  const { position, motionPath } = nextEl as { position: Point; motionPath?: Point[] };
  return positionAlongPath(currentPos, motionPath, position, progress01);
}

/**
 * A ball at the feet of the same player in both steps runs with that player,
 * bends included. Null for anything else.
 */
export function interpolateCarriedBall(
  current: readonly BoardElement[],
  next: readonly BoardElement[] | null,
  elementId: string,
  currentPos: Point,
  progress01: number,
): Point | null {
  const ball = next?.find((e) => e.id === elementId);
  if (!next || !ball || !isBallElement(ball) || ball.motionPath) return null;
  const from = ballCarrier(current, currentPos);
  const to = from && ballCarrier(next, ball.position);
  if (!from || !to || from.id !== to.id || !hasPosition(from) || !hasPosition(to)) return null;
  const feet = interpolatePosition(next as unknown[], from.id, from.position, progress01);
  const offset = lerpPoint(
    { x: currentPos.x - from.position.x, y: currentPos.y - from.position.y },
    { x: ball.position.x - to.position.x, y: ball.position.y - to.position.y },
    progress01,
  );
  return { x: feet.x + offset.x, y: feet.y + offset.y };
}

/** Zone position and size `progress01` of the way to the next step. */
export function interpolateZone(
  nextStepElements: unknown[] | null,
  elementId: string,
  currentPos: Point,
  currentWidth: number,
  currentHeight: number,
  progress01: number,
): { position: Point; width: number; height: number } {
  const nextEl = findNext(nextStepElements, elementId);
  if (!nextEl || !isZoneElement(nextEl as never)) {
    return { position: currentPos, width: currentWidth, height: currentHeight };
  }
  const zone = nextEl as { position: Point; width: number; height: number };
  return {
    position: lerpPoint(currentPos, zone.position, progress01),
    width: currentWidth + (zone.width - currentWidth) * progress01,
    height: currentHeight + (zone.height - currentHeight) * progress01,
  };
}

/** Arrow endpoints `progress01` of the way to the next step. */
export function interpolateArrowEndpoints(
  nextStepElements: unknown[] | null,
  elementId: string,
  currentStart: Point,
  currentEnd: Point,
  progress01: number,
): { start: Point; end: Point } {
  const nextEl = findNext(nextStepElements, elementId);
  if (!nextEl || !isArrowElement(nextEl as never)) return { start: currentStart, end: currentEnd };
  const arrow = nextEl as { startPoint: Point; endPoint: Point };
  return {
    start: lerpPoint(currentStart, arrow.startPoint, progress01),
    end: lerpPoint(currentEnd, arrow.endPoint, progress01),
  };
}

/** Elements of the next step that the current step does not have. */
export function arrivingElements<T extends { id: string }>(current: readonly T[], next: readonly T[] | null): T[] {
  if (!next) return [];
  const currentIds = new Set(current.map((e) => e.id));
  return next.filter((e) => !currentIds.has(e.id));
}

/**
 * How far an element is from its place in the current step, and how visible,
 * for any progress. Zones and arrows only fade: they are drawn at their
 * interpolated shape (see interpolateZone and interpolateArrowEndpoints).
 */
export function elementMotion(
  element: BoardElement,
  current: readonly BoardElement[],
  next: readonly BoardElement[] | null,
): (progress01: number) => { x: number; y: number; opacity: number } {
  const { id } = element;
  const stays = current.some((e) => e.id === id);
  const continues = !next || next.some((e) => e.id === id);
  const opacityAt = (t: number) => (!continues ? 1 - t : stays ? 1 : t);
  if (!next || !stays || !continues || !hasPosition(element) || isZoneElement(element)) {
    return (t) => ({ x: 0, y: 0, opacity: opacityAt(t) });
  }
  const from = element.position;
  return (t) => {
    if (t === 0) return { x: 0, y: 0, opacity: 1 };
    const at =
      interpolateCarriedBall(current, next, id, from, t) ?? interpolatePosition(next as unknown[], id, from, t);
    return { x: at.x - from.x, y: at.y - from.y, opacity: 1 };
  };
}

/** Runs shorter than this do not turn a player. */
const MIN_TURNING_RUN = 36;
/** Up to this far a player goes backwards rather than turn their back on the ball. */
const MAX_BACKWARDS_RUN = 110;

const smoothstep = (x: number): number => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};

function runLength(from: Point, via: readonly Point[] = [], to: Point): number {
  const points = [from, ...via, to];
  return points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
}

/**
 * Direction a player faces on the way to the next step (see core/facing).
 * With `auto`, players without a direction watch the ball and face their run.
 */
export function facingMotion(
  player: PlayerElement,
  current: readonly BoardElement[],
  next: readonly BoardElement[] | null,
  auto: boolean,
): (progress01: number) => number {
  const standing = (p: PlayerElement, elements: readonly BoardElement[]) =>
    auto ? standingDirection(p, elements) : p.orientation ?? 0;
  const arrival = next?.find((e) => e.id === player.id);
  const from = standing(player, current);
  if (!next || !arrival || !isPlayerElement(arrival) || !current.some((e) => e.id === player.id)) return () => from;
  const to = standing(arrival, next);
  if (!auto || hasSetDirection(player) || hasSetDirection(arrival)) {
    return (t) => turnTowards(from, to, t);
  }

  const ball = watchedBall(current, player.position);
  const run = runLength(player.position, arrival.motionPath, arrival.position);
  const at = (t: number) => positionAlongPath(player.position, arrival.motionPath, arrival.position, t);
  const ballMotion = ball ? elementMotion(ball, current, next) : undefined;
  const watching = (t: number, position: Point): number => {
    if (!ball || !ballMotion) return turnTowards(from, to, t);
    const moved = ballMotion(t);
    return directionTo(position, { x: ball.position.x + moved.x, y: ball.position.y + moved.y }) ?? from;
  };
  return (t) => {
    if (t <= 0) return from;
    if (t >= 1) return to;
    const look = watching(t, at(t));
    const running = run < MIN_TURNING_RUN ? undefined : directionTo(at(Math.max(0, t - 0.03)), at(Math.min(1, t + 0.03)));
    if (running === undefined) return look;
    const away = Math.abs(((running - look + 540) % 360) - 180);
    if (away > 110 && run < MAX_BACKWARDS_RUN) return look;
    return turnTowards(look, running, smoothstep(t / 0.22) * (1 - smoothstep((t - 0.72) / 0.28)));
  };
}

/** What a missing size means, for elements that get one only in one of the steps. */
const DEFAULT_LOOK: Record<string, Record<string, number>> = {
  player: { radius: 18, opacity: 1, fontSize: 14 },
  ball: { radius: 11 },
};
const LOOK_KEYS = ['radius', 'scale', 'fontSize', 'opacity', 'rotation', 'points'] as const;

type Look = Partial<Record<(typeof LOOK_KEYS)[number], unknown>> & { type?: string };

/** Size, rotation or outline differs in the next step, so the element is drawn on every frame. */
export function changesLook(element: BoardElement, next: readonly BoardElement[] | null): boolean {
  const target = next?.find((e) => e.id === element.id) as Look | undefined;
  if (!target || target.type !== element.type) return false;
  const defaults = DEFAULT_LOOK[element.type] ?? {};
  return LOOK_KEYS.some((key) => {
    const a = (element as Look)[key] ?? defaults[key];
    const b = target[key] ?? defaults[key];
    return a !== b && JSON.stringify(a) !== JSON.stringify(b);
  });
}

/** The element with its size, rotation and outline `progress01` of the way to the next step. */
export function interpolateLook<T extends BoardElement>(
  element: T,
  next: readonly BoardElement[] | null,
  progress01: number,
): T {
  const target = next?.find((e) => e.id === element.id) as Look | undefined;
  if (progress01 === 0 || !target || target.type !== element.type) return element;
  const defaults = DEFAULT_LOOK[element.type] ?? {};
  const look: Record<string, unknown> = {};
  for (const key of LOOK_KEYS) {
    const a = (element as Look)[key] ?? defaults[key];
    const b = target[key] ?? defaults[key];
    if (typeof a === 'number' && typeof b === 'number') {
      look[key] = key === 'rotation' ? turnTowards(a, b, progress01) : a + (b - a) * progress01;
    } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
      look[key] = a.map((n: number, i) => n + (b[i] - n) * progress01);
    }
  }
  return { ...element, ...look };
}
