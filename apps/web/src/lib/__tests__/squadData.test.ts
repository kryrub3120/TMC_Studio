import { describe, expect, it } from 'vitest';
import { DEFAULT_COACHING_PROFILE, type SquadPlayer } from '@tmc/core';
import { mergeSquads, profileWithSquad, squadFromProfile } from '../squadData';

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
