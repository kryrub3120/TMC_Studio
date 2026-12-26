import { describe, expect, it } from 'vitest';
import { createBubble } from './bubble.js';
import { CAPTION_PALETTE, inkOn, textLook, withOwnLook, coachColors } from './textLook.js';
import { createText } from './board.js';
import { getContrastRatio } from './colorUtils.js';

const note = () => createBubble('note', 'Źdźbło, żółć', { x: 100, y: 100 }, { width: 1050, height: 680 });

describe('caption look', () => {
  it('picks letters that are read on every plate', () => {
    for (const plate of [...CAPTION_PALETTE, '#ef4444', '#3b82f6', '#808080', '#22c55e']) {
      expect(getContrastRatio(plate, inkOn(plate))).toBeGreaterThanOrEqual(4.2);
    }
  });

  it('gives a note of old default values the project style and the new size', () => {
    const look = textLook(note(), { style: { color: '#75efd0', background: 'light', size: 'large' } });
    expect(look).toMatchObject({ fill: '#ffffff', bar: '#75efd0', fontSize: 23 * 1.2 });
  });

  it('keeps a plate and a size changed by hand', () => {
    const own = { ...note(), backgroundColor: '#22c55e', fontSize: 30 };
    const look = textLook(own, { style: { color: '#ff7a6b', size: 'large' } });
    expect(look).toMatchObject({ fill: '#22c55e', fontSize: 30 });
    expect(look.bar).toBeUndefined();
  });

  it('treats the red text of the T key as a default', () => {
    expect(textLook(createText({ x: 0, y: 0 }, 'A'))).toMatchObject({ fill: '#0b1425', bar: '#ffd60a', fontSize: 23 });
  });

  it('keeps players white and details navy whatever the coach chose', () => {
    const style = { color: '#7a3ff2', background: 'color' as const };
    const speech = createBubble('speech', 'Plecy', { x: 0, y: 0 }, { width: 1050, height: 680 });
    const detail = createBubble('detail', 'Krycie', { x: 0, y: 0 }, { width: 1050, height: 680 });
    expect(textLook(speech, { style }).fill).toBe('#ffffff');
    expect(textLook(detail, { style }).fill).toBe('#0b1425');
  });

  it('is black on white in print, with a heavier frame for the coach', () => {
    const coach = textLook(note(), { style: { color: '#ffd60a' }, print: true });
    const player = textLook(createBubble('speech', 'A', { x: 0, y: 0 }, { width: 1050, height: 680 }), { print: true });
    expect(coach).toMatchObject({ ink: '#000000', fill: '#ffffff', border: '#000000' });
    expect(coach.bar).toBeUndefined();
    expect(coach.borderWidth).toBeGreaterThan(player.borderWidth);
  });

  it('draws a line beside a marker that would melt into its plate', () => {
    expect(coachColors({ color: '#0b1425' }).markLine).toBeDefined();
    expect(coachColors({ color: '#ffd60a' }).markLine).toBeUndefined();
  });

  it('gives one text a look of its own and takes back what was set by hand', () => {
    const own = withOwnLook({ ...note(), backgroundColor: '#22c55e' }, { color: '#ff7a6b' });
    expect(textLook(own, { style: { color: '#75efd0' } }).bar).toBe('#ff7a6b');
  });
});
