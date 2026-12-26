import { describe, expect, it, vi } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { ShowRenderer } from './ShowRenderer';

// Only the renderer's own drawing is looked at, not the Konva nodes of the board package.
vi.mock('@tmc/board', () => ({}));

const player = (id: string, x: number, y: number) =>
  ({ id, type: 'player', team: 'home', position: { x, y } }) as BoardElement;

describe('the shadow under a player', () => {
  /** The colour of the first thing drawn under the body. */
  const shadow = (tilt: number) => {
    const fills: unknown[] = [];
    const ctx = new Proxy({}, {
      get: () => () => undefined,
      set: (_, key, value) => { if (key === 'fillStyle') fills.push(value); return true; },
    });
    const renderer = Object.assign(Object.create(ShowRenderer.prototype), {
      camera: { squash: 1, tilt, look: (x: number, y: number) => ({ right: x, away: -y }) },
      show: { pitchSettings: { primaryColor: '#2d8a3e' } }, playerRadius: () => 18,
    });
    try {
      renderer.drawPlayer(ctx, player('a', 0, 0), { x: 0, y: 0, scale: 1 }, 0, { fill: '#ff0000', stroke: '#000000', text: '#ffffff' }, 1);
    } catch (error) {
      if (fills.length === 0) throw error;
    }
    return fills[0];
  };

  it('is not there when seen from straight above', () => {
    expect(shadow(0)).toBe('transparent');
    expect(shadow(0.8)).not.toBe('transparent');
  });
});
