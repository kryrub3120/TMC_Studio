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
  isTextElement,
  isZoneElement,
  positionAlongPath,
  standingDirection,
  gazeAt,
  turnedDirection,
  turnTowards,
  watchedBall,
} from '@tmc/core';
import type { BoardElement, PlayerElement, PlayerOrientationSettings, TextElement } from '@tmc/core';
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
  if (!from || !to || from.id !== to.id) return null;
  const feet = interpolatePosition(next as unknown[], from.id, from.position, progress01);
  const offset = lerpPoint(
    { x: currentPos.x - from.position.x, y: currentPos.y - from.position.y },
    { x: ball.position.x - to.position.x, y: ball.position.y - to.position.y },
    progress01,
  );
  return { x: feet.x + offset.x, y: feet.y + offset.y };
}

/** Part of the step in which a passed ball is on its way. */
const PASS_START = 0.12;
const PASS_END = 0.88;
/** Shorter moves are the ball changing feet, not a pass. */
const MIN_PASS = 40;

export interface PassMotion {
  /** Ball position at any progress. */
  at: (progress01: number) => Point;
  /** 0 before and after the pass, otherwise how much of it is done. */
  flight: (progress01: number) => number;
  length: number;
}

/**
 * A ball that changes players is passed: it stays at the feet of the passer,
 * leaves quickly and meets the receiver in their run. Null for a ball that is
 * carried, that follows a path drawn by the coach, or that nobody has.
 */
export function passMotion(
  ball: BoardElement,
  current: readonly BoardElement[],
  next: readonly BoardElement[] | null,
): PassMotion | null {
  const target = next?.find((e) => e.id === ball.id);
  if (!next || !target || !isBallElement(ball) || !isBallElement(target) || target.motionPath) return null;
  const from = ballCarrier(current, ball.position);
  const to = ballCarrier(next, target.position);
  if ((!from && !to) || from?.id === to?.id) return null;
  const length = Math.hypot(target.position.x - ball.position.x, target.position.y - ball.position.y);
  if (length < MIN_PASS) return null;

  // At the feet of a player who may be running; without a player, on the spot.
  const atFeet = (carrier: PlayerElement | undefined, carrierAt: Point, spot: Point) => {
    const start = carrier && current.find((e) => e.id === carrier.id);
    const offset = { x: spot.x - carrierAt.x, y: spot.y - carrierAt.y };
    return (t: number): Point => {
      if (!carrier || !start || !hasPosition(start)) return spot;
      const feet = interpolatePosition(next as unknown[], carrier.id, start.position, t);
      return { x: feet.x + offset.x, y: feet.y + offset.y };
    };
  };
  const passer = atFeet(from, from?.position ?? ball.position, ball.position);
  const receiver = atFeet(to, to?.position ?? target.position, target.position);
  const flight = (t: number) => Math.max(0, Math.min(1, (t - PASS_START) / (PASS_END - PASS_START)));
  return {
    length,
    flight: (t) => flight(t) % 1,
    at: (t) => {
      const u = flight(t);
      return lerpPoint(passer(t), receiver(t), 1 - (1 - u) ** 1.7);
    },
  };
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

/** A bubble goes with its player, leaves late and appears just before the next step. */
function bubbleMotion(
  bubble: TextElement,
  stays: boolean,
  continues: boolean,
  current: readonly BoardElement[],
  next: readonly BoardElement[] | null,
): (progress01: number) => { x: number; y: number; opacity: number } {
  const arrival = next?.find((e) => e.id === bubble.id);
  const player = (stays ? current : next ?? []).find((e) => e.id === bubble.anchorId);
  const runner = current.find((e) => e.id === bubble.anchorId);
  const run = runner && isPlayerElement(runner) ? elementMotion(runner, current, next) : undefined;
  return (t) => {
    const opacity = !continues ? 1 - Math.min(1, t / 0.6) : stays ? 1 : Math.max(0, Math.min(1, (t - 0.7) / 0.3));
    if (stays && arrival && isTextElement(arrival)) {
      return {
        x: (arrival.position.x - bubble.position.x) * t,
        y: (arrival.position.y - bubble.position.y) * t,
        opacity,
      };
    }
    if (!run || !runner || !player || !hasPosition(runner) || !hasPosition(player)) return { x: 0, y: 0, opacity };
    const moved = run(t);
    return {
      x: runner.position.x + moved.x - player.position.x,
      y: runner.position.y + moved.y - player.position.y,
      opacity,
    };
  };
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
  if (isTextElement(element) && element.bubble) return bubbleMotion(element, stays, continues, current, next);
  const opacityAt = (t: number) => (!continues ? 1 - t : stays ? 1 : t);
  if (!next || !stays || !continues || !hasPosition(element) || isZoneElement(element)) {
    return (t) => ({ x: 0, y: 0, opacity: opacityAt(t) });
  }
  const from = element.position;
  const pass = passMotion(element, current, next);
  return (t) => {
    if (t === 0) return { x: 0, y: 0, opacity: 1 };
    const at =
      pass?.at(t) ?? interpolateCarriedBall(current, next, id, from, t) ?? interpolatePosition(next as unknown[], id, from, t);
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
    // Turn first, then run: a player who runs has finished turning before the end.
    const share = runLength(player.position, arrival.motionPath, arrival.position) < MIN_TURNING_RUN
      ? 1 : arrival.turnPath && arrival.turnPath.length > 1 ? 0.85 : 0.55;
    return (t) => turnedDirection(from, to, arrival.turnPath, Math.min(1, t / share));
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

/** Where a player looks on the way to the next step, in degrees from the way the body faces. */
export function gazeMotion(
  player: PlayerElement,
  next: readonly BoardElement[] | null,
  settings: PlayerOrientationSettings | undefined,
): (progress01: number) => number {
  const arrival = next?.find((e) => e.id === player.id);
  return (t) => gazeAt(player, arrival && isPlayerElement(arrival) ? arrival : undefined, settings, t);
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
