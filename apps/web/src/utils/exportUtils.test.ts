import { describe, expect, it, vi } from 'vitest';
import type Konva from 'konva';
import { boardCanvas } from './exportUtils';

/** A stage whose layers show the board zoomed and panned, in a window of another shape. */
function stage(x: number, y: number, scale: number) {
  const toCanvas = vi.fn();
  const layer = { x: () => x, y: () => y, scaleX: () => scale };
  return { toCanvas, node: { findOne: () => ({ getLayer: () => layer }), toCanvas, width: () => 800, height: () => 900 } as unknown as Konva.Stage };
}

describe('boardCanvas', () => {
  it.each([
    ['fitted', 10, 120, 0.7],
    ['zoomed past the window', -640, -300, 1.4],
  ])('takes the whole board whatever the view shows (%s)', (_, x, y, scale) => {
    const { node, toCanvas } = stage(x, y, scale);
    boardCanvas(node, { width: 1130, height: 760 }, 2);
    const crop = toCanvas.mock.calls[0][0];
    expect(crop).toMatchObject({ x, y, width: 1130 * scale, height: 760 * scale });
    // The saved picture always has the same size.
    expect(crop.width * crop.pixelRatio).toBeCloseTo(2260);
    expect(crop.height * crop.pixelRatio).toBeCloseTo(1520);
  });
});
