import { describe, expect, it } from 'vitest';
import { validateBoardDocument } from './validation.js';
import { MAX_MOTION_POINTS, motionPathFromTrail, positionAlongPath } from './motionPath.js';

const from = { x: 0, y: 0 };
const to = { x: 100, y: 0 };

describe('positionAlongPath', () => {
  it('is a straight line without a path', () => {
    expect(positionAlongPath(from, undefined, to, 0.25)).toEqual({ x: 25, y: 0 });
    expect(positionAlongPath(from, [], to, 1)).toEqual(to);
  });

  it('moves at an even pace along the bends', () => {
    const via = [{ x: 0, y: 100 }, { x: 100, y: 100 }];
    expect(positionAlongPath(from, via, to, 0)).toEqual(from);
    expect(positionAlongPath(from, via, to, 0.5)).toEqual({ x: 50, y: 100 });
    expect(positionAlongPath(from, via, to, 1)).toEqual(to);
  });

  it('survives repeated points and a run that ends where it began', () => {
    expect(positionAlongPath(from, [from, from], from, 0.5)).toEqual(from);
    expect(positionAlongPath(from, [{ x: 10, y: 0 }, { x: 10, y: 0 }], from, 0.5)).toEqual({ x: 10, y: 0 });
  });
});

describe('motionPathFromTrail', () => {
  it('drops the trail of a nearly straight drag', () => {
    expect(motionPathFromTrail(from, [{ x: 50, y: 4 }], to)).toBeUndefined();
    expect(motionPathFromTrail(from, [], to)).toBeUndefined();
  });

  it('keeps the bend of a curved run', () => {
    const trail = Array.from({ length: 80 }, (_, i) => ({ x: i * 1.25, y: Math.sin((i / 80) * Math.PI) * 60 }));
    const path = motionPathFromTrail(from, trail, to)!;
    expect(path).toHaveLength(MAX_MOTION_POINTS);
    expect(Math.max(...path.map((p) => p.y))).toBeGreaterThan(50);
  });

  it('keeps a run that overshoots and comes back on the same line', () => {
    expect(motionPathFromTrail(from, [{ x: 200, y: 0 }], to)).toBeDefined();
  });

  it('ignores broken points', () => {
    expect(motionPathFromTrail(from, [{ x: NaN, y: 1 }], to)).toBeUndefined();
  });
});

describe('documents with motion paths', () => {
  const doc = (motionPath: unknown) => ({
    version: '1', name: 'x', pitchConfig: { width: 1, height: 1 },
    steps: [{ id: 's', elements: [{ id: 'p', type: 'player', position: from, motionPath }] }],
  });

  it('accepts a path and rejects broken points before a cloud save', () => {
    expect(validateBoardDocument(doc([{ x: 1, y: 2 }])).ok).toBe(true);
    expect(validateBoardDocument(doc(undefined)).ok).toBe(true);
    expect(validateBoardDocument(doc([{ x: NaN, y: 2 }])).ok).toBe(false);
    expect(validateBoardDocument(doc('bad')).ok).toBe(false);
  });
});
