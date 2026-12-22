/**
 * What one finished drag does to the elements of a step.
 *
 * From the second step on, a drag is also a movement in the animation: the
 * trail of the finger becomes the run, and a player takes the ball along.
 */

import {
  assignToTargets,
  isBallElement,
  isPlayerElement,
  moveElement,
  motionPathFromTrail,
  moveTrail,
  type BoardElement,
  type PlayerElement,
  type Position,
  type Team,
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
export function ballCarrier(elements: readonly BoardElement[], ball: Position): PlayerElement | undefined {
  let best: PlayerElement | undefined;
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
      // A new destination: the shape drawn now, from where the player was before.
      ? motionPathFromTrail(before.position, moveTrail(trail, dragged.position, before.position, moved.position), moved.position)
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

/**
 * A standard numbered XI keeps its tactical roles across steps. Custom squads
 * take the nearest places, keeping the goalkeeper and the ball with their player.
 * Places without a player get a new one; players without a place stay put.
 */
export function runToFormation(
  elements: BoardElement[],
  previousStep: readonly BoardElement[],
  team: Team,
  formation: readonly PlayerElement[],
  isLocked: (id: string) => boolean,
): BoardElement[] {
  const players = elements.filter((e): e is PlayerElement => isPlayerElement(e) && e.team === team && !isLocked(e.id));
  // Runs start where the player stood in the previous step.
  const start = (player: PlayerElement): Position => {
    const before = previousStep.find((e) => e.id === player.id);
    return before && isPlayerElement(before) ? before.position : player.position;
  };
  const isKeeper = (player: PlayerElement) => player.isGoalkeeper !== undefined ? player.isGoalkeeper : player.number === 1;
  const places = new Map<string, Position>();
  const missing: PlayerElement[] = [];
  // Older starting XIs did not flag the keeper. Accept a unique #1 in that case,
  // but never move an explicitly marked keeper into the field by shirt number.
  const byNumber = new Map(formation.map(target => [target.number, target]));
  const standardXI = players.length === 11 && formation.length === 11 &&
    new Set(players.map(player => player.number)).size === 11 &&
    players.every(p => p.number != null && byNumber.has(p.number) &&
      (!isKeeper(p) || byNumber.get(p.number)?.isGoalkeeper));
  if (standardXI) {
    for (const player of players) places.set(player.id, byNumber.get(player.number)!.position);
  } else {
    for (const keeper of [true, false]) {
      const group = players.filter((p) => isKeeper(p) === keeper);
      const targets = formation.filter((p) => isKeeper(p) === keeper);
      const assigned = assignToTargets(group.map((p) => ({ id: p.id, position: start(p) })), targets.map((p) => p.position));
      assigned.forEach((place, id) => places.set(id, place));
      const taken = [...assigned.values()];
      missing.push(...targets.filter(({ position }) => !taken.some((p) => p.x === position.x && p.y === position.y)));
    }
  }

  const moved = elements.map((element) => {
    const place = places.get(element.id);
    if (place && isPlayerElement(element)) return withPath({ ...element, position: place }, undefined);
    if (!isBallElement(element) || element.variant === 'cluster' || isLocked(element.id)) return element;
    const carrier = ballCarrier(elements, element.position);
    const target = carrier && places.get(carrier.id);
    if (!carrier || !target) return element;
    const { x, y } = element.position;
    return withPath({ ...element, position: { x: x + target.x - carrier.position.x, y: y + target.y - carrier.position.y } }, undefined);
  });
  return [...moved, ...missing];
}
