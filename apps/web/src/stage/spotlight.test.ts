import { describe, expect, it } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { elementMotion } from '../hooks/useAnimationInterpolation';
import { dimAround, dimmings } from './spotlight';
import { buildTimeline, INTRO_MS } from './timeline';

const area = (id: string, x: number, spotlight = true) =>
  ({ id, type: 'zone', shape: 'rect', position: { x, y: 0 }, width: 100, height: 50, fillColor: '#ffffff', opacity: 0.1, spotlight }) as BoardElement;
const player = (x: number) => ({ id: 'p', type: 'player', team: 'home', position: { x, y: 100 } }) as BoardElement;
const bubble = (kind: string) =>
  ({ id: 'b', type: 'text', bubble: kind, anchorId: 'p', content: 'Pozycja', fontSize: 18, position: { x: 130, y: 40 } }) as BoardElement;

describe('bright areas', () => {
  it('only marked zones and details make the rest dark', () => {
    expect(dimmings([area('a', 0, false), player(0), bubble('speech')], null, 0, 1, 0)).toEqual([]);
    const [dimmed] = dimmings([area('a', 0), player(200), bubble('detail')], null, 0, 1, 0);
    expect(dimmed.areas).toHaveLength(2);
    expect(dimmed.areas[0]).toContainEqual({ x: 100, y: 50 });
    expect(Math.max(...dimmed.areas[1].map((p) => p.x))).toBeGreaterThan(218);
  });

  it('one that is in both steps moves and never blinks', () => {
    const passes = dimmings([area('a', 0)], [area('a', 200)], 0.5, 0, 0);
    expect(passes.map((p) => p.strength)).toEqual([0.5, 0.5]);
    for (const { areas } of passes) expect(areas[0][0]).toEqual({ x: 100, y: 0 });
    expect(dimmings([area('a', 0)], [], 0.5, 0, 0)).toEqual([]);
  });

  it('follows the player of a detail', () => {
    const [{ areas: [seen] }] = dimmings([player(0), bubble('detail')], [player(100)], 0.5, 1, 0);
    const middle = seen.reduce((sum, p) => sum + p.x, 0) / seen.length;
    expect(middle).toBeCloseTo(50, 0);
  });

  it('cuts every area out on its own, so overlapping ones stay bright', () => {
    const calls: string[] = [];
    const pen = new Proxy({}, { get: (_, name) => (...args: unknown[]) => calls.push([name, ...args].join(' ')), set: () => true });
    dimAround(pen as never, [[{ x: 0, y: 0 }], [{ x: 5, y: 5 }]], { x: 0, y: 0, width: 10, height: 10 }, 1);
    expect(calls.filter((c) => c === 'clip evenodd')).toHaveLength(2);
    expect(calls.filter((c) => c.startsWith('fillRect'))).toHaveLength(1);
  });
});

describe('bubbles in the show', () => {
  it('go with the running player and disappear with their step', () => {
    const motion = elementMotion(bubble('speech'), [player(0), bubble('speech')], [player(100)]);
    expect(motion(0)).toEqual({ x: 0, y: 0, opacity: 1 });
    expect(motion(0.3)).toMatchObject({ x: 30, y: 0, opacity: 0.5 });
    expect(motion(1).opacity).toBe(0);
    const arriving = elementMotion(bubble('speech'), [player(0)], [player(100), bubble('speech')]);
    expect(arriving(0.5)).toMatchObject({ x: -50, opacity: 0 });
    expect(arriving(1)).toEqual({ x: 0, y: 0, opacity: 1 });
  });

  it('a step waits until its texts can be read', () => {
    const at = (letters?: number) => buildTimeline([{ elements: [], emphasized: true, letters }, { elements: [], emphasized: false }], 0.8);
    expect(at(80).restAt(0)).toBeGreaterThan(at().restAt(0) + 2000);
    expect(at().restAt(0)).toBe(INTRO_MS + 1000);
    expect(at().at(at().restAt(0))).toMatchObject({ index: 0, time: 0, emphasis: 1 });
    expect(at().restAt(1)).toBe(at().duration);
  });
});
