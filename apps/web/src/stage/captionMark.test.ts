import { describe, expect, it, vi } from 'vitest';
import { markSize } from './drawMark';
import { ShowRenderer } from './ShowRenderer';

// Only the renderer's own drawing is looked at, not the Konva nodes of the board package.
vi.mock('@tmc/board', () => ({}));

describe('the caption and the mark on a shared link', () => {
  /** Where the plate of a caption lands, and the letter size it was drawn with. */
  const plate = (width: number, height: number, title: string, align?: 'left' | 'center' | 'right') => {
    const points: { x: number; y: number }[] = [];
    let size = 0;
    const ctx = new Proxy({}, {
      get: (_, key) => {
        // Letters about half as wide as they are high; the address of the mark is shorter.
        if (key === 'measureText') return (text: string) => ({ width: text.length * size * 0.5 });
        if (key === 'moveTo' || key === 'lineTo') return (x: number, y: number) => points.push({ x, y });
        return () => undefined;
      },
      // A browser ignores a font with a size that is not a positive number.
      set: (_, key, value) => {
        const px = key === 'font' && /(?:^| )(\d[\d.]*)px/.exec(value as string);
        if (px) size = Number(px[1]);
        return true;
      },
    });
    const renderer = Object.assign(Object.create(ShowRenderer.prototype), {
      width, height, captionStyle: align && { align },
      show: { mark: true, steps: [], pitchConfig: { width: 1050, height: 680 }, pitchSettings: { primaryColor: '#2d8a3e' } },
    });
    renderer.drawTitle(ctx, title, 1);
    return {
      left: Math.min(...points.map((p) => p.x)),
      right: Math.max(...points.map((p) => p.x)),
      bottom: Math.max(...points.map((p) => p.y)),
    };
  };

  const long = 'Pressing po stracie i szybkie przejście do ataku w bocznym sektorze';
  // The drawing of a session link at phone, tablet and computer widths, and a phone held sideways.
  const screens = [[254, 165], [324, 210], [606, 393], [844, 290], [1280, 720]];

  it.each(screens)('do not touch on a %i × %i picture', (width, height) => {
    const size = markSize(width, height);
    // The mark: from the lower left corner, about twelve mark sizes long (drawMark).
    const mark = { right: size * 0.95 + size * 12, top: height - size * 2.01 };
    for (const title of ['Rondo 4v2', long]) {
      for (const align of [undefined, 'left', 'center', 'right'] as const) {
        const at = plate(width, height, title, align);
        expect(at.bottom < mark.top || at.left > mark.right, `${title} ${align}`).toBe(true);
        expect(at.left).toBeGreaterThanOrEqual(0);
        expect(at.right).toBeLessThanOrEqual(width);
      }
    }
  });
});
