import { describe, expect, it } from 'vitest';
import { layerPlace, seenSize, toBoard, toScreen, viewTurnFor, type Turn } from '../boardView';

const board = { width: 1130, height: 760 };
const pan = { x: 12, y: -30 };

describe('turned view of the board', () => {
  it('turns only when the screen and the project lie differently', () => {
    expect(viewTurnFor({ orientation: 'landscape', view: 'full' }, null)).toBe(0);
    expect(viewTurnFor({ orientation: 'landscape', view: 'full' }, false)).toBe(0);
    expect(viewTurnFor({ orientation: 'portrait', view: 'full' }, true)).toBe(0);
    expect(viewTurnFor({ orientation: 'landscape', view: 'full' }, true)).toBe(90);
    expect(viewTurnFor({ orientation: 'portrait', view: 'full' }, false)).toBe(-90);
    // Half boards turn the other way, so their goal ends on top.
    expect(viewTurnFor({ orientation: 'landscape', view: 'half' }, true)).toBe(-90);
  });

  it.each<Turn>([0, 90, -90])('a finger hits the same place of the board when it is turned by %s', (turn) => {
    for (const point of [{ x: 0, y: 0 }, { x: 140, y: 700 }, { x: 1130, y: 760 }]) {
      const at = toScreen(point, pan, 0.4, turn, board);
      expect(toBoard(at, pan, 0.4, turn, board).x).toBeCloseTo(point.x);
      expect(toBoard(at, pan, 0.4, turn, board).y).toBeCloseTo(point.y);
      // The whole board stays inside its place on screen.
      const seen = seenSize(board, turn);
      expect(at.x).toBeGreaterThanOrEqual(pan.x);
      expect(at.x).toBeLessThanOrEqual(pan.x + seen.width * 0.4 + 0.001);
      expect(at.y).toBeLessThanOrEqual(pan.y + seen.height * 0.4 + 0.001);
    }
  });

  it('places a Konva layer where its own transform gives the same points', () => {
    for (const turn of [90, -90] as const) {
      const layer = layerPlace(pan, 2, turn, board);
      const rad = (layer.rotation * Math.PI) / 180;
      const point = { x: 100, y: 40 };
      const konva = {
        x: layer.x + 2 * (point.x * Math.cos(rad) - point.y * Math.sin(rad)),
        y: layer.y + 2 * (point.x * Math.sin(rad) + point.y * Math.cos(rad)),
      };
      expect(konva.x).toBeCloseTo(toScreen(point, pan, 2, turn, board).x);
      expect(konva.y).toBeCloseTo(toScreen(point, pan, 2, turn, board).y);
    }
  });
});
