import { describe, expect, it } from 'vitest';
import type { BoardElement, PlayerElement } from '@tmc/core';
import { runToFormation } from '../elementDrag';

const player = (id: string, x: number, y: number, extra: Partial<PlayerElement> = {}): PlayerElement => ({
  id, type: 'player', team: 'home', number: 1, position: { x, y }, ...extra,
});
const ball = (x: number, y: number): BoardElement => ({ id: 'ball', type: 'ball', position: { x, y } });
const at = (list: BoardElement[], id: string) => (list.find((e) => e.id === id) as PlayerElement | undefined)?.position;
const free = () => false;

describe('runToFormation', () => {
  it('keeps the same players and gives each the nearest place', () => {
    const elements = [player('gk', 0, 300, { isGoalkeeper: true }), player('a', 100, 100), player('b', 100, 500)];
    const formation = [player('n1', 300, 480), player('n2', 300, 120), player('n0', 20, 300, { isGoalkeeper: true })];
    const result = runToFormation(elements, elements, 'home', formation, free);
    expect(result.map((e) => e.id)).toEqual(['gk', 'a', 'b']);
    expect([at(result, 'gk'), at(result, 'a'), at(result, 'b')]).toEqual([
      { x: 20, y: 300 }, { x: 300, y: 120 }, { x: 300, y: 480 },
    ]);
  });

  it('takes the ball along and leaves the other team alone', () => {
    const elements = [player('a', 100, 100), player('r', 700, 100, { team: 'away' }), ball(115, 110)];
    const result = runToFormation(elements, elements, 'home', [player('n', 200, 150)], free);
    expect(at(result, 'ball')).toEqual({ x: 215, y: 160 });
    expect(at(result, 'r')).toEqual({ x: 700, y: 100 });
  });

  it('measures runs from the previous step, so a second tap does not depend on the first', () => {
    const previous = [player('a', 0, 0), player('b', 0, 100)];
    const after = [player('a', 500, 100, { motionPath: [{ x: 9, y: 9 }] }), player('b', 500, 0)];
    const result = runToFormation(after, previous, 'home', [player('n1', 300, 0), player('n2', 300, 100)], free);
    expect([at(result, 'a'), at(result, 'b')]).toEqual([{ x: 300, y: 0 }, { x: 300, y: 100 }]);
    expect(result[0]).not.toHaveProperty('motionPath');
  });

  it('adds players for free places and does not move locked ones', () => {
    const elements = [player('a', 0, 0), player('locked', 50, 50)];
    const result = runToFormation(elements, elements, 'home', [player('n1', 10, 0), player('n2', 400, 0)], (id) => id === 'locked');
    expect(at(result, 'locked')).toEqual({ x: 50, y: 50 });
    expect(result.map((e) => e.id)).toEqual(['a', 'locked', 'n2']);
  });
});
