import { describe, expect, it } from 'vitest';
import { arrowsWithoutStep, drawnPlayers } from './drawingHints';
import { createEmptyDraft } from './site';
import type { Draft } from './types';

const arrow = (number?: number) => ({ type: 'arrow', number, showNumber: number !== undefined });
const make = (steps: string[], ...frames: object[][]) => ({
  ...createEmptyDraft('d', 'defence'), players: '2', steps, board: { steps: frames.map((elements) => ({ elements })) },
}) as unknown as Draft;

describe('hints about the drawing', () => {
  it('lists numbered arrows that no step lights up', () => {
    const frame = [arrow(1), arrow(2), arrow(3), arrow(4)];
    expect(arrowsWithoutStep(make(['a', '', 'b'], frame))).toEqual([3, 4]);
    expect(arrowsWithoutStep(make(['a', 'b', 'c', 'd'], frame))).toEqual([]);
    expect(arrowsWithoutStep(make(['a', 'b'], [arrow(1), arrow(1), arrow(2)]))).toEqual([]);
    expect(arrowsWithoutStep({ ...make(['a'], frame), kind: 'rondo' })).toEqual([]);
    expect(arrowsWithoutStep(make([], frame))).toEqual([]);
  });

  it('reports arrows without a number next to numbered ones', () => {
    expect(arrowsWithoutStep(make(['a'], [arrow(1), arrow()]))).toEqual([0]);
    expect(arrowsWithoutStep(make(['a'], [arrow()]))).toEqual([]);
  });

  it('knows that a frame without the arrow of its step shows all of them', () => {
    expect(arrowsWithoutStep(make(['a'], [arrow(5)]))).toEqual([]);
    expect(arrowsWithoutStep(make(['a', 'b'], [arrow(1), arrow(2), arrow(3)], [arrow(1)]))).toEqual([3]);
  });

  it('compares the number of players with the drawing', () => {
    const players = [{ type: 'player' }, { type: 'player' }, { type: 'player' }];
    expect(drawnPlayers(make(['a'], players))).toBe(3);
    expect(drawnPlayers({ ...make(['a'], players), players: '3' })).toBeNull();
    expect(drawnPlayers({ ...make(['a'], players), kind: 'throwin' })).toBeNull();
    expect(drawnPlayers(make(['a'], []))).toBeNull();
  });
});
