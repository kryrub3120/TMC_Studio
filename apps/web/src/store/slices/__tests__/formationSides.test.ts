import { describe, expect, it } from 'vitest';
import { createTeamLineup, type PlayerElement } from '@tmc/core';
import { formations, getAbsolutePositions } from '@tmc/presets';
import { runToFormation } from '../elementDrag';

const sides = [['LB', 'RB'], ['LWB', 'RWB'], ['LM', 'RM'], ['LW', 'RW']];
const shirts: Record<string, number> = {
  GK: 1, LB: 3, RB: 2, LWB: 3, RWB: 2, LM: 11, RM: 7, LW: 11, RW: 7, CAM: 10,
};

describe.each(formations)('$id shirt numbers', formation => {
  it('uses each shirt once and keeps the striker, wingers and defenders in their roles', () => {
    const positions = formation.positions;
    expect(positions.map(p => p.defaultNumber).sort((a, b) => a - b)).toEqual([1,2,3,4,5,6,7,8,9,10,11]);
    for (const { role, defaultNumber } of positions) {
      if (role in shirts) expect(defaultNumber).toBe(shirts[role]);
    }
    const role = (n: number) => positions.find(p => p.defaultNumber === n)?.role;
    expect(role(9)).toBe('ST');
    expect(role(4)).toBe('CB');
    expect(role(5)).toBe('CB');
    expect(['CDM', 'CM', 'CB']).toContain(role(6));
  });

  for (const away of [false, true]) for (const portrait of [false, true]) {
    it('keeps both flanks and animation roles, away=' + away + ', portrait=' + portrait, () => {
      const team = away ? 'away' : 'home';
      const positions = getAbsolutePositions(formation, portrait ? 700 : 1000, portrait ? 1000 : 700,
        20, away, portrait ? 'portrait' : 'landscape');
      for (const [left, right] of sides) {
        const l = positions.find(p => p.role === left);
        if (!l) continue;
        const r = positions.find(p => p.role === right)!;
        expect((portrait ? l.x - r.x : r.y - l.y) * (away ? -1 : 1)).toBeGreaterThan(0);
      }
      const players = createTeamLineup(team);
      const targets: PlayerElement[] = positions.map(({ x, y, role, number }) => ({
        id: 'target-' + number, type: 'player', team, number, position: { x, y }, isGoalkeeper: role === 'GK',
      }));
      const result = runToFormation(players, players, team, targets, () => false);
      expect(result).toHaveLength(11);
      for (const player of players) {
        expect(result.find(el => el.id === player.id)?.position)
          .toEqual(targets.find(t => t.number === player.number)?.position);
      }
    });
  }
});
