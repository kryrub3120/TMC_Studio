/**
 * Which way players face, in degrees: 0 = up the board, clockwise.
 *
 * A direction set by the coach always wins. Without one, an animated player
 * watches the ball (without a ball: the opponents) and turns towards the run
 * while running.
 */

import { isBallElement, isPlayerElement } from './types.js';
import type { BallElement, BoardElement, PlayerElement, Position } from './types.js';

const normalize = (degrees: number): number => ((degrees % 360) + 360) % 360;

/** From `from` to `to` the shorter way round, `t` (0..1) of the turn. */
export function turnTowards(from: number, to: number, t: number): number {
  const difference = normalize(to - from + 180) - 180;
  return normalize(from + difference * t);
}

/** Direction from one place to another; undefined when they are the same place. */
export function directionTo(from: Position, to: Position): number | undefined {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 1) return undefined;
  return normalize((Math.atan2(dy, dx) * 180) / Math.PI + 90);
}

/** The ball a player at `position` watches: the nearest single ball. */
export function watchedBall(elements: readonly BoardElement[], position: Position): BallElement | undefined {
  let best: BallElement | undefined;
  let bestDistance = Infinity;
  for (const element of elements) {
    if (!isBallElement(element) || element.variant === 'cluster') continue;
    const d = Math.hypot(element.position.x - position.x, element.position.y - position.y);
    if (d < bestDistance) {
      best = element;
      bestDistance = d;
    }
  }
  return best;
}

/** The coach turned this player, so nothing else may. */
export function hasSetDirection(player: PlayerElement): boolean {
  return player.directionSet ?? (player.orientation ?? 0) !== 0;
}

/** The middle of the other team; undefined without opponents. */
function opponentsCentre(elements: readonly BoardElement[], player: PlayerElement): Position | undefined {
  const opponents = elements.filter((e): e is PlayerElement => isPlayerElement(e) && e.team !== player.team);
  if (opponents.length === 0) return undefined;
  return {
    x: opponents.reduce((sum, p) => sum + p.position.x, 0) / opponents.length,
    y: opponents.reduce((sum, p) => sum + p.position.y, 0) / opponents.length,
  };
}

/** Direction of a standing player: set by the coach, or towards the ball or the opponents. */
export function standingDirection(player: PlayerElement, elements: readonly BoardElement[]): number {
  if (hasSetDirection(player)) return player.orientation ?? 0;
  const watched = watchedBall(elements, player.position)?.position ?? opponentsCentre(elements, player);
  return (watched ? directionTo(player.position, watched) : undefined) ?? player.orientation ?? 0;
}

/**
 * Every player keeps the direction seen now, when the ball is no longer followed.
 * It does not count as set by the coach, so following can be turned on again.
 */
export function keepDirections(elements: BoardElement[]): BoardElement[] {
  return elements.map((element) =>
    isPlayerElement(element) && !hasSetDirection(element)
      ? { ...element, orientation: Math.round(standingDirection(element, elements)) % 360, directionSet: false }
      : element);
}

/** These players stop following the ball and face `directions`, or follow it again without one. */
export function setFollowing(elements: BoardElement[], directions: ReadonlyMap<string, number | undefined>): BoardElement[] {
  return elements.map((element) => {
    if (!isPlayerElement(element) || !directions.has(element.id)) return element;
    const direction = directions.get(element.id);
    // A direction the coach has chosen for a step stays.
    if (direction !== undefined) return hasSetDirection(element) ? element : { ...element, orientation: direction, directionSet: true };
    const { turnPath: _turn, ...rest } = element;
    return { ...rest, directionSet: false };
  });
}
