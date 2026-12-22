import { describe, expect, it } from 'vitest';
import { faceBall } from './faceBall';
import type { BallElement, BoardElement, PlayerElement } from './types';

const player = (id: string, x: number, y: number, extra: Partial<PlayerElement> = {}): PlayerElement => ({
  id,
  type: 'player',
  team: 'home',
  position: { x, y },
  ...extra,
});

const ball = (id: string, x: number, y: number): BallElement => ({
  id,
  type: 'ball',
  position: { x, y },
});

const unlocked = () => false;

describe('faceBall', () => {
  it('faces the four directions of the world towards the ball', () => {
    const cases: Array<[number, number, number]> = [
      [0, -10, 0], // ball above
      [10, 0, 90], // ball to the right
      [0, 10, 180], // ball below
      [-10, 0, 270], // ball to the left
    ];

    for (const [x, y, expected] of cases) {
      const input: BoardElement[] = [player('p', 0, 0), ball('b', x, y)];
      const result = faceBall(input, 'b', unlocked);
      expect(result[0]).toMatchObject({ orientation: expected, directionSet: true });
      expect(result[0]).not.toBe(input[0]);
    }
  });

  it('rounds to full degrees and turns 360 into 0', () => {
    const nearNorthWest = { x: -Math.sin((0.2 * Math.PI) / 180), y: -Math.cos((0.2 * Math.PI) / 180) };
    const result = faceBall([player('p', 0, 0), ball('b', nearNorthWest.x, nearNorthWest.y)], 'b', unlocked);
    expect((result[0] as PlayerElement).orientation).toBe(0);
  });

  it('removes gaze, turnPath and gazePath keys so the eyes follow the body', () => {
    const p = player('p', 0, 0, { orientation: 120, gaze: 35, turnPath: [10, 20], gazePath: [5] });
    const result = faceBall([p, ball('b', 10, 0)], 'b', unlocked);
    const turned = result[0] as PlayerElement;

    expect(turned.orientation).toBe(90);
    expect(turned.directionSet).toBe(true);
    expect('gaze' in turned).toBe(false);
    expect('turnPath' in turned).toBe(false);
    expect('gazePath' in turned).toBe(false);
    expect(Object.keys(turned)).not.toContain('gaze');
    expect(Object.keys(turned)).not.toContain('turnPath');
    expect(Object.keys(turned)).not.toContain('gazePath');
  });

  it('leaves locked players and other elements untouched by reference', () => {
    const lockedPlayer = player('locked', 0, 0, { orientation: 45, gaze: 15 });
    const otherPlayer = player('p', 0, 0);
    const arrow: BoardElement = {
      id: 'a',
      type: 'arrow',
      arrowType: 'run',
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 1, y: 1 },
    };
    const result = faceBall([lockedPlayer, otherPlayer, arrow, ball('b', 0, 10)], 'b', (id) => id === 'locked');

    expect(result[0]).toBe(lockedPlayer);
    expect(result[0]).toMatchObject({ orientation: 45, gaze: 15 });
    expect(result[0]).not.toHaveProperty('directionSet', true);
    expect(result[1]).not.toBe(otherPlayer);
    expect((result[1] as PlayerElement).orientation).toBe(180);
    expect(result[2]).toBe(arrow);
  });

  it('leaves a player standing exactly on the ball untouched by reference', () => {
    const onBall = player('p', 10, 10, { orientation: 45, gaze: 15 });
    const result = faceBall([onBall, ball('b', 10, 10)], 'b', unlocked);
    expect(result[0]).toBe(onBall);
  });

  it('returns elements unchanged for a missing id or an element that is not a ball', () => {
    const p = player('p', 0, 0);
    const elements: BoardElement[] = [p, ball('b', 10, 0)];

    expect(faceBall(elements, 'missing', unlocked)).toBe(elements);

    const notBall: BoardElement[] = [p, player('not-ball', 10, 0)];
    expect(faceBall(notBall, 'not-ball', unlocked)).toBe(notBall);
    expect(faceBall(notBall, 'not-ball', unlocked)[0]).toBe(p);
  });

  it('does not mutate the input elements', () => {
    const original: BoardElement[] = [
      player('p', 0, 0, { orientation: 120, gaze: 35, turnPath: [10, 20], gazePath: [5] }),
      ball('b', 10, 0),
    ];
    const snapshot = structuredClone(original);

    const result = faceBall(original, 'b', unlocked);

    expect(original).toEqual(snapshot);
    expect(original[0]).toMatchObject({ orientation: 120, gaze: 35, turnPath: [10, 20], gazePath: [5] });
    expect(result).not.toBe(original);
    expect(result[0]).not.toBe(original[0]);
    expect(result[1]).toBe(original[1]);
  });
});
