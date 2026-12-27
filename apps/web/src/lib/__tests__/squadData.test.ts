import { describe, expect, it } from 'vitest';
import { DEFAULT_COACHING_PROFILE, type SquadPlayer } from '@tmc/core';
import { mergeSquads, profileWithSquad, shownWithout, squadFromProfile, withoutLineup } from '../squadData';

const names = { team: 'My team', lineups: ['First', 'Second'] as [string, string] };
const player = (id: string, team: SquadPlayer['team'] = 'home', number = 1): SquadPlayer => ({ id, name: `P ${id}`, number, team });
const profile = (squad: SquadPlayer[]) => ({ ...DEFAULT_COACHING_PROFILE, squad });
const many = (n: number, team: SquadPlayer['team'] = 'home') => Array.from({ length: n }, (_, i) => player(`${team}${i}`, team, i + 1));

describe('the saved team', () => {
  it('saves home as squad 1 and away as squad 2; other colours stay on the device', () => {
    const own = profile([player('a'), player('b', 'away'), player('c', 'team3')]);
    const saved = squadFromProfile(own, true, names);
    expect(saved.players.map((p) => [p.id, p.lineup])).toEqual([['a', 1], ['b', 2]]);
    expect(saved.name).toBe('My team');
    expect(profileWithSquad(own, saved).squad?.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('holds Free to one squad of 11 and Pro to 35 in each', () => {
    const own = profile([...many(14), ...many(2, 'away')]);
    expect(squadFromProfile(own, false, names).players).toHaveLength(11);
    expect(squadFromProfile(profile([...many(40), ...many(36, 'away')]), true, names).players).toHaveLength(70);
  });

  it('keeps what the cloud already has after a plan ends', () => {
    const paid = squadFromProfile(profile([...many(20), ...many(3, 'away')]), true, names);
    const free = squadFromProfile(profileWithSquad(profile([]), paid), false, names, paid.players);
    expect(free.players).toEqual(paid.players);
  });

  it('removes a saved squad with its players; the later ones move up, one at a time', () => {
    const row = (id: string, lineup: number) => ({ id, lineup, position: 0, number: 1, name: id, goalkeeper: false });
    const squad = { ...squadFromProfile(profile([]), true, names), lineupNames: ['A', 'B', 'C', 'D'], players: [row('a', 1), row('b', 2), row('c', 3), row('d', 4)] };
    const steps = withoutLineup(squad, 2);
    // No write puts two squads in one place: the database holds each to 35.
    for (const step of steps) expect(new Set(step.players.map((p) => p.lineup)).size).toBe(step.players.length);
    expect(steps.at(-1)!.lineupNames).toEqual(['A', 'C', 'D']);
    expect(steps.at(-1)!.players.map((p) => [p.id, p.lineup])).toEqual([['a', 1], ['c', 2], ['d', 3]]);
    expect(withoutLineup(squad, 4)).toMatchObject([{ lineupNames: ['A', 'B', 'C'] }]);
    expect(shownWithout([3, 4], 2)).toEqual([2, 3]);
    expect(shownWithout([2, 1], 2)).toEqual([2, 1]);
    expect(shownWithout([1, 3], 1)).toEqual([1, 2]);
  });

  it('puts changes of two devices together', () => {
    const base = squadFromProfile(profile([player('a'), player('b'), player('c')]), true, names);
    const phone = squadFromProfile(profile([{ ...player('a'), name: 'Renamed' }, player('b'), player('c'), player('d')]), true, names);
    const laptop = { ...squadFromProfile(profile([player('a'), player('c'), player('e')]), true, names), name: 'U15' };
    const merged = mergeSquads(base, phone, laptop);
    expect(merged.players.map((p) => p.name)).toEqual(['Renamed', 'P c', 'P e', 'P d']);
    expect(merged.players.map((p) => p.position)).toEqual([0, 1, 2, 3]);
    expect(merged.name).toBe('U15');
  });

  it('with more than two squads, changes the two on the pitch and leaves the others', () => {
    const saved = [
      { id: 'a', lineup: 1, position: 0, number: 1, name: 'A', goalkeeper: false },
      { id: 'c', lineup: 3, position: 1, number: 3, name: 'C', goalkeeper: false },
    ];
    const names3 = ['One', 'Two', 'Three'];
    const shown: [number, number] = [3, 2];
    const view = profileWithSquad(profile([]), { ...squadFromProfile(profile([]), true, names), lineupNames: names3, players: saved }, shown);
    expect(view.squad?.map((p) => [p.id, p.team])).toEqual([['c', 'home']]);
    expect(view.lineupNames).toEqual(['Three', 'Two']);
    const next = squadFromProfile({ ...view, squad: [...view.squad!, player('d', 'away')] }, true, names, saved, shown, names3);
    expect(next.players.map((p) => [p.id, p.lineup])).toEqual([['c', 3], ['d', 2], ['a', 1]]);
    expect(next.lineupNames).toEqual(names3);
  });
});
