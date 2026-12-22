/**
 * Tests for initial 4-4-2 lineup shirt numbers, ordered by coordinates
 */
import { describe, it, expect } from 'vitest';
import { createTeamLineup } from './board.js';
import type { PlayerElement } from './types.js';

/** Group players into columns by x (own goal first) and sort each column top-down by y */
function columns(players: PlayerElement[], mirrored: boolean): (number | null | undefined)[][] {
  const xs = [...new Set(players.map((p) => p.position.x))].sort((a, b) =>
    mirrored ? b - a : a - b
  );
  return xs.map((x) =>
    players
      .filter((p) => p.position.x === x)
      .sort((a, b) => a.position.y - b.position.y)
      .map((p) => p.number)
  );
}

describe('createTeamLineup 4-4-2', () => {
  it('home: 1 / 3 4 5 2 / 11 8 6 7 / 9 10 from top', () => {
    const home = createTeamLineup('home');
    expect(home.filter(p => p.isGoalkeeper).map(p => p.number)).toEqual([1]);
    expect(columns(home, false)).toEqual([[1], [3, 4, 5, 2], [11, 8, 6, 7], [9, 10]]);
  });

  it('away: rotated 180 degrees, 2 on top', () => {
    const away = createTeamLineup('away');
    expect(columns(away, true)).toEqual([[1], [2, 5, 4, 3], [7, 6, 8, 11], [10, 9]]);
  });
});
