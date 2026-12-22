import { describe, expect, it } from 'vitest';
import { validateBoardDocument } from './validation.js';
import { bendRun, MAX_MOTION_POINTS, motionPathFromTrail, moveTrail, positionAlongPath, runHandles } from './motionPath.js';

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
    expect(path.length).toBeLessThanOrEqual(MAX_MOTION_POINTS);
    expect(Math.max(...path.map((p) => p.y))).toBeGreaterThan(50);
  });

  it('keeps a run that overshoots and comes back on the same line', () => {
    expect(motionPathFromTrail(from, [{ x: 200, y: 0 }], to)).toBeDefined();
  });

  /** A finger that goes through the corners, reporting a point every few pixels. */
  const finger = (...corners: { x: number; y: number }[]) =>
    corners.slice(1).flatMap((corner, i) => Array.from({ length: 30 }, (_, n) => ({
      x: corners[i].x + ((corner.x - corners[i].x) * (n + 1)) / 30,
      y: corners[i].y + ((corner.y - corners[i].y) * (n + 1)) / 30,
    })));
  const nearest = (path: { x: number; y: number }[], p: { x: number; y: number }) =>
    Math.min(...path.map((q) => Math.hypot(q.x - p.x, q.y - p.y)));

  it('keeps every corner of a zigzag', () => {
    const corners = [{ x: 60, y: 40 }, { x: 120, y: -40 }, { x: 180, y: 40 }, { x: 240, y: -40 }];
    const end = { x: 300, y: 0 };
    const path = motionPathFromTrail(from, finger(from, ...corners, end), end)!;
    for (const corner of corners) expect(nearest(path, corner)).toBeLessThan(5);
  });

  it('keeps a gentle bend and a run that first goes straight and then to the side', () => {
    const gentle = Array.from({ length: 60 }, (_, i) => ({ x: i * 5, y: Math.sin((i / 60) * Math.PI) * 18 }));
    expect(motionPathFromTrail(from, gentle, { x: 300, y: 0 })).toBeDefined();
    const path = motionPathFromTrail(from, finger(from, { x: 200, y: 0 }, { x: 260, y: 60 }), { x: 260, y: 60 })!;
    expect(nearest(path, { x: 200, y: 0 })).toBeLessThan(5);
  });

  it('a trembling hand still draws a straight run', () => {
    const shaky = Array.from({ length: 60 }, (_, i) => ({ x: i * 5, y: i % 2 ? 3 : -3 }));
    expect(motionPathFromTrail(from, shaky, { x: 300, y: 0 })).toBeUndefined();
  });

  it('never stores more points than allowed', () => {
    const wild = Array.from({ length: 400 }, (_, i) => ({ x: i, y: Math.sin(i / 3) * 40 }));
    expect(motionPathFromTrail(from, wild, { x: 400, y: 0 })!.length).toBeLessThanOrEqual(MAX_MOTION_POINTS);
  });

  it('ignores broken points', () => {
    expect(motionPathFromTrail(from, [{ x: NaN, y: 1 }], to)).toBeUndefined();
  });
});

describe('moveTrail', () => {
  it('keeps the drawing and moves its ends', () => {
    const moved = moveTrail([{ x: 150, y: 50 }, { x: 200, y: 0 }], { x: 100, y: 0 }, from, { x: 210, y: 0 });
    expect(moved[moved.length - 1]).toEqual({ x: 210, y: 0 });
    expect(moved[0].y).toBe(50);
    expect(moved[0].x).toBeLessThan(150);
  });
});

describe('handles of a run', () => {
  const end = { x: 200, y: 0 };

  it('a straight run has one in the middle, and dragging it makes an arc', () => {
    const handles = runHandles([from, end]);
    expect(handles).toEqual([{ position: { x: 100, y: 0 }, between: true }]);
    const path = bendRun([from, end], 0, { x: 100, y: 60 })!;
    expect(Math.max(...path.map((p) => p.y))).toBeCloseTo(60, 0);
    // An arc, not a roof: half way to the bend it is already higher than half.
    expect(positionAlongPath(from, path, end, 0.2).y).toBeGreaterThan(30);
  });

  it('a corner has its own handle and keeps straight legs', () => {
    const run = [from, { x: 100, y: 100 }, end];
    const handles = runHandles(run);
    expect(handles.map((h) => h.between)).toEqual([true, false, true]);
    expect(handles[1].position).toEqual({ x: 100, y: 100 });
    expect(bendRun(run, 1, { x: 100, y: 60 })).toEqual([{ x: 100, y: 60 }]);
  });

  it('dragging the bend back to the line makes the run straight', () => {
    const run = [from, ...bendRun([from, end], 0, { x: 100, y: 60 })!, end];
    const bend = runHandles(run).findIndex((h) => !h.between);
    expect(bendRun(run, bend, { x: 100, y: 0 })).toBeUndefined();
  });

  it('changing one bend leaves the rest of the run alone', () => {
    const run = [from, { x: 50, y: 50 }, { x: 100, y: 0 }, { x: 150, y: 50 }, end];
    const index = runHandles(run).findIndex((h) => h.position.x === 50);
    const path = bendRun(run, index, { x: 50, y: 90 })!;
    expect(path).toContainEqual({ x: 50, y: 90 });
    expect(path).toContainEqual({ x: 150, y: 50 });
  });

  it('a run too short to grab has no handles', () => {
    expect(runHandles([from, { x: 30, y: 0 }])).toEqual([]);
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
