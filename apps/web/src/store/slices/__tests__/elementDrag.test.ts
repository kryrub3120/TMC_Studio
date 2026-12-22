import { describe, expect, it } from 'vitest';
import type { BoardElement, Position } from '@tmc/core';
import { applyElementDrag, ballCarrier } from '../elementDrag';
import { interpolateCarriedBall } from '../../../hooks/useAnimationInterpolation';

const player = (id: string, x: number, y: number, extra = {}): BoardElement =>
  ({ id, type: 'player', team: 'home', number: 1, position: { x, y }, ...extra }) as BoardElement;
const ball = (x: number, y: number): BoardElement => ({ id: 'ball', type: 'ball', position: { x, y } }) as BoardElement;
const options = { gridSize: 10, snap: false, isLocked: () => false };
const arc: Position[] = Array.from({ length: 40 }, (_, i) => ({
  x: 100 + i * 5,
  y: 100 + Math.sin((i / 40) * Math.PI) * 90,
}));
const get = (elements: BoardElement[], id: string) =>
  elements.find((e) => e.id === id) as BoardElement & { position: Position; motionPath?: Position[] };

describe('applyElementDrag', () => {
  it('only places the player in the first step', () => {
    const out = applyElementDrag([player('a', 100, 100), ball(110, 110)], undefined, 'a', { x: 300, y: 100 }, arc, options);
    expect(get(out, 'a').position).toEqual({ x: 300, y: 100 });
    expect(get(out, 'a').motionPath).toBeUndefined();
    expect(get(out, 'ball').position).toEqual({ x: 110, y: 110 });
  });

  it('keeps the trail as a curved run in a later step and takes the ball along', () => {
    const step = [player('a', 100, 100), player('b', 500, 100), ball(110, 110)];
    const out = applyElementDrag(step, step, 'a', { x: 300, y: 100 }, arc, options);
    expect(Math.max(...get(out, 'a').motionPath!.map((p) => p.y))).toBeGreaterThan(170);
    expect(get(out, 'ball').position).toEqual({ x: 310, y: 110 });
    expect(get(out, 'b')).toBe(step[1]);
  });

  it('leaves a ball at another player and a locked ball alone', () => {
    const step = [player('a', 100, 100), player('b', 130, 100), ball(128, 100)];
    expect(get(applyElementDrag(step, step, 'a', { x: 300, y: 100 }, [], options), 'ball').position.x).toBe(128);
    const near = [player('a', 100, 100), ball(105, 100)];
    const locked = { ...options, isLocked: (id: string) => id === 'ball' };
    expect(get(applyElementDrag(near, near, 'a', { x: 300, y: 100 }, [], locked), 'ball').position.x).toBe(105);
  });

  it('keeps the curve when the end is only corrected', () => {
    const before = [player('a', 100, 100)];
    const ran = applyElementDrag(before, before, 'a', { x: 300, y: 100 }, arc, options);
    const corrected = applyElementDrag(ran, before, 'a', { x: 310, y: 95 }, [], options);
    expect(get(corrected, 'a').motionPath).toEqual(get(ran, 'a').motionPath);
  });

  it('a run drawn again has the new shape, from where the player was in the previous step', () => {
    const before = [player('a', 100, 100)];
    const ran = applyElementDrag(before, before, 'a', { x: 300, y: 100 }, arc, options);
    const line = Array.from({ length: 30 }, (_, i) => ({ x: 300 - i * 6, y: 100 + i * 10 }));
    const straight = applyElementDrag(ran, before, 'a', { x: 120, y: 400 }, line, options);
    expect(get(straight, 'a').motionPath).toBeUndefined();

    const zigzag = Array.from({ length: 60 }, (_, i) => ({ x: 300 + i * 4, y: 100 + 50 * Math.abs(((i / 15) % 2) - 1) - 50 }));
    const again = get(applyElementDrag(ran, before, 'a', { x: 540, y: 100 }, zigzag, options), 'a').motionPath!;
    expect(again.length).toBeGreaterThan(2);
    // The run starts at the previous step, not at the end of the first try.
    expect(Math.min(...again.map((p) => p.x))).toBeLessThan(300);
  });

  it('does not touch the elements it was given', () => {
    const step = [player('a', 100, 100), ball(110, 110)];
    const copy = structuredClone(step);
    applyElementDrag(step, step, 'a', { x: 300, y: 100 }, arc, options);
    expect(step).toEqual(copy);
  });
});

describe('a carried ball', () => {
  it('belongs to the nearest player within reach', () => {
    const step = [player('a', 100, 100), player('b', 130, 100)];
    expect(ballCarrier(step, { x: 120, y: 100 })?.id).toBe('b');
    expect(ballCarrier(step, { x: 300, y: 300 })).toBeUndefined();
  });

  it('follows the bends of its player instead of cutting the corner', () => {
    const current = [player('a', 0, 0), ball(10, 0)];
    const next = [player('a', 100, 0, { motionPath: [{ x: 0, y: 100 }, { x: 100, y: 100 }] }), ball(110, 0)];
    expect(interpolateCarriedBall(current, next, 'ball', { x: 10, y: 0 }, 0.5)).toEqual({ x: 60, y: 100 });
  });

  it('is not carried when it is passed to another player', () => {
    const current = [player('a', 0, 0), player('b', 500, 0), ball(10, 0)];
    const next = [player('a', 0, 0), player('b', 500, 0), ball(490, 0)];
    expect(interpolateCarriedBall(current, next, 'ball', { x: 10, y: 0 }, 0.5)).toBeNull();
  });
});

describe('animations saved before motion paths existed', () => {
  it('play exactly as before: a carried ball moves in a straight line at the same pace', () => {
    const current = [player('a', 0, 0), ball(10, 5)];
    const next = [player('a', 200, 80), ball(195, 90)];
    for (const t of [0.1, 0.5, 0.9]) {
      const p = interpolateCarriedBall(current, next, 'ball', { x: 10, y: 5 }, t)!;
      expect(p.x).toBeCloseTo(10 + 185 * t);
      expect(p.y).toBeCloseTo(5 + 85 * t);
    }
  });
});
