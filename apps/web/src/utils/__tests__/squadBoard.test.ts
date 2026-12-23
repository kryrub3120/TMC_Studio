import { describe, expect, it } from 'vitest';
import type { PlayerElement, SquadPlayer } from '@tmc/core';
import { findOnBoard, fillFormation, freePlace } from '../squadBoard';
import { useBoardStore } from '../../store';

const squad = (number: number, name: string, isGoalkeeper = false): SquadPlayer =>
  ({ id: name, name, number, team: 'home', isGoalkeeper });

describe('squad on the board', () => {
  it('puts the keeper in goal, numbers in their places and the rest behind them', () => {
    const places = [{ role: 'GK', number: 1 }, { role: 'LB', number: 3 }, { role: 'ST', number: 9 }, { role: 'RW', number: 7 }];
    const filled = fillFormation(places, [squad(71, 'Kobel'), squad(9, 'Nine'), squad(30, 'Keeper', true)]);
    expect(filled.map((p) => p?.name)).toEqual(['Keeper', 'Kobel', 'Nine', undefined]);
  });

  it('applies a formation with the coach’s names', () => {
    useBoardStore.getState().applyFormation('4-3-3', 'home', [squad(1, 'Keeper', true), squad(17, 'Coulibaly')]);
    const home = useBoardStore.getState().elements.filter((el): el is PlayerElement => el.type === 'player' && el.team === 'home');
    expect(home).toHaveLength(11);
    expect(home[0]).toMatchObject({ number: 1, label: 'Keeper', showLabel: true });
    expect(home.some((el) => el.number === 17 && el.label === 'Coulibaly')).toBe(true);
    expect(findOnBoard(home, squad(17, 'Coulibaly'))).toBeDefined();
  });

  it('finds a free place for one more player', () => {
    const places = [{ role: 'GK', x: 0, y: 0 }, { role: 'CB', x: 100, y: 0 }];
    const taken = [{ id: 'a', type: 'player', team: 'home', number: 4, position: { x: 100, y: 0 } } as PlayerElement];
    expect(freePlace(places, taken, squad(8, 'Eight'))).toEqual({ x: 0, y: 0 });
    expect(freePlace(places, [], squad(8, 'Eight'))).toEqual({ x: 100, y: 0 });
  });
});
