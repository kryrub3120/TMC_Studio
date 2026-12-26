/** Which part of the board the camera shows, and the shape of a team. */

import {
  isArrowElement,
  isDrawingElement,
  isTextElement,
  isZoneElement,
  type BoardElement,
  type PitchConfig,
  type Position,
} from '@tmc/core';
import type { Frame } from './camera';

/** Room around the exercise for arms, labels and the ball in the air. */
const ROOM = 48;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 240;
/** An exercise that uses most of the board is shown with the whole board. */
const WHOLE_BOARD = 0.68;
/** Of the empty edge around the pitch, this much stays outside the picture. */
const EDGE = 0.45;

export function* placesOf(element: BoardElement): Generator<Position> {
  if (isArrowElement(element)) {
    yield element.startPoint;
    yield element.endPoint;
  } else if (isDrawingElement(element)) {
    for (let i = 0; i + 1 < element.points.length; i += 2) yield { x: element.points[i], y: element.points[i + 1] };
  } else {
    yield element.position;
    if (isZoneElement(element)) yield { x: element.position.x + element.width, y: element.position.y + element.height };
    else if (isTextElement(element)) {
      // Close enough without measuring: texts are short labels.
      const width = element.boxWidth ?? element.content.length * element.fontSize * 0.62;
      yield { x: element.position.x + width, y: element.position.y + element.fontSize };
    } else if (element.motionPath) yield* element.motionPath;
  }
}

/** Grow to at least `size` around the middle, without leaving `min`..`max`. */
function widen(from: number, to: number, size: number, min: number, max: number): [number, number] {
  const missing = Math.max(0, size - (to - from)) / 2;
  let a = from - missing;
  let b = to + missing;
  if (a < min) { b += min - a; a = min; }
  if (b > max) { a -= b - max; b = max; }
  return [Math.max(min, a), Math.min(max, b)];
}

/** A body reaches about this far from its place. */
const BODY = 20;

/**
 * The whole chosen pitch, both goals included. Someone standing off a line makes
 * room on both sides at once, so the pitch never moves from the middle.
 */
export function wholeFrame(steps: readonly { elements: readonly BoardElement[] }[], pitch: PitchConfig): Frame {
  const edge = pitch.padding * EDGE;
  const width = pitch.width + 2 * pitch.padding;
  const height = pitch.height + 2 * pitch.padding;
  let across = 0;
  let down = 0;
  for (const step of steps) {
    for (const element of step.elements) {
      for (const { x, y } of placesOf(element)) {
        across = Math.max(across, edge - (x - BODY), x + BODY - (width - edge));
        down = Math.max(down, edge - (y - BODY), y + BODY - (height - edge));
      }
    }
  }
  return { x0: edge - across, y0: edge - down, x1: width - edge + across, y1: height - edge + down };
}

/** The close-up: the part of the board used in any step, so the camera never has to move. */
export function frameOf(steps: readonly { elements: readonly BoardElement[] }[], pitch: PitchConfig): Frame {
  const width = pitch.width + 2 * pitch.padding;
  const height = pitch.height + 2 * pitch.padding;
  const edge = pitch.padding * EDGE;
  const board = { x0: edge, y0: edge, x1: width - edge, y1: height - edge };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const step of steps) {
    for (const element of step.elements) {
      for (const { x, y } of placesOf(element)) {
        x0 = Math.min(x0, x - ROOM);
        y0 = Math.min(y0, y - ROOM);
        x1 = Math.max(x1, x + ROOM);
        y1 = Math.max(y1, y + ROOM);
      }
    }
  }
  if (!Number.isFinite(x0) || !Number.isFinite(y0)) return board;
  const across = (x1 - x0) / width;
  const down = (y1 - y0) / height;
  // A compact formation can still span both goals. Include the touchlines in
  // either orientation, but keep the close-up for a narrow passing drill.
  if ((across > WHOLE_BOARD && down > WHOLE_BOARD) ||
      (Math.max(across, down) > 0.85 && Math.min(across, down) > 0.5)) {
    return { x0: Math.min(board.x0, x0), y0: Math.min(board.y0, y0),
      x1: Math.max(board.x1, x1), y1: Math.max(board.y1, y1) };
  }
  // The exercise may stand on the edge of the board, e.g. a player at a throw-in.
  const [left, right] = widen(x0, x1, MIN_WIDTH, Math.min(0, x0), Math.max(width, x1));
  const [top, bottom] = widen(y0, y1, MIN_HEIGHT, Math.min(0, y0), Math.max(height, y1));
  return { x0: left, y0: top, x1: right, y1: bottom };
}

/** On a tall screen a wide exercise leaves room above and below: show more of the pitch there. */
export function fillTall(frame: Frame, pitch: PitchConfig, width: number, height: number): Frame {
  if (height <= width * 1.1) return frame;
  const edge = pitch.padding * EDGE;
  const [y0, y1] = widen(frame.y0, frame.y1, ((frame.x1 - frame.x0) * height * 0.9) / width,
    Math.min(edge, frame.y0), Math.max(pitch.height + 2 * pitch.padding - edge, frame.y1));
  return { ...frame, y0, y1 };
}

/** Convex outline around the given places. */
export function hullOf(places: readonly Position[]): Position[] {
  const points = [...places].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Position, a: Position, b: Position) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: Position[]) => {
    const side: Position[] = [];
    for (const p of list) {
      while (side.length > 1 && cross(side[side.length - 2], side[side.length - 1], p) <= 0) side.pop();
      side.push(p);
    }
    side.pop();
    return side;
  };
  return [...half(points), ...half([...points].reverse())];
}
