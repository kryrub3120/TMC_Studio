import { describe, expect, it } from 'vitest';
import type { BoardElement } from './types.js';
import { keepInWorkZone, WORK_MARGIN } from './workZone.js';

const pitch = { width: 1050, height: 680, padding: 40, gridSize: 10 };
const far = { x: -500, y: 2000 };
const edge = { x: pitch.padding - WORK_MARGIN, y: pitch.padding + pitch.height + WORK_MARGIN };
const inside = { x: 300, y: 300 };

describe('the work zone around the pitch', () => {
  it('stops players, gear and both ends of an arrow 2.5 m beyond the lines', () => {
    for (const type of ['player', 'ball', 'equipment'] as const) {
      expect(keepInWorkZone({ id: 'a', type, position: far } as unknown as BoardElement, pitch))
        .toMatchObject({ position: edge });
    }
    expect(keepInWorkZone({ id: 'r', type: 'arrow', startPoint: far, endPoint: inside } as unknown as BoardElement, pitch))
      .toMatchObject({ startPoint: edge, endPoint: inside });
  });

  it('leaves what stands inside as it is', () => {
    const player = { id: 'a', type: 'player', position: inside } as unknown as BoardElement;
    expect(keepInWorkZone(player, pitch)).toBe(player);
  });
});
