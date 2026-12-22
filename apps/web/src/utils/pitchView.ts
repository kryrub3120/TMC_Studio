/** Taking a drawing along when the coach changes the part of the pitch on the board. */

import {
  getPitchDimensions,
  isArrowElement,
  isDrawingElement,
  type BoardElement,
  type PitchOrientation,
  type PitchView,
  type Position,
} from '@tmc/core';
import { placesOf } from '../stage/framing';

/** Closer to the edge than this, a player is hardly visible. */
const EDGE = 20;

export function shiftElement(element: BoardElement, { x, y }: Position): BoardElement {
  const move = (p: Position) => ({ x: p.x + x, y: p.y + y });
  if (isArrowElement(element)) {
    return {
      ...element,
      startPoint: move(element.startPoint),
      endPoint: move(element.endPoint),
      ...(element.curveControl ? { curveControl: move(element.curveControl) } : {}),
    };
  }
  if (isDrawingElement(element)) return { ...element, points: element.points.map((n, i) => n + (i % 2 === 0 ? x : y)) };
  return {
    ...element,
    position: move(element.position),
    ...('motionPath' in element && element.motionPath ? { motionPath: element.motionPath.map(move) } : {}),
  } as BoardElement;
}

/**
 * How far the drawing moves on a board with another view: things stay at the
 * same distance from the goal, unless they would leave the board. Undefined
 * when the drawing is too big for the new view.
 */
export function shiftForView(
  steps: readonly { elements: readonly BoardElement[] }[],
  orientation: PitchOrientation,
  from: PitchView,
  to: PitchView,
  flipped = false,
): Position | undefined {
  const old = getPitchDimensions(orientation, from);
  const board = getPitchDimensions(orientation, to);
  // Smaller boards show the end with the goal on the right or at the top; flipped, on the left or at the bottom.
  let x = orientation === 'landscape' && !flipped ? board.width - old.width : 0;
  let y = orientation === 'portrait' && flipped ? board.height - old.height : 0;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const step of steps) {
    for (const element of step.elements) {
      for (const p of placesOf(element)) {
        x0 = Math.min(x0, p.x);
        y0 = Math.min(y0, p.y);
        x1 = Math.max(x1, p.x);
        y1 = Math.max(y1, p.y);
      }
    }
  }
  if (x0 > x1) return { x, y };
  const right = board.width + 2 * board.padding - EDGE;
  const bottom = board.height + 2 * board.padding - EDGE;
  if (x1 - x0 > right - EDGE || y1 - y0 > bottom - EDGE) return undefined;
  x = Math.max(EDGE - x0, Math.min(right - x1, x));
  y = Math.max(EDGE - y0, Math.min(bottom - y1, y));
  return { x, y };
}
