import { describe, expect, it } from 'vitest';
import { createArrow, type ArrowElement, type BoardElement, type Position } from '@tmc/core';
import { arrowColor, arrowShape } from './arrowShape';

const GRASS = '#2d8a3e';
const arrow = (change: Partial<ArrowElement> = {}): ArrowElement => ({
  ...createArrow({ x: 100, y: 100 }, change.arrowType),
  startPoint: { x: 100, y: 100 },
  endPoint: { x: 400, y: 100 },
  ...change,
});
const player = (x: number, y: number) => ({ id: `${x}`, type: 'player', team: 'home', position: { x, y } }) as BoardElement;
const right = (parts: Position[][]) => Math.max(...parts.flat().map((p) => p.x));
const left = (parts: Position[][]) => Math.min(...parts.flat().map((p) => p.x));
const area = (points: Position[]) => points.reduce((sum, p, i) => {
  const q = points[(i + 1) % points.length];
  return sum + p.x * q.y - q.x * p.y;
}, 0);

describe('arrows of the 2.5D show', () => {
  it('keeps the tip in front of the player it points at', () => {
    expect(right(arrowShape(arrow(), [], GRASS)!.parts)).toBeCloseTo(400);
    const { parts } = arrowShape(arrow(), [player(100, 100), player(400, 100)], GRASS)!;
    expect(right(parts)).toBeLessThanOrEqual(400 - 18);
    expect(left(parts)).toBeGreaterThanOrEqual(100 + 18);
  });

  it('still shows a short arrow between two players', () => {
    const { parts } = arrowShape(arrow({ endPoint: { x: 140, y: 100 } }), [player(100, 100), player(140, 100)], GRASS)!;
    expect(right(parts) - left(parts)).toBeCloseTo(40);
  });

  it('brightens the standard colours on grass only and keeps the colour of the coach', () => {
    expect(arrowColor(arrow(), GRASS)).toBe('#ffffff');
    expect(arrowColor(arrow(), '#ffffff')).toBe('#1a1a1a');
    expect(arrowColor(arrow({ color: '#00ff00' }), GRASS)).toBe('#00ff00');
  });

  it('dashes a run, waves a dribble and follows a bend', () => {
    expect(arrowShape(arrow({ arrowType: 'pass' }), [], GRASS)!.parts).toHaveLength(2);
    expect(arrowShape(arrow({ arrowType: 'run' }), [], GRASS)!.parts.length).toBeGreaterThan(5);
    const height = (change: Partial<ArrowElement>) => Math.max(...arrowShape(arrow(change), [], GRASS)!.parts[0].map((p) => p.y));
    expect(height({ arrowType: 'dribble' })).toBeGreaterThan(height({ arrowType: 'pass' }) + 5);
    expect(height({ curveControl: { x: 250, y: 300 } })).toBeGreaterThan(190);
  });

  it.each(['pass', 'run', 'shoot', 'dribble'] as const)('turns every part of a %s the same way, with any heads', (arrowType) => {
    for (const startHead of ['none', 'arrow', 'bar', 'dot'] as const) {
      for (const endPoint of [{ x: 400, y: 100 }, { x: 20, y: 300 }]) {
        const { parts } = arrowShape(arrow({ arrowType, startHead, endHead: 'arrow', endPoint }), [], GRASS)!;
        for (const part of parts) expect(area(part)).toBeGreaterThan(0);
      }
    }
  });

  it('shows the number only when the coach wants it, and nothing for an arrow without length', () => {
    expect(arrowShape(arrow({ number: 3 }), [], GRASS)!.badge).toBeUndefined();
    expect(arrowShape(arrow({ number: 3, showNumber: true }), [], GRASS)!.badge).toEqual({ at: { x: 250, y: 100 }, label: '3' });
    expect(arrowShape(arrow({ endPoint: { x: 100, y: 100 } }), [], GRASS)).toBeNull();
  });
});
