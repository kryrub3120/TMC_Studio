/**
 * What one finished drag does to the elements of a step.
 *
 * From the second step on, a drag is also a movement in the animation: the
 * trail of the finger becomes the run, and a player takes the ball along.
 */

import {
  isBallElement,
  isPlayerElement,
  moveElement,
  motionPathFromTrail,
  type BoardElement,
  type Position,
} from '@tmc/core';

/** The ball this close to a player's centre is at the player's feet. */
export const BALL_CARRY_DISTANCE = 40;

/** Dragging this little after a run only corrects where the run ends. */
const CORRECTION_DISTANCE = 40;

export interface ElementDragOptions {
  gridSize: number;
  snap: boolean;
  isLocked: (id: string) => boolean;
}

const distance = (a: Position, b: Position): number => Math.hypot(a.x - b.x, a.y - b.y);

type Movable = BoardElement & { position: Position; motionPath?: Position[] };

const canRun = (element: BoardElement): element is Movable =>
  isPlayerElement(element) || isBallElement(element);

/** Nearest player who has the ball at their feet. */
export function ballCarrier(elements: readonly BoardElement[], ball: Position): BoardElement | undefined {
  let best: BoardElement | undefined;
  let bestDistance = BALL_CARRY_DISTANCE;
  for (const element of elements) {
    if (!isPlayerElement(element)) continue;
    const d = distance(element.position, ball);
    if (d <= bestDistance) {
      best = element;
      bestDistance = d;
    }
  }
  return best;
}

function withPath(element: Movable, path: Position[] | undefined): BoardElement {
  const { motionPath: _old, ...rest } = element;
  return (path ? { ...rest, motionPath: path } : rest) as BoardElement;
}

export function applyElementDrag(
  elements: BoardElement[],
  previousStep: readonly BoardElement[] | undefined,
  id: string,
  position: Position,
  trail: readonly Position[],
  { gridSize, snap, isLocked }: ElementDragOptions,
): BoardElement[] {
  const dragged = elements.find((element) => element.id === id);
  if (!dragged) return elements;
  const moved = moveElement(dragged, position, gridSize, snap);
  const replace = (next: Map<string, BoardElement>) => elements.map((element) => next.get(element.id) ?? element);

  const before = previousStep?.find((element) => element.id === id);
  if (!canRun(dragged) || !canRun(moved)) return replace(new Map([[id, moved]]));
  // First step, or an element that only appears here: a drag just sets the place.
  if (!before || !canRun(before)) return replace(new Map([[id, withPath(moved, undefined)]]));

  const alreadyMoved = distance(before.position, dragged.position) > 1 || dragged.motionPath !== undefined;
  const correction = alreadyMoved && distance(dragged.position, moved.position) <= CORRECTION_DISTANCE;
  const path = correction
    ? dragged.motionPath
    : alreadyMoved
      ? undefined // A new destination: run straight there.
      : motionPathFromTrail(before.position, trail, moved.position);
  const result = new Map([[id, withPath(moved, path)]]);

  if (isPlayerElement(dragged)) {
    const dx = moved.position.x - dragged.position.x;
    const dy = moved.position.y - dragged.position.y;
    for (const ball of elements) {
      if (!isBallElement(ball) || ball.variant === 'cluster' || isLocked(ball.id)) continue;
      if (ballCarrier(elements, ball.position)?.id !== id) continue;
      result.set(ball.id, withPath({ ...ball, position: { x: ball.position.x + dx, y: ball.position.y + dy } }, undefined));
    }
  }
  return replace(result);
}
