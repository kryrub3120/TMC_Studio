/**
 * How the texts of the board look. The document keeps what it always kept; a text
 * that still has the colours it was born with gets the look of today, one whose
 * colours the coach changed keeps them.
 */

import type { BubbleKind, TextElement } from './types.js';

export const NAVY = '#0b1425';
/** The marker of the coach's texts and of the caption, until another colour is chosen. */
export const DEFAULT_ACCENT = '#ffd60a';

/** Sizes new texts have carried so far; both are now drawn at BOARD_TEXT_SIZE. */
const OLD_SIZES = [18, 22];
export const BOARD_TEXT_SIZE = 23;

export const boardFontSize = (size: number | undefined): number =>
  size === undefined || OLD_SIZES.includes(size) ? BOARD_TEXT_SIZE : size;

/** One step bigger or smaller than what is seen, past the sizes that stand for the default. */
export function stepFontSize(size: number | undefined, direction: 1 | -1): number {
  let next = boardFontSize(size) + 2 * direction;
  if (OLD_SIZES.includes(next)) next += direction;
  return Math.max(8, Math.min(72, next));
}

/** Background and border that new texts of each kind are born with. */
const BORN: Record<BubbleKind, [string, string | undefined][]> = {
  note: [['#0b1425', '#75efd0'], ['#ef4444', undefined]],
  thought: [['#ffffff', '#cbd5e1']],
  speech: [['#ffffff', '#cbd5e1']],
  detail: [['#0b1425', '#ffe45c']],
};

export interface TextLook {
  /** No background: letters straight on the grass. */
  fill?: string;
  ink: string;
  border?: string;
  borderWidth: number;
  /** The marker on the left of the coach's texts. */
  bar?: string;
  /** Colour of the tail, the dots or the line to the player. */
  pointer: string;
  radius: number;
}

const inkOn = (hex: string): string => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return '#ffffff';
  const value = parseInt(match[1], 16);
  const light = 0.299 * (value >> 16) + 0.587 * ((value >> 8) & 0xff) + 0.114 * (value & 0xff);
  return light > 0.55 * 255 ? NAVY : '#ffffff';
};

export function textLook(
  text: Pick<TextElement, 'bubble' | 'backgroundColor' | 'borderColor' | 'borderWidth' | 'color'>,
  { print = false, accent = DEFAULT_ACCENT }: { print?: boolean; accent?: string } = {},
): TextLook {
  const kind = text.bubble ?? 'note';
  const coach = kind === 'note';
  const radius = kind === 'thought' ? 999 : kind === 'speech' ? 8 : 4;
  const fill = text.backgroundColor;
  if (!fill) {
    const own = text.color && text.color.toLowerCase() !== '#ffffff' ? text.color : '#000000';
    const ink = print ? '#000000' : text.color ? own : '#ffffff';
    return { ink, borderWidth: 0, pointer: ink, radius };
  }
  const born = BORN[kind].some(([bg, border]) => bg === fill.toLowerCase() && border === text.borderColor?.toLowerCase());
  if (print) {
    return { fill: '#ffffff', ink: '#000000', border: '#000000', borderWidth: coach ? 3 : 1.5, pointer: '#000000', radius };
  }
  if (!born) {
    const border = text.borderColor;
    return { fill, ink: inkOn(fill), border, borderWidth: border ? text.borderWidth ?? 2 : 0, pointer: border ?? fill, radius };
  }
  if (kind === 'speech' || kind === 'thought') {
    return { fill: '#ffffff', ink: NAVY, borderWidth: 0, pointer: '#ffffff', radius };
  }
  return { fill: NAVY, ink: '#ffffff', borderWidth: 0, pointer: '#ffffff', radius, ...(coach ? { bar: accent } : {}) };
}
