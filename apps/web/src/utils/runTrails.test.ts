import { describe, expect, it } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { runsInto, shorten } from './runTrails';

const player = (x: number, extra = {}) =>
  ({ id: 'p', type: 'player', team: 'home', position: { x, y: 0 }, ...extra }) as BoardElement;

describe('run trails', () => {
  it('shows the recorded way of a run and nothing for a player who stays', () => {
    expect(runsInto([player(0)], [player(100, { motionPath: [{ x: 50, y: 40 }] })])[0].points).toHaveLength(3);
    expect(runsInto([player(0)], [player(0)])).toEqual([]);
    expect(runsInto([], [player(100)])).toEqual([]);
  });

  it('stops before the player, also across a bend', () => {
    expect(shorten([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 10 }], 30)).toEqual([{ x: 0, y: 0 }, { x: 80, y: 0 }]);
    expect(shorten([{ x: 0, y: 0 }, { x: 20, y: 0 }], 30)).toBeNull();
  });
});
