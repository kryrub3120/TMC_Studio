import { describe, expect, it } from 'vitest';
import { createText } from './board.js';
import { createBubble } from './bubble.js';
import { BOARD_TEXT_SIZE, boardFontSize, DEFAULT_ACCENT, NAVY, stepFontSize, textLook } from './textLook.js';
import { DEFAULT_TEXT_DEFAULTS, type BubbleKind, type TextElement } from './types.js';

const BOARD = { width: 1050, height: 680 };
const bubble = (kind: BubbleKind): TextElement => createBubble(kind, 'Graj', { x: 300, y: 300 }, BOARD);
const key = createText({ x: 0, y: 0 }, 'Text', DEFAULT_TEXT_DEFAULTS);

describe('textLook', () => {
  it('gives the key T and the button Text the same look, a navy plate with the marker', () => {
    for (const text of [key, bubble('note')]) {
      expect(textLook(text)).toMatchObject({ fill: NAVY, ink: '#ffffff', bar: DEFAULT_ACCENT, borderWidth: 0 });
    }
    expect(textLook(key, { style: { color: '#75efd0' } }).bar).toBe('#75efd0');
  });

  it('shows who speaks by the background', () => {
    expect(textLook(bubble('speech'))).toMatchObject({ fill: '#ffffff', ink: NAVY });
    expect(textLook(bubble('thought'))).toMatchObject({ fill: '#ffffff', ink: NAVY, radius: 999 });
    expect(textLook(bubble('detail'))).toMatchObject({ fill: NAVY, ink: '#ffffff', pointer: '#ffffff' });
    expect(textLook(bubble('detail')).bar).toBeUndefined();
  });

  it('keeps the colours the coach changed, with letters that can be read', () => {
    expect(textLook({ ...key, backgroundColor: '#ffffff' })).toMatchObject({ fill: '#ffffff', ink: NAVY });
    expect(textLook({ ...key, backgroundColor: '#3b82f6' })).toMatchObject({ fill: '#3b82f6', ink: NAVY });
    expect(textLook({ ...key, backgroundColor: '#3b82f6' }).bar).toBeUndefined();
    expect(textLook({ ...key, backgroundColor: undefined, color: '#ffd60a' })).toMatchObject({ ink: '#ffd60a' });
  });

  it('prints black on white, the text of the coach with a thicker frame', () => {
    expect(textLook(key, { print: true })).toMatchObject({ fill: '#ffffff', ink: '#000000', border: '#000000', borderWidth: 3 });
    expect(textLook(bubble('speech'), { print: true }).borderWidth).toBe(1.5);
    expect(textLook(key, { print: true }).bar).toBeUndefined();
  });

  it('draws the old default sizes bigger and steps past them', () => {
    expect([18, 22, 30].map(boardFontSize)).toEqual([BOARD_TEXT_SIZE, BOARD_TEXT_SIZE, 30]);
    expect(stepFontSize(18, 1)).toBe(25);
    expect(stepFontSize(23, -1)).toBe(21);
    expect(stepFontSize(20, -1)).toBe(17);
    expect(stepFontSize(20, 1)).toBe(23);
  });
});
