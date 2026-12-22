import {
  duplicateElement, hasPosition, isBallElement, isPlayerElement,
  type BoardElement, type Position,
} from '@tmc/core';

const SPACING = { player: 60, ball: 40 };
/** Closer than this, two tokens cover each other. */
const TAKEN = 38;
const EDGE = 20;

/** Below first, where the thumb that taps the copy is not in the way. */
const DIRECTIONS = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/** The nearest free place next to an element, inside the board. */
export function freeSpotBeside(
  from: Position, spacing: number, taken: readonly Position[], board: { width: number; height: number },
): Position {
  const inside = (p: Position) => p.x >= EDGE && p.y >= EDGE && p.x <= board.width - EDGE && p.y <= board.height - EDGE;
  for (const ring of [1, 2]) {
    for (const [dx, dy] of DIRECTIONS) {
      const spot = { x: from.x + dx * spacing * ring, y: from.y + dy * spacing * ring };
      if (inside(spot) && taken.every((p) => Math.hypot(p.x - spot.x, p.y - spot.y) >= TAKEN)) return spot;
    }
  }
  return { x: from.x + 12, y: from.y + 12 };
}

/** Copy of one player or ball beside the original: same look and direction, but it has not moved yet. */
export function copyBeside(
  element: BoardElement, elements: readonly BoardElement[], board: { width: number; height: number },
): BoardElement | undefined {
  if (!isPlayerElement(element) && !isBallElement(element)) return undefined;
  const taken = elements.flatMap((e) => ((isPlayerElement(e) || isBallElement(e)) && hasPosition(e) ? [e.position] : []));
  const spot = freeSpotBeside(element.position, SPACING[element.type], taken, board);
  const copy = duplicateElement(structuredClone(element), { x: spot.x - element.position.x, y: spot.y - element.position.y });
  for (const key of ['motionPath', 'turnPath', 'gazePath']) delete (copy as unknown as Record<string, unknown>)[key];
  return copy;
}
