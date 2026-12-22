import { describe, expect, it } from 'vitest';
import { createBall, createPlayer, type BoardElement, type PlayerElement } from '@tmc/core';
import { copyBeside } from '../copyBeside';

const board = { width: 1000, height: 600 };
const player = (x: number, y: number): PlayerElement =>
  ({ ...createPlayer({ position: { x: 0, y: 0 }, team: 'home', number: 7 }), position: { x, y } });

describe('copy beside the original', () => {
  it('keeps the look and the direction, but not the run', () => {
    const original: PlayerElement = {
      ...player(300, 300), orientation: 135, directionSet: true, showVision: true, gaze: 20,
      motionPath: [{ x: 1, y: 1 }], turnPath: [90], gazePath: [10],
    };
    const copy = copyBeside(original, [original], board) as PlayerElement;
    expect(copy.position).toEqual({ x: 300, y: 360 });
    expect(copy).toMatchObject({ number: 7, orientation: 135, directionSet: true, showVision: true, gaze: 20 });
    expect(copy.id).not.toBe(original.id);
    expect(copy).not.toHaveProperty('motionPath');
    expect(copy).not.toHaveProperty('turnPath');
    expect(copy).not.toHaveProperty('gazePath');
  });

  it('looks for a free place on the pitch', () => {
    const original = player(300, 570);
    const neighbour = player(360, 570);
    expect(copyBeside(original, [original, neighbour], board)).toMatchObject({ position: { x: 240, y: 570 } });
  });

  it('leaves other kinds of elements to the ordinary copy', () => {
    expect(copyBeside({ type: 'zone' } as BoardElement, [], board)).toBeUndefined();
    expect(copyBeside(createBall({ x: 100, y: 100 }), [], board)).toMatchObject({ type: 'ball' });
  });
});
