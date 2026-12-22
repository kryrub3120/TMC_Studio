import { describe, expect, it } from 'vitest';
import { createPlayer } from './board.js';
import { bodyTurn, extendGaze, extendTurn, gazeAt, gazeOf, recordTurn, swingsOf, turnedDirection } from './turning.js';

const player = (extra = {}) => ({ ...createPlayer({ position: { x: 0, y: 0 }, team: 'home', number: 1 }), ...extra });
const separate = { separateVision: true };

describe('recording a turn', () => {
  it('counts past north and past a full circle', () => {
    const turn = recordTurn(350);
    for (const angle of [10, 100, 190, 280, 10]) turn.add(angle);
    expect(turn.path()).toEqual([380]);
  });

  it('keeps the places where the finger turned back, without its trembling', () => {
    expect(swingsOf(0, [-30, -80, -75, -120, -60, 0, 90])).toEqual([-120, 90]);
    expect(swingsOf(0, [5, -5, 3])).toEqual([3]);
  });

  it('stops at the limits', () => {
    const look = recordTurn(0, [-180, 180]);
    for (const angle of [100, 200, 300]) look.add(angle);
    expect(look.path()).toEqual([180]);
  });
});

describe('the turn into a step', () => {
  it('goes the shortest way unless another was recorded', () => {
    expect(turnedDirection(90, 180, undefined, 0.5)).toBeCloseTo(135);
    expect(turnedDirection(90, 180, [-270], 0.5)).toBeCloseTo(315);
    expect(turnedDirection(90, 180, [-270], 1)).toBeCloseTo(180);
  });

  it('ends at the direction of the step also when it was changed later', () => {
    expect(bodyTurn(0, 100, [-270])).toEqual([-260]);
  });

  it('is not stored when it is only the shortest way', () => {
    expect(extendTurn(0, 0, undefined, [90])).toBeUndefined();
    expect(extendTurn(0, 0, undefined, [-270])).toEqual([-270]);
    // A second gesture goes on from the first.
    expect(extendTurn(0, 90, undefined, [180])).toEqual([270]);
  });
});

describe('gaze', () => {
  it('follows the body until the coach separates it', () => {
    expect(gazeOf(player({ gaze: 90 }), undefined)).toBe(0);
    expect(gazeOf(player({ gaze: 90 }), separate)).toBe(90);
    expect(gazeAt(player(), player({ gaze: 90, gazePath: [-120] }), {}, 0.5)).toBe(0);
  });

  it('plays the scan as it was made', () => {
    const { gaze, gazePath } = extendGaze(0, player(), [-120, 60]);
    expect({ gaze, gazePath }).toEqual({ gaze: 60, gazePath: [-120] });
    const values = Array.from({ length: 101 }, (_, i) => gazeAt(player(), player({ gaze, gazePath }), separate, i / 100));
    expect(values[0]).toBe(0);
    expect(Math.min(...values)).toBeLessThan(-115);
    expect(values[100]).toBe(60);
  });
});
