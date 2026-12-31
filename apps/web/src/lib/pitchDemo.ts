/**
 * The move on the home page pitch, and the same move as a TMC Studio board, so
 * "open the full board" shows exactly what the visitor arranged. Places are in
 * the units of the small pitch (680 x 540, attacking up).
 */
import {
  createDocument,
  DEFAULT_PITCH_SETTINGS,
  getPitchDimensions,
  type BoardDocument,
  type BoardElement,
} from '@tmc/core';

export type Point = [number, number];
export type DemoId = keyof typeof START;

export const START = {
  h6: [340, 470], h10: [430, 400], h7: [560, 330], h9: [350, 250], h11: [150, 215], h8: [235, 360],
  a4: [390, 205], a5: [290, 195], a3: [505, 235], a2: [185, 175], a8: [385, 330], a6: [290, 310], g1: [340, 72],
} satisfies Record<string, Point>;

/** Where the seven runs to when the visitor has not moved it. */
export const DEFAULT_TARGET: Point = [568, 158];

export const clampTarget = ([x, y]: Point): Point => [
  Math.round(Math.max(30, Math.min(650, x))),
  Math.round(Math.max(60, Math.min(500, y))),
];

/** The bend of the run, a little outside the straight line. */
export const runBend = (from: Point, to: Point): Point => [(from[0] + to[0]) / 2 + 34, (from[1] + to[1]) / 2];

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
const part = (t: number) => Math.max(0, Math.min(1, t));

export const DEMO_END = 4.4;

export interface Frame {
  players: Record<DemoId, Point>;
  ball: Point;
  /** 0..1, the "goal" word. */
  goal: number;
}

/** The pitch `seconds` after the start. */
export function frameAt(seconds: number, target: Point): Frame {
  const run = ease(part((seconds - 0.7) / 1.5));
  const cross = ease(part((seconds - 2.4) / 0.9));
  const shot = ease(part((seconds - 3.3) / 0.55));
  const bend = runBend(START.h7, target);
  const along = (a: number, b: number): number => ease(part((seconds - a) / b));
  const players: Record<DemoId, Point> = {
    ...START,
    h7: mix(mix(START.h7, bend, run), mix(bend, target, run), run),
    a3: mix(START.a3, [target[0] - 62, target[1] + 34], run * 0.75),
    h9: mix(START.h9, [318, 150], along(1.5, 1.7)),
    h11: mix(START.h11, [215, 130], along(1.2, 2)),
    a4: mix(START.a4, [362, 176], along(1.6, 1.6)),
    a5: mix(START.a5, [285, 150], along(1.6, 1.6)),
    a2: mix(START.a2, [205, 165], run),
    h10: mix(START.h10, [440, 300], run),
    g1: mix(START.g1, [365, 74], cross),
    h6: mix(START.h6, [340, 410], run),
  };
  const atSeven: Point = [target[0], target[1] - 18];
  const ball: Point = seconds < 0.7
    ? mix([352, 452], [432, 382], ease(part(seconds / 0.55)))
    : seconds < 2.4 ? mix([432, 382], atSeven, ease(part((seconds - 1) / 1.3)))
    : seconds < 3.3 ? mix(atSeven, [318, 136], cross)
    : mix([318, 136], [322, 24], shot);
  return { players, ball, goal: seconds > 3.8 ? part((seconds - 3.8) * 5) : 0 };
}

export interface DemoNames {
  name: string;
  pass: string;
  run: string;
  cross: string;
  goal: string;
}

/** Times of the finished moments of the move; each becomes one step. */
const KEYS = [0, 0.7, 2.4, 3.3, DEMO_END];

const TEAMS = { h: 'home', a: 'away', g: 'away' } as const;

/** The small pitch's place on a standing half pitch of the editor (10 units = 1 m). */
const onBoard = ([x, y]: Point) => ({
  x: Math.round(40 + Math.max(0, Math.min(680, ((x - 8) / 664) * 680))),
  y: Math.round(40 + (y - 40)),
});

export function demoBoard(target: Point, names: DemoNames): BoardDocument {
  const empty = createDocument(names.name, getPitchDimensions('portrait', 'half'));
  const titles = [names.name, names.pass, names.run, names.cross, names.goal];
  const bend = runBend(START.h7, target);
  return {
    ...empty,
    pitchSettings: { ...DEFAULT_PITCH_SETTINGS, orientation: 'portrait', view: 'half' },
    playerOrientationSettings: { enabled: true, showArms: true, showVision: false, followBall: true, zoomThreshold: 40 },
    steps: KEYS.map((seconds, index) => {
      const frame = frameAt(seconds, target);
      const players = (Object.keys(START) as DemoId[]).map((id): BoardElement => ({
        id,
        type: 'player',
        team: TEAMS[id[0] as keyof typeof TEAMS],
        number: Number(id.slice(1)),
        position: onBoard(frame.players[id]),
        isGoalkeeper: id === 'g1',
        ...(id === 'h7' && index === 2 ? { motionPath: [onBoard(mix(mix(START.h7, bend, 0.5), mix(bend, target, 0.5), 0.5))] } : {}),
      }));
      return {
        id: `demo-${index}`,
        name: titles[index],
        duration: 1,
        elements: [...players, { id: 'ball', type: 'ball', position: onBoard(frame.ball) }],
      };
    }),
  };
}

/** `/import/demo/568-158`: the board address that carries the arranged move. */
export const demoPath = (target: Point, language: string): string =>
  `/import/demo/${target[0]}-${target[1]}?lang=${language}`;
