/** Where bubbles stand and how they point at their player. Shared by the board and the 2.5D show. */

import type { BoardElement, BubbleKind, Position, TextElement } from './types.js';
import { generateId } from './board.js';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type BubblePointer =
  | { shape: 'dots'; dots: { x: number; y: number; r: number }[] }
  | { shape: 'tail'; points: [Position, Position, Position] }
  | { shape: 'line'; from: Position; to: Position };

/** Texts longer than this break into lines. */
const LINE_LENGTH = 20;
const BUBBLE_WIDTH = 190;
const FONT_SIZE = 18;
/** Room around the text of a bubble, as drawn on the board. */
const PADDING = 8;

const LOOK: Record<BubbleKind, Pick<TextElement, 'backgroundColor' | 'borderColor'>> = {
  note: { backgroundColor: '#0b1425', borderColor: '#75efd0' },
  thought: { backgroundColor: '#ffffff', borderColor: '#cbd5e1' },
  speech: { backgroundColor: '#ffffff', borderColor: '#cbd5e1' },
  detail: { backgroundColor: '#0b1425', borderColor: '#ffe45c' },
};

/** Close enough without measuring: used to find a place, not to draw. */
function sizeOf(content: string, fontSize = FONT_SIZE): { width: number; height: number } {
  const lines = content.length > LINE_LENGTH ? Math.ceil(content.length / LINE_LENGTH) : 1;
  return {
    width: lines > 1 ? BUBBLE_WIDTH : content.length * fontSize * 0.62,
    height: lines * fontSize * 1.2,
  };
}

/** Space left between two texts that were placed by themselves. */
const APART = 8;

/** The room a text takes on the board, its background included. */
function textBox(text: TextElement, at: Position = text.position): Box {
  const size = sizeOf(text.content, text.fontSize);
  return {
    x: at.x - PADDING,
    y: at.y - PADDING,
    width: (text.boxWidth ?? size.width) + 2 * PADDING,
    height: size.height + 2 * PADDING,
  };
}

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width + APART && b.x < a.x + a.width + APART &&
  a.y < b.y + b.height + APART && b.y < a.y + a.height + APART;

/**
 * Where a new text stands: at its own place, or at the nearest one on the board
 * that no other text takes. Where there is none, it stays where it was.
 */
export function freeTextPlace(
  text: TextElement,
  elements: readonly BoardElement[],
  board: { width: number; height: number },
): Position {
  const taken = elements.flatMap((e) => (e.type === 'text' ? [textBox(e)] : []));
  const free = (at: Position) => !taken.some((box) => overlap(textBox(text, at), box));
  if (free(text.position)) return text.position;
  const { width, height } = textBox(text);
  const step = { x: width + APART + 1, y: height + APART + 1 };
  const places: { at: Position; far: number }[] = [];
  for (let row = -6; row <= 6; row += 1) {
    for (let column = -3; column <= 3; column += 1) {
      const at = { x: Math.round(text.position.x + column * step.x), y: Math.round(text.position.y + row * step.y) };
      if (at.x < PADDING || at.y < PADDING || at.x + width - PADDING > board.width || at.y + height - PADDING > board.height) continue;
      // Above or below first: that keeps a bubble beside its player.
      places.push({ at, far: Math.hypot(column * step.x * 1.5, row * step.y) + (row > 0 ? 1 : 0) });
    }
  }
  places.sort((a, b) => a.far - b.far);
  return places.find(({ at }) => free(at))?.at ?? text.position;
}

/** A new bubble beside its player, or a note at `place`, that does not leave the board. */
export function createBubble(
  kind: BubbleKind,
  content: string,
  place: Position,
  board: { width: number; height: number },
  anchorId?: string,
  others: readonly BoardElement[] = [],
): TextElement {
  const { width, height } = sizeOf(content);
  const margin = PADDING * 2;
  let { x, y } = place;
  if (kind === 'note') {
    x -= width / 2;
    y -= height / 2;
  } else {
    const side = kind === 'detail' ? 58 : 22;
    x = place.x + side + width + margin <= board.width ? place.x + side : place.x - side - width;
    const above = place.y - (kind === 'detail' ? 34 : 62) - height;
    y = above >= margin ? above : place.y + 48;
  }
  const bubble: TextElement = {
    id: generateId(),
    type: 'text',
    position: {
      x: Math.round(Math.max(margin, Math.min(board.width - width - margin, x))),
      y: Math.round(Math.max(margin, Math.min(board.height - height - margin, y))),
    },
    ...bubbleText(content),
    fontSize: FONT_SIZE,
    fontFamily: 'Inter',
    color: '#ffffff',
    ...LOOK[kind],
    bold: true,
    italic: false,
    textAlign: 'center',
    bubble: kind,
    ...(anchorId ? { anchorId } : {}),
  };
  return { ...bubble, position: freeTextPlace(bubble, others, board) };
}

/** The text of a bubble together with the width that fits it. */
export function bubbleText(content: string): Pick<TextElement, 'content' | 'boxWidth'> {
  return { content, boxWidth: content.length > LINE_LENGTH ? BUBBLE_WIDTH : undefined };
}

/** The part of a bubble between its box and the player, `gap` away from the player's centre. */
export function bubblePointer(kind: BubbleKind, box: Box, player: Position, gap: number, unit = 1): BubblePointer | null {
  if (kind === 'note') return null;
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const dx = player.x - middle.x;
  const dy = player.y - middle.y;
  // Where the line from the middle of the box to the player crosses its edge.
  const share = Math.min(box.width / 2 / Math.max(1e-6, Math.abs(dx)), box.height / 2 / Math.max(1e-6, Math.abs(dy)));
  const length = Math.hypot(dx, dy);
  // The player is under the box, so there is nothing to point with.
  if (share >= 1 || length * (1 - share) <= gap) return null;
  const from = { x: middle.x + dx * share, y: middle.y + dy * share };
  const to = { x: player.x - (dx / length) * gap, y: player.y - (dy / length) * gap };
  if (kind === 'detail') return { shape: 'line', from, to };
  if (kind === 'thought') {
    return {
      shape: 'dots',
      dots: [0.18, 0.55, 0.92].map((t, i) => ({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
        r: (7 - i * 1.9) * unit,
      })),
    };
  }
  // The tail grows out of the longer sides, away from the round corners.
  const half = 9 * unit;
  const flat = Math.abs(dx) * box.height < Math.abs(dy) * box.width;
  const inside = (value: number, start: number, size: number) =>
    Math.max(start + Math.min(size / 2, half * 1.9), Math.min(start + size - Math.min(size / 2, half * 1.9), value));
  const root = flat
    ? { x: inside(from.x, box.x, box.width), y: from.y }
    : { x: from.x, y: inside(from.y, box.y, box.height) };
  return {
    shape: 'tail',
    points: flat
      ? [{ x: root.x - half, y: root.y }, to, { x: root.x + half, y: root.y }]
      : [{ x: root.x, y: root.y - half }, to, { x: root.x, y: root.y + half }],
  };
}

const placeOf = (elements: readonly BoardElement[], id: string): Position | undefined => {
  const element = elements.find((e) => e.id === id);
  return element && 'position' in element ? element.position : undefined;
};

/** Bubbles whose player was moved go along, unless they were moved, too. */
export function carryBubbles(before: readonly BoardElement[], after: BoardElement[]): BoardElement[] {
  return after.map((element) => {
    if (element.type !== 'text' || !element.anchorId || element.locked) return element;
    const old = before.find((e) => e.id === element.id);
    const from = placeOf(before, element.anchorId);
    const to = placeOf(after, element.anchorId);
    if (!old || old.type !== 'text' || !from || !to || (from.x === to.x && from.y === to.y)) return element;
    if (old.position.x !== element.position.x || old.position.y !== element.position.y) return element;
    return { ...element, position: { x: element.position.x + to.x - from.x, y: element.position.y + to.y - from.y } };
  });
}

/** Bright areas and bubbles are about one moment, so the next step starts without them. */
export const belongsToOneStep = (element: BoardElement): boolean =>
  (element.type === 'zone' && element.spotlight === true) || (element.type === 'text' && element.bubble !== undefined);
