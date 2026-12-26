/** The face of everything written on the board, the numbers included. */
export const BOARD_FONT_STACK = "'Barlow Condensed', 'Arial Narrow', system-ui, sans-serif";
/** The caption alone, always in capitals. */
export const CAPTION_FONT_STACK = 'Anton, Impact, "Arial Narrow", sans-serif';

/**
 * Turns a document font family into a canvas font stack. Texts store "Inter" from
 * before the board had its own face; other names get a fallback, or Safari draws
 * them in its default serif face.
 */
export function textFontStack(family: string | undefined): string {
  const name = family?.trim();
  if (!name || name === 'Inter' || name === 'Inter Variable') return BOARD_FONT_STACK;
  if (name.includes(',')) return name;
  return `${name}, system-ui, sans-serif`;
}
