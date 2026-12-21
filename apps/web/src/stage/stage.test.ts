import { describe, expect, it } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { bestTilt, createCamera, isTurned, MAX_TILT } from './camera';
import { videoFileName } from './exportVideo';
import { frameOf, hullOf } from './framing';
import { buildTimeline, INTRO_MS } from './timeline';

const pitch = { width: 1050, height: 680, padding: 40, gridSize: 10 };
const board = { x0: 0, y0: 0, x1: 1130, y1: 760 };
const player = (id: string, x: number, y: number) =>
  ({ id, type: 'player', team: 'home', position: { x, y } }) as BoardElement;

describe('camera', () => {
  it.each([
    ['landscape', 1194, 834],
    ['portrait', 390, 844],
  ])('draws the ground rows where it puts the players (%s)', (_, width, height) => {
    const camera = createCamera({ frame: board, width, height, tilt: 0.8 });
    for (const [x, y] of [[100, 100], [565, 380], [1000, 700]]) {
      const at = camera.project(x, y);
      const row = camera.row(at.y)!;
      expect(row.along).toBeCloseTo(camera.turned ? x : y, 4);
      expect(row.scale).toBeCloseTo(at.scale, 6);
      expect(camera.rowStart(row.scale) + (camera.turned ? y : x) * row.scale).toBeCloseTo(at.x, 4);
    }
  });

  it('keeps the whole frame on the screen at every tilt', () => {
    for (const tilt of [0, 0.5, MAX_TILT]) {
      const camera = createCamera({ frame: board, width: 1194, height: 834, tilt });
      for (const [x, y] of [[0, 0], [1130, 0], [0, 760], [1130, 760]]) {
        const at = camera.project(x, y);
        expect(at.x).toBeGreaterThanOrEqual(0);
        expect(at.x).toBeLessThanOrEqual(1194);
        expect(at.y).toBeGreaterThanOrEqual(0);
        expect(at.y).toBeLessThanOrEqual(834);
      }
    }
  });

  it('shows the far end smaller and lifts the ball up', () => {
    const camera = createCamera({ frame: board, width: 1194, height: 834, tilt: 0.8 });
    expect(camera.project(565, 50).scale).toBeLessThan(camera.project(565, 700).scale);
    expect(camera.project(565, 380, 50).y).toBeLessThan(camera.project(565, 380).y);
  });

  it('looks from behind the goal only when a wide pitch is on a tall screen', () => {
    expect(isTurned(board, 390, 844)).toBe(true);
    expect(isTurned(board, 1194, 834)).toBe(false);
    expect(isTurned({ x0: 0, y0: 0, x1: 760, y1: 1130 }, 390, 844)).toBe(false);
    expect(bestTilt(board, 390, 844)).toBeGreaterThan(0.5);
  });
});

describe('framing', () => {
  it('shows the whole board for a match and only the exercise for a rondo', () => {
    const match = [{ elements: [player('a', 80, 80), player('b', 1040, 700)] }];
    expect(frameOf(match, pitch).x1 - frameOf(match, pitch).x0).toBeGreaterThan(1050);
    const rondo = frameOf([{ elements: [player('a', 465, 260), player('b', 665, 460)] }], pitch);
    expect(rondo.x1 - rondo.x0).toBeLessThan(350);
    expect(rondo.x0).toBeLessThan(465);
  });

  it('includes the places of every step and an empty document', () => {
    const steps = [{ elements: [player('a', 500, 300)] }, { elements: [player('a', 900, 300)] }];
    expect(frameOf(steps, pitch).x1).toBeGreaterThan(900);
    expect(frameOf([{ elements: [] }], pitch).x1).toBeGreaterThan(1000);
  });

  it('leaves out of the outline the players inside it', () => {
    const corners = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    const hull = hullOf([...corners, { x: 50, y: 50 }]);
    expect(hull).toHaveLength(4);
    expect(hull).toEqual(expect.arrayContaining(corners));
  });
});

describe('timeline', () => {
  const steps = [
    { elements: [player('a', 0, 0)], emphasized: false },
    { elements: [player('a', 300, 0)], emphasized: true },
    { elements: [player('a', 300, 0)], emphasized: false },
  ];

  it('goes through every step in order and ends still on the last one', () => {
    const timeline = buildTimeline(steps, 0.8);
    expect(timeline.at(0)).toMatchObject({ index: 0, progress: 0 });
    expect(timeline.at(timeline.duration)).toMatchObject({ index: 2, progress: 0, ending: 1, emphasis: 1 });
    let before = 0;
    for (let ms = 0; ms <= timeline.duration; ms += 16) {
      const { index, progress } = timeline.at(ms);
      expect(index + progress).toBeGreaterThanOrEqual(before - 1e-9);
      before = index + progress;
    }
  });

  it('waits for the camera, and follows the chosen speed', () => {
    expect(buildTimeline(steps, 0.8).at(INTRO_MS).progress).toBe(0);
    expect(buildTimeline(steps, 1.2).duration).toBeGreaterThan(buildTimeline(steps, 0.6).duration);
  });

  it('works for a single step', () => {
    const { at, duration } = buildTimeline(steps.slice(0, 1), 0.8);
    expect(at(duration)).toMatchObject({ index: 0, progress: 0 });
  });
});

describe('videoFileName', () => {
  it('makes a name that every system accepts', () => {
    expect(videoFileName('Rondo 4/1: "kąt"', 'mp4')).toBe('Rondo 4 1 kąt.mp4');
    expect(videoFileName('  ', 'webm')).toBe('TMC Studio.webm');
  });
});
