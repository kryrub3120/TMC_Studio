import { describe, expect, it } from 'vitest';
import { ballArt, ballSpin } from './ballArt';

const centre = (points: number[]) => {
  const n = points.length / 2;
  return [0, 1].map((axis) => points.filter((_, i) => i % 2 === axis).reduce((sum, v) => sum + v, 0) / n);
};
/** The patch closest to the middle of the ball. */
const front = (patches: number[][]) =>
  patches.map(centre).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];

describe('ballArt', () => {
  it('shows a patch in front with others around it, all inside the ball', () => {
    const { patches, seams } = ballArt();
    expect(patches.length).toBeGreaterThanOrEqual(6);
    expect(seams.length).toBeGreaterThan(5);
    expect(Math.hypot(...(front(patches) as [number, number]))).toBeLessThan(0.3);
    for (const points of [...patches, ...seams]) {
      for (let i = 0; i < points.length; i += 2) expect(Math.hypot(points[i], points[i + 1])).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it('rolls the front of the ball the way it goes', () => {
    const rest = front(ballArt().patches);
    const right = front(ballArt({ x: 1, y: 0, turn: 0.3 }).patches);
    const down = front(ballArt({ x: 0, y: 1, turn: 0.3 }).patches);
    expect(right[0]).toBeGreaterThan(rest[0] + 0.2);
    expect(down[1]).toBeGreaterThan(rest[1] + 0.2);
  });
});

describe('ballSpin', () => {
  const from = { x: 100, y: 100 };
  const to = { x: 400, y: 100 };

  it('rests at both ends of a pass and turns in between', () => {
    expect(ballSpin(from, to, from)).toBeNull();
    expect(ballSpin(from, to, to)).toBeNull();
    expect(ballSpin(from, to, { x: 175, y: 100 })).toEqual({ x: 1, y: 0, turn: Math.PI });
  });

  it('comes to rest smoothly: just before the end the ball is a whole number of turns round', () => {
    const spin = ballSpin(from, to, { x: 399.999, y: 100 })!;
    const turns = spin.turn / (2 * Math.PI);
    expect(Math.abs(turns - Math.round(turns))).toBeLessThan(0.001);
  });

  it('does not turn a ball that hardly moves', () => {
    expect(ballSpin(from, { x: 110, y: 100 }, { x: 105, y: 100 })).toBeNull();
  });
});
