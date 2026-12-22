import { describe, expect, it } from 'vitest';
import { hasSetDirection, keepDirections, setFollowing, standingDirection } from './facing';
import type { BoardElement, PlayerElement } from './types';

const player = (id: string, x: number, y: number, extra: Partial<PlayerElement> = {}): PlayerElement =>
  ({ id, type: 'player', team: 'home', position: { x, y }, orientation: 0, ...extra });
const ball: BoardElement = { id: 'ball', type: 'ball', position: { x: 100, y: 100 } };

describe('following the ball', () => {
  it('leaves everyone turned to the ball when it is switched off, and can start again', () => {
    const [left, below, set] = keepDirections([player('a', 0, 100), player('b', 100, 200, { orientation: 0 }), player('c', 0, 0, { orientation: 200, directionSet: true }), ball]) as PlayerElement[];
    expect([left.orientation, below.orientation, set.orientation]).toEqual([90, 0, 200]);
    expect([left, below, set].map(hasSetDirection)).toEqual([false, false, true]);
    // The ball is somewhere else now, and the player still follows it.
    expect(standingDirection(left, [left, { ...ball, position: { x: 0, y: 0 } } as BoardElement])).toBe(0);
  });

  it('takes out one player and lets the player back in', () => {
    const elements = [player('a', 0, 100), player('b', 200, 100), ball];
    const [a, b] = setFollowing(elements, new Map([['a', 90]])) as PlayerElement[];
    expect(a).toMatchObject({ orientation: 90, directionSet: true });
    expect(b).toBe(elements[1]);
    expect(hasSetDirection(setFollowing([a, b, ball], new Map([['a', undefined]]))[0] as PlayerElement)).toBe(false);
  });
});
