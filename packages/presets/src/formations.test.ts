import { describe, expect, it } from 'vitest';
import { formations, getAbsolutePositions, type Formation } from './formations';

type Placement = { x: number; y: number; role: string; number: number };
type Orientation = 'landscape' | 'portrait';

/** Positions converted back to percentages of the pitch. */
function place(formation: Formation, team: 'home' | 'away', orientation: Orientation = 'landscape'): Placement[] {
  return getAbsolutePositions(formation, 1000, 600, 0, team === 'away', orientation)
    .map(({ x, y, role, number }) => ({ x: x / 10, y: y / 6, role, number }));
}

const side = (role: string) => role[0] === 'L' ? 'left' : role[0] === 'R' ? 'right' : undefined;
const near = (actual: number, expected: number) => expect(actual).toBeCloseTo(expected, 5);

describe('formation positions and attack direction', () => {
  it('puts left-sided roles on the left and right-sided roles on the right for both teams in landscape', () => {
    for (const formation of formations) {
      const home = place(formation, 'home');
      const away = place(formation, 'away');
      expect(home.some((p) => side(p.role) === 'left'), formation.id).toBe(true);
      expect(home.some((p) => side(p.role) === 'right'), formation.id).toBe(true);

      for (const position of home) {
        if (side(position.role) === 'left') expect(position.y, `${formation.id} home ${position.role}`).toBeLessThan(50);
        if (side(position.role) === 'right') expect(position.y, `${formation.id} home ${position.role}`).toBeGreaterThan(50);
      }
      // The away team attacks the opposite way, so its left side is the bottom touchline.
      for (const position of away) {
        if (side(position.role) === 'left') expect(position.y, `${formation.id} away ${position.role}`).toBeGreaterThan(50);
        if (side(position.role) === 'right') expect(position.y, `${formation.id} away ${position.role}`).toBeLessThan(50);
      }
    }
  });

  it('rotates the away team 180 degrees and keeps the goalkeeper at its own goal', () => {
    for (const formation of formations) {
      const home = place(formation, 'home');
      const away = place(formation, 'away');

      const homeKeeper = home.find((p) => p.role === 'GK')!;
      const awayKeeper = away.find((p) => p.role === 'GK')!;
      expect(homeKeeper.x, formation.id).toBeLessThan(50);
      expect(awayKeeper.x, formation.id).toBeGreaterThan(50);

      for (let i = 0; i < home.length; i++) {
        expect(away[i].role, formation.id).toBe(home[i].role);
        expect(away[i].number, formation.id).toBe(home[i].number);
        near(away[i].x, 100 - home[i].x);
        near(away[i].y, 100 - home[i].y);
      }
    }
  });

  it('keeps home team sides unchanged for the canonical right-attacking formation data', () => {
    const classic = formations.find((f) => f.id === '4-3-3')!;
    const home = place(classic, 'home');
    const lb = home.find((p) => p.role === 'LB')!;
    const rb = home.find((p) => p.role === 'RB')!;
    expect(lb).toMatchObject({ x: 14, y: 15, number: 3 });
    expect(rb).toMatchObject({ x: 14, y: 85, number: 2 });
  });

  it('preserves handedness in portrait: home attacks down, away attacks up', () => {
    for (const formation of formations) {
      for (const team of ['home', 'away'] as const) {
        const landscape = place(formation, team);
        const portrait = place(formation, team, 'portrait');
        for (let i = 0; i < landscape.length; i++) {
          near(portrait[i].x, 100 - landscape[i].y);
          near(portrait[i].y, landscape[i].x);
        }

        const keeper = portrait.find((p) => p.role === 'GK')!;
        if (team === 'home') expect(keeper.y, formation.id).toBeLessThan(50);
        else expect(keeper.y, formation.id).toBeGreaterThan(50);

        // Home faces down (left = screen right); away faces up (left = screen left).
        for (const position of portrait) {
          if (side(position.role) === 'left') {
            if (team === 'home') expect(position.x, `${formation.id} ${team} ${position.role}`).toBeGreaterThan(50);
            else expect(position.x, `${formation.id} ${team} ${position.role}`).toBeLessThan(50);
          }
          if (side(position.role) === 'right') {
            if (team === 'home') expect(position.x, `${formation.id} ${team} ${position.role}`).toBeLessThan(50);
            else expect(position.x, `${formation.id} ${team} ${position.role}`).toBeGreaterThan(50);
          }
        }
      }
    }
  });
});