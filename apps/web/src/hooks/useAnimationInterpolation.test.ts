import { describe, expect, it } from 'vitest';
import type { BoardElement, PlayerElement } from '@tmc/core';
import {
  arrivingElements,
  changesLook,
  elementMotion,
  facingMotion,
  interpolateArrowEndpoints,
  interpolateLook,
  interpolatePosition,
  interpolateZone,
  passMotion,
} from './useAnimationInterpolation';

const next = [
  { id: 'player', type: 'player', position: { x: 200, y: 100 } },
  { id: 'ball', type: 'ball', position: { x: 50, y: 50 } },
  { id: 'arrow', type: 'arrow', startPoint: { x: 10, y: 10 }, endPoint: { x: 110, y: 30 } },
  { id: 'zone', type: 'zone', position: { x: 100, y: 100 }, width: 200, height: 80 },
  { id: 'changed', type: 'arrow', startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } },
];

describe('animation interpolation between steps', () => {
  it('moves players and the ball linearly towards the next step', () => {
    expect(interpolatePosition(next, 'player', { x: 0, y: 0 }, 0.5)).toEqual({ x: 100, y: 50 });
    expect(interpolatePosition(next, 'ball', { x: 150, y: 50 }, 0.25)).toEqual({ x: 125, y: 50 });
  });

  it('starts at the current step and ends exactly at the next one', () => {
    expect(interpolatePosition(next, 'player', { x: 0, y: 0 }, 0)).toEqual({ x: 0, y: 0 });
    expect(interpolatePosition(next, 'player', { x: 0, y: 0 }, 1)).toEqual({ x: 200, y: 100 });
  });

  it('moves both arrow endpoints', () => {
    expect(interpolateArrowEndpoints(next, 'arrow', { x: 10, y: 10 }, { x: 10, y: 30 }, 0.5)).toEqual({
      start: { x: 10, y: 10 },
      end: { x: 60, y: 30 },
    });
  });

  it('moves and resizes zones', () => {
    expect(interpolateZone(next, 'zone', { x: 0, y: 100 }, 100, 40, 0.5)).toEqual({
      position: { x: 50, y: 100 },
      width: 150,
      height: 60,
    });
  });

  it('keeps an element that disappears in the next step in place until the step changes', () => {
    const here = { x: 30, y: 40 };
    expect(interpolatePosition(next, 'gone', here, 0.7)).toBe(here);
    expect(interpolateArrowEndpoints(next, 'gone', here, here, 0.7)).toEqual({ start: here, end: here });
    expect(interpolateZone(next, 'gone', here, 10, 10, 0.7)).toEqual({ position: here, width: 10, height: 10 });
  });

  it('does not morph an element whose id now belongs to another element type', () => {
    const here = { x: 5, y: 5 };
    expect(interpolateZone(next, 'changed', here, 10, 10, 0.5)).toEqual({ position: here, width: 10, height: 10 });
    expect(interpolatePosition(next, 'changed', here, 0.5)).toBe(here);
  });

  it('does nothing on the last step', () => {
    const here = { x: 1, y: 2 };
    expect(interpolatePosition(null, 'player', here, 0.5)).toBe(here);
  });
});

describe('arrivingElements', () => {
  it('lists only the elements that arrive in the next step', () => {
    const a = { id: 'stays' };
    const b = { id: 'arrives' };
    expect(arrivingElements([a, { id: 'leaves' }], [a, b])).toEqual([b]);
    expect(arrivingElements([a], null)).toEqual([]);
  });
});

describe('elementMotion', () => {
  const at = (id: string, x: number, extra = {}): BoardElement =>
    ({ id, type: 'player', team: 'home', number: 1, position: { x, y: 0 }, ...extra }) as BoardElement;
  const current = [at('a', 0), at('leaves', 5)];
  const next = [at('a', 100, { motionPath: [{ x: 0, y: 50 }, { x: 100, y: 50 }] }), at('arrives', 7)];

  it('moves along the run and stands still at the start', () => {
    const motion = elementMotion(current[0], current, next);
    expect(motion(0)).toEqual({ x: 0, y: 0, opacity: 1 });
    expect(motion(0.5)).toEqual({ x: 50, y: 50, opacity: 1 });
    expect(motion(1)).toEqual({ x: 100, y: 0, opacity: 1 });
  });

  it('fades elements that leave or arrive without moving them', () => {
    expect(elementMotion(current[1], current, next)(0.25)).toEqual({ x: 0, y: 0, opacity: 0.75 });
    expect(elementMotion(next[1], current, next)(0.25)).toEqual({ x: 0, y: 0, opacity: 0.25 });
  });

  it('does nothing on the last step', () => {
    expect(elementMotion(current[0], current, null)(0.5)).toEqual({ x: 0, y: 0, opacity: 1 });
  });
});

describe('passMotion', () => {
  const man = (id: string, x: number, y: number) =>
    ({ id, type: 'player', team: 'home', position: { x, y } }) as BoardElement;
  const ball = (x: number, y: number, extra = {}) => ({ id: 'b', type: 'ball', position: { x, y }, ...extra }) as BoardElement;

  it('keeps the ball with the passer first and meets the receiver in the run', () => {
    const current = [man('a', 0, 0), man('c', 300, 0), ball(10, 0)];
    const next = [man('a', 0, 100), man('c', 300, 200), ball(290, 200)];
    const pass = passMotion(current[2], current, next)!;
    expect(pass.at(0.1)).toEqual({ x: 10, y: 10 });
    expect(pass.at(0.95).x).toBeCloseTo(290);
    expect(pass.at(0.95).y).toBeCloseTo(190);
    expect(pass.at(1)).toEqual({ x: 290, y: 200 });
    expect([pass.flight(0), pass.flight(1)]).toEqual([0, 0]);
    expect(pass.flight(0.5)).toBeCloseTo(0.5);
    const moved = elementMotion(current[2], current, next)(1);
    expect(moved).toEqual({ x: 280, y: 200, opacity: 1 });
  });

  it('is not a pass when the ball is carried, follows a drawn path or has no players', () => {
    const current = [man('a', 0, 0), man('c', 300, 0), ball(10, 0)];
    expect(passMotion(current[2], current, [man('a', 200, 0), ball(210, 0)])).toBeNull();
    expect(passMotion(current[2], current, [man('a', 0, 0), man('c', 300, 0), ball(290, 0, { motionPath: [{ x: 100, y: 90 }] })])).toBeNull();
    expect(passMotion(ball(0, 0), [ball(0, 0)], [ball(300, 0)])).toBeNull();
  });
});

describe('facingMotion', () => {
  const player = (x: number, y: number, extra = {}) =>
    ({ id: 'p', type: 'player', team: 'home', number: 1, position: { x, y }, ...extra }) as PlayerElement;
  const ball = (x: number, y: number) => ({ id: 'b', type: 'ball', position: { x, y } }) as BoardElement;

  it('turns the shorter way between the directions set by the coach', () => {
    const from = player(0, 0, { orientation: 350 });
    const motion = facingMotion(from, [from], [player(0, 0, { orientation: 30 })], true);
    expect([motion(0), motion(0.5), motion(1)]).toEqual([350, 10, 30]);
  });

  it('goes round the way the coach turned the player, and turns before the run', () => {
    const from = player(0, 0, { orientation: 0, directionSet: true });
    const turning = (x: number) => [player(x, 0, { orientation: 90, directionSet: true, turnPath: [-270] })];
    const onTheSpot = facingMotion(from, [from], turning(0), false);
    expect(onTheSpot(0.5)).toBeCloseTo(225);
    expect(onTheSpot(1)).toBeCloseTo(90);
    // With a run the turn is over well before the end.
    expect(facingMotion(from, [from], turning(300), false)(0.7)).toBeCloseTo(90);
  });

  it('keeps an unset direction facing up unless the document animates it', () => {
    const from = player(0, 0);
    expect(facingMotion(from, [from, ball(100, 0)], [player(300, 0), ball(100, 0)], false)(0.5)).toBe(0);
  });

  it('treats the default 0 of a new player as not chosen, and a chosen 0 as chosen', () => {
    const elements = (extra: object) => [player(0, 0, { orientation: 0, ...extra }), ball(100, 0)];
    const [fresh, turned] = [elements({}), elements({ directionSet: true })];
    expect(facingMotion(fresh[0] as PlayerElement, fresh, null, true)(0)).toBe(90);
    expect(facingMotion(turned[0] as PlayerElement, turned, null, true)(0)).toBe(0);
  });

  it('watches the ball while standing', () => {
    const from = player(0, 0);
    const motion = facingMotion(from, [from, ball(100, 0)], [player(0, 0), ball(0, 100)], true);
    expect(motion(0)).toBe(90);
    expect(motion(0.5)).toBeCloseTo(135);
    expect(motion(1)).toBe(180);
  });

  it('watches the opponents when there is no ball', () => {
    const from = player(0, 0);
    const others = [player(200, -50, { id: 'o1', team: 'away' }), player(200, 50, { id: 'o2', team: 'away' })];
    expect(facingMotion(from, [from, player(-300, 0, { id: 'mate' }), ...others], null, true)(0)).toBe(90);
    expect(facingMotion(from, [from, player(-300, 0, { id: 'mate' })], null, true)(0)).toBe(0);
  });

  it('faces the run, then the ball again', () => {
    const from = player(0, 0);
    const motion = facingMotion(from, [from, ball(0, -500)], [player(300, 0), ball(300, -500)], true);
    expect([motion(0), motion(0.5), motion(1)]).toEqual([0, 90, 0]);
  });

  it('goes a short way backwards without turning away from the ball', () => {
    const from = player(0, 0);
    const motion = facingMotion(from, [from, ball(0, -500)], [player(0, 80), ball(0, -500)], true);
    expect(motion(0.5)).toBe(0);
  });

  it('agrees with the next step at the end, so nothing jumps', () => {
    const from = player(10, 20);
    const next = [player(200, 90), ball(40, 300)];
    expect(facingMotion(from, [from, ball(-50, 7)], next, true)(1)).toBe(
      facingMotion(next[0] as PlayerElement, next, null, true)(0),
    );
  });
});

describe('interpolateLook', () => {
  const cone = (extra: object) =>
    ({ id: 'e', type: 'equipment', position: { x: 0, y: 0 }, rotation: 0, scale: 1, ...extra }) as BoardElement;

  it('turns and resizes equipment instead of switching at the step change', () => {
    const next = [cone({ rotation: 270, scale: 2 })];
    expect(changesLook(cone({}), next)).toBe(true);
    expect(interpolateLook(cone({}), next, 0.5)).toMatchObject({ rotation: 315, scale: 1.5 });
  });

  it('uses the default size when only one step has a size', () => {
    const p = { id: 'p', type: 'player', position: { x: 0, y: 0 } } as BoardElement;
    expect(interpolateLook(p, [{ ...p, radius: 36 } as BoardElement], 0.5)).toMatchObject({ radius: 27 });
  });

  it('reshapes a drawn zone with the same number of points', () => {
    const zone = { id: 'z', type: 'zone', position: { x: 0, y: 0 }, points: [0, 0, 10, 10] } as unknown as BoardElement;
    const next = [{ ...zone, points: [0, 0, 20, 30] } as BoardElement];
    expect(interpolateLook(zone, next, 0.5)).toMatchObject({ points: [0, 0, 15, 20] });
  });

  it('leaves an element that only moves alone', () => {
    expect(changesLook(cone({}), [cone({ position: { x: 90, y: 0 } })])).toBe(false);
  });
});
