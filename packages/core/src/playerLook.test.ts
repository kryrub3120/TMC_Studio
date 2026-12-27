import { describe, expect, it } from 'vitest';
import { monoLook, playerOutline, playerReach } from './playerLook';

const looks = (player: { color?: string; isGoalkeeper?: boolean }) =>
  (['home', 'away', 'team3', 'team4'] as const).map((team) => JSON.stringify(monoLook({ team, number: 7, ...player })));

describe('the look of a player', () => {
  it('tells four teams, their goalkeepers and an own colour apart without colour', () => {
    const all = [...looks({}), ...looks({ isGoalkeeper: true }), looks({ color: '#ff00ff' })[0]];
    expect(new Set(all).size).toBe(9);
    expect(monoLook({ team: 'away', number: 4 }).fill).toBe('#ffffff');
  });

  it('keeps the front of a triangle at the top and its reach close to the old one', () => {
    const top = Math.min(...playerOutline('triangle', 18).map(([, y]) => y));
    expect(top).toBeGreaterThan(-23);
    expect(top).toBeLessThan(-20);
    expect(playerReach('triangle', 18, 0)).toBeCloseTo(13, 0);
    expect(playerReach('circle', 18, 90)).toBe(18);
  });
});
