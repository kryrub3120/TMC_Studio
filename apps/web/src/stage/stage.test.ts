import { describe, expect, it } from 'vitest';
import { createDocument, DEFAULT_PITCH_SETTINGS, getPitchDimensions, type BoardElement } from '@tmc/core';
import { bodyOutline } from './bodyOutline';
import { buildShow, turnShow } from './buildShow';
import { bestTilt, createCamera, DEFAULT_MARGIN, isTurned, MAX_TILT } from './camera';
import { shapeOf, videoFileName } from './exportVideo';
import { fillTall, frameOf, hullOf, wholeFrame } from './framing';
import { buildTimeline, INTRO_MS, moveDuration } from './timeline';

const pitch = { width: 1050, height: 680, padding: 40, gridSize: 10 };
const board = { x0: 0, y0: 0, x1: 1130, y1: 760 };
const player = (id: string, x: number, y: number) =>
  ({ id, type: 'player', team: 'home', position: { x, y } }) as BoardElement;

describe('the whole pitch', () => {
  it('keeps both goals in the picture of a single player', () => {
    const frame = wholeFrame([{ elements: [player('a', 300, 300)] }], pitch);
    expect(frame.x0).toBeLessThanOrEqual(pitch.padding);
    expect(frame.x1).toBeGreaterThanOrEqual(pitch.padding + pitch.width);
    expect(frame.y1).toBeGreaterThanOrEqual(pitch.padding + pitch.height);
  });

  it('keeps the pitch in the middle when someone stands on one side', () => {
    const frame = wholeFrame([{ elements: [player('a', 4, 300)] }], pitch);
    expect(frame.x0 + frame.x1).toBeCloseTo(2 * pitch.padding + pitch.width);
    expect(frame.y0 + frame.y1).toBeCloseTo(2 * pitch.padding + pitch.height);
  });

  it('grows for a player standing beyond it', () => {
    expect(wholeFrame([{ elements: [player('a', 4, 300)] }], pitch).x0).toBeLessThan(0);
  });
});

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

describe('room for captions', () => {
  it.each([['phone', 390, 844], ['desktop', 1440, 900]])('stays free under a standing pitch (%s)', (_, width, height) => {
    const frame = { x0: 0, y0: 0, x1: 760, y1: 1130 };
    const margin = { ...DEFAULT_MARGIN, bottom: 120 };
    const camera = createCamera({ frame, width, height, tilt: bestTilt(frame, width, height, false, margin), turned: false, margin });
    expect(camera.project(380, 1130).y).toBeLessThanOrEqual(height - 119);
  });
});

describe('triangle players', () => {
  it.each([[0, 0, 1], [90, 1, 0], [180, 0, -1], [270, -1, 0]])('facing %i° puts the apex in front', (facing, right, away) => {
    const { look } = createCamera({ frame: board, width: 1194, height: 834, tilt: 0.8 });
    const [apex] = bodyOutline('triangle', facing, look)!;
    expect(apex[0]).toBeCloseTo(right * 1.11, 5);
    expect(apex[1]).toBeCloseTo(away * 1.11, 5);
  });

  it('turns with the camera behind the goal, and other shapes do not turn', () => {
    const { look } = createCamera({ frame: board, width: 390, height: 844, tilt: 0.8, turned: true });
    const front = look(1, 0);
    const [apex] = bodyOutline('triangle', 90, look)!;
    expect(apex[0]).toBeCloseTo(front.right * 1.11, 5);
    expect(apex[1]).toBeCloseTo(front.away * 1.11, 5);
    expect(bodyOutline('square', 90, look)).toEqual(bodyOutline('square', 0, look));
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

  it('keeps both touchlines for a compact match but crops a narrow passing drill', () => {
    const empty = frameOf([], pitch);
    const compact = frameOf([{ elements: [player('a', 100, 215), player('b', 1030, 545)] }], pitch);
    expect(compact).toEqual(empty);
    const drill = frameOf([{ elements: [player('a', 100, 340), player('b', 1030, 390)] }], pitch);
    expect(drill.y1 - drill.y0).toBeLessThan(300);
  });

  it('includes the places of every step and an empty document', () => {
    const steps = [{ elements: [player('a', 500, 300)] }, { elements: [player('a', 900, 300)] }];
    expect(frameOf(steps, pitch).x1).toBeGreaterThan(900);
    expect(frameOf([{ elements: [] }], pitch).x1).toBeGreaterThan(1000);
  });

  it('shows more of a standing pitch on a tall screen instead of empty grass', () => {
    const standing = { width: 680, height: 1050, padding: 40, gridSize: 10 };
    const frame = { x0: 0, y0: 100, x1: 760, y1: 500 };
    const tall = fillTall(frame, standing, 834, 1194);
    expect(tall.y1 - tall.y0).toBeGreaterThan(900);
    expect(tall.y0).toBeGreaterThanOrEqual(0);
    expect(tall.y1).toBeLessThanOrEqual(1130);
    expect(fillTall(frame, standing, 1194, 834)).toEqual(frame);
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

  it('gives a long turn on the spot more time', () => {
    const still = [{ elements: [player('a', 0, 0)], emphasized: false }, { elements: [player('a', 0, 0)], emphasized: false }];
    const turning = [still[0], { ...still[1], elements: [{ ...player('a', 0, 0), turnPath: [-360] } as BoardElement] }];
    expect(buildTimeline(turning, 0.8).duration).toBeGreaterThan(buildTimeline(still, 0.8).duration);
  });

  it('keeps exactly the time chosen by the coach', () => {
    const far = [player('a', 0, 0)], away = [player('a', 1000, 600)];
    for (const seconds of [0.6, 1, 1.5, 2, 4]) expect(moveDuration(far, away, seconds)).toBe(seconds * 1000);
    // "Auto" gives a long run more time than a short one.
    expect(moveDuration(far, away, 0.8)).toBeGreaterThan(moveDuration(far, [player('a', 40, 0)], 0.8));
  });

  it('works for a single step', () => {
    const { at, duration } = buildTimeline(steps.slice(0, 1), 0.8);
    expect(at(duration)).toMatchObject({ index: 0, progress: 0 });
  });
});

describe('shapeOf', () => {
  it.each([
    ['portrait', 'full', 'tall'],
    ['landscape', 'full', 'wide'],
    ['portrait', 'half', 'square'],
    ['landscape', 'half', 'square'],
    // A penalty area with the goal at the top lies wide, with the goal at the side it stands.
    ['portrait', 'penalty-area', 'wide'],
    ['landscape', 'penalty-area', 'tall'],
  ] as const)('a %s %s board is filmed %s', (orientation, view, shape) => {
    expect(shapeOf(getPitchDimensions(orientation, view))).toBe(shape);
  });
});

describe('videoFileName', () => {
  it('makes a name that every system accepts', () => {
    expect(videoFileName('Rondo 4/1: "kąt"', 'mp4')).toBe('Rondo 4 1 kąt.mp4');
    expect(videoFileName('  ', 'webm')).toBe('TMC Studio.webm');
  });
});

describe('buildShow', () => {
  it.each([['landscape', 'half'], ['portrait', 'half'], ['portrait', 'full'], ['landscape', 'penalty-area']] as const)(
    'takes the size of the %s %s board', (orientation, view) => {
      const document = createDocument('Test');
      document.pitchSettings = { ...DEFAULT_PITCH_SETTINGS, orientation, view };
      document.captionStyle = { align: 'center', color: '#ffd60a' };
      const show = buildShow({
        document, currentStepIndex: 0, elements: [], hiddenIds: new Set(), stepDuration: 0.8, mark: true,
        layers: { homePlayers: true, awayPlayers: true, ball: true, arrows: true, zones: true, labels: true },
      });
      expect(show.pitchConfig).toMatchObject(getPitchDimensions(orientation, view));
      expect(show.captionStyle).toEqual({ align: 'center', color: '#ffd60a' });
    });
});

describe('turnShow', () => {
  const show = buildShow({
    document: createDocument('Test'), currentStepIndex: 0,
    elements: [{ id: 'p', type: 'player', team: 'home', position: { x: 140, y: 380 } } as BoardElement],
    layers: { homePlayers: true, awayPlayers: true, ball: true, arrows: true, zones: true, labels: true },
    hiddenIds: new Set(), stepDuration: 1, mark: true,
  });

  it('turns the pitch and what is on it, and leaves the show of the board alone', () => {
    const turned = turnShow(show, 'portrait');
    expect(turned.pitchConfig).toEqual(getPitchDimensions('portrait', 'full'));
    // The left end of the pitch goes to the top.
    expect(turned.steps[0].elements[0]).toMatchObject({ position: { x: 380, y: 140 } });
    expect(show.steps[0].elements[0]).toMatchObject({ position: { x: 140, y: 380 } });
  });

  it('changes nothing for the orientation of the board', () => {
    expect(turnShow(show, 'landscape')).toBe(show);
  });
});

describe('own time of a step', () => {
  const step = (moveSeconds?: number) => ({ elements: [], emphasized: false, moveSeconds });

  it('lasts that long, and the other moves keep the common time', () => {
    const common = buildTimeline([step(), step(), step()], 1);
    const timed = buildTimeline([step(), step(3), step()], 1);
    expect(timed.duration - common.duration).toBe(2000);
    expect(timed.restAt(1) - common.restAt(1)).toBe(2000);
  });

  it('is set on the step the move leads into', () => {
    // Nothing moves into the first step, so its value changes nothing.
    expect(buildTimeline([step(3), step()], 1).duration).toBe(buildTimeline([step(), step()], 1).duration);
  });
});
