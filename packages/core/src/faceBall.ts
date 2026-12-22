import { directionTo } from './facing.js';
import { isBallElement, isPlayerElement } from './types.js';
import type { BoardElement, PlayerElement } from './types.js';

/**
 * The player without the recorded turn and the separate gaze, so the eyes
 * look where the body does and an old turn cannot come back.
 */
function facingPlayer(player: PlayerElement, orientation: number): PlayerElement {
  const rest = { ...player };
  delete rest.gaze;
  delete rest.turnPath;
  delete rest.gazePath;
  return { ...rest, orientation, directionSet: true };
}

/** Turns the body and the eyes of every player towards one ball. */
export function faceBall(
  elements: readonly BoardElement[],
  ballId: string,
  isLocked: (id: string) => boolean,
): BoardElement[] {
  const ball = elements.find((element) => element.id === ballId);
  if (!ball || !isBallElement(ball)) return elements as BoardElement[];

  return elements.map((element) => {
    if (!isPlayerElement(element) || isLocked(element.id)) return element;
    const direction = directionTo(element.position, ball.position);
    if (direction === undefined) return element;
    return facingPlayer(element, Math.round(direction) % 360);
  });
}
