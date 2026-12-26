/**
 * How the texts of the board look. The document keeps what it always kept; a text
 * that still has the colours it was born with gets the look of today, one whose
 * colours the coach changed keeps them.
 */

import type { BubbleKind, CaptionLookOverride, CaptionStyle, TextElement } from './types.js';
import { getContrastRatio } from './colorUtils.js';

export const NAVY = '#0b1425';
/** The marker of the coach's texts and of the caption, until another colour is chosen. */
export const DEFAULT_ACCENT = '#ffd60a';
/** The ready colours; the team's colour and an own one are offered beside them. */
export const CAPTION_PALETTE = [DEFAULT_ACCENT, '#ffffff', '#75efd0', '#ff7a6b', '#7a3ff2', NAVY] as const;
export const CAPTION_SIZE_FACTOR = { small: 0.88, medium: 1, large: 1.2 } as const;
/** The strip under the pitch has a fixed height, so a caption grows only a little. */
export const MAX_TITLE_FACTOR = 1.08;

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
  /** A thin line beside a marker that would melt into its plate. */
  barLine?: string;
  /** Colour of the tail, the dots or the line to the player. */
  pointer: string;
  radius: number;
  /** Size of the letters on the board. */
  fontSize: number;
}

/** Navy or white letters, whichever is read better on `background`. */
export function inkOn(background: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(background.trim())) return '#ffffff';
  return getContrastRatio(background, '#ffffff') > getContrastRatio(background, NAVY) ? '#ffffff' : NAVY;
}

/** Plate, letters and marker of the coach's own words. */
export interface CoachColors {
  plate: string;
  ink: string;
  /** Strip at the left; a plate in the chosen colour has none. */
  mark?: string;
  markLine?: string;
  /** Size of the letters against the usual one. */
  factor: number;
}

/** What the coach chose for the project, or for one text or caption (`own`). */
export function coachColors(style: CaptionStyle | undefined, own?: CaptionLookOverride): CoachColors {
  const color = own?.color ?? style?.color ?? DEFAULT_ACCENT;
  const background = own?.background ?? style?.background ?? 'dark';
  const factor = CAPTION_SIZE_FACTOR[own?.size ?? style?.size ?? 'medium'] ?? 1;
  const plate = background === 'light' ? '#ffffff' : background === 'color' ? color : NAVY;
  const ink = inkOn(plate);
  const mark = background === 'color' ? undefined : color;
  const markLine = mark && /^#[0-9a-f]{6}$/i.test(mark) && getContrastRatio(mark, plate) < 1.6 ? ink : undefined;
  return { plate, ink, mark, markLine, factor };
}

type Painted = Pick<TextElement, 'bubble' | 'backgroundColor' | 'borderColor'>;

/** Whether the background and border are still those the text was born with. */
const isBorn = (text: Painted): boolean => BORN[text.bubble ?? 'note'].some(([bg, border]) =>
  bg === text.backgroundColor?.toLowerCase() && border === text.borderColor?.toLowerCase());

export function textLook(
  text: Painted & Pick<TextElement, 'borderWidth' | 'color' | 'fontSize' | 'look'>,
  { print = false, style }: { print?: boolean; style?: CaptionStyle } = {},
): TextLook {
  const kind = text.bubble ?? 'note';
  const coach = kind === 'note';
  const radius = kind === 'thought' ? 999 : kind === 'speech' ? 8 : 4;
  const chosen = coachColors(style, text.look);
  const usual = text.fontSize === undefined || OLD_SIZES.includes(text.fontSize);
  const fontSize = usual ? BOARD_TEXT_SIZE * chosen.factor : text.fontSize;
  const fill = text.backgroundColor;
  if (!fill) {
    const own = text.color && text.color.toLowerCase() !== '#ffffff' ? text.color : '#000000';
    const ink = print ? '#000000' : text.color ? own : '#ffffff';
    return { ink, borderWidth: 0, pointer: ink, radius, fontSize };
  }
  if (print) {
    return { fill: '#ffffff', ink: '#000000', border: '#000000', borderWidth: coach ? 3 : 1.5, pointer: '#000000', radius, fontSize };
  }
  if (!isBorn(text)) {
    const border = text.borderColor;
    return { fill, ink: inkOn(fill), border, borderWidth: border ? text.borderWidth ?? 2 : 0, pointer: border ?? fill, radius, fontSize };
  }
  if (kind === 'speech' || kind === 'thought') {
    return { fill: '#ffffff', ink: NAVY, borderWidth: 0, pointer: '#ffffff', radius, fontSize };
  }
  if (!coach) return { fill: NAVY, ink: '#ffffff', borderWidth: 0, pointer: '#ffffff', radius, fontSize };
  return { fill: chosen.plate, ink: chosen.ink, borderWidth: 0, pointer: '#ffffff', radius, fontSize, bar: chosen.mark, barLine: chosen.markLine };
}

/** Whether a colour chosen for this text is that of its marker or plate. */
export function hasCaptionColor(text: TextElement): boolean {
  return !!text.backgroundColor && (!text.bubble || text.bubble === 'note');
}

/** The text without what was changed by hand, so that the project's look applies to it again. */
export function followProject(text: TextElement, parts: { plate?: boolean; size?: boolean }): TextElement {
  const next = { ...text };
  if (parts.plate && next.backgroundColor) {
    // The key T and the button Text are born with different colours.
    const [fill, border] = BORN[next.bubble ?? 'note'][next.bubble ? 0 : 1] ?? BORN[next.bubble ?? 'note'][0];
    next.backgroundColor = fill;
    next.borderColor = border;
    delete next.borderWidth;
  }
  if (parts.size) next.fontSize = next.bubble ? 18 : 22;
  return next;
}

/** The text with a look of its own, changed by `change`. */
export function withOwnLook(text: TextElement, change: CaptionLookOverride): TextElement {
  const plated = change.color !== undefined || change.background !== undefined;
  const next = followProject(text, { plate: plated, size: change.size !== undefined });
  // Asking for a colour or a plate gives one to letters that stood on the grass.
  if (plated && !next.backgroundColor) {
    const [fill, border] = BORN[next.bubble ?? 'note'][0];
    next.backgroundColor = fill;
    next.borderColor = border;
  }
  return { ...next, look: { ...text.look, ...change } };
}
