/**
 * The move on the home page pitch, and the same move as a TMC Studio board, so
 * "open the full board" shows exactly what the visitor arranged. It is the
 * 1-4-2-4 build-up of the film below it (`attract` in scripts/landing/tactics.mjs),
 * played on to a goal. Moves are written in metres (from the left goal line,
 * across the pitch); every place handed out is in board units, 10 to a metre.
 */
import {
  createDocument,
  DEFAULT_PITCH_SETTINGS,
  DEFAULT_TEAM_SETTINGS,
  getPitchDimensions,
  type BoardDocument,
  type BoardElement,
} from '@tmc/core';

export type Point = [number, number];
export type DemoId = keyof typeof FIRST;

/** The part of the pitch that is seen at once; it moves to the right with the attack. */
export const VIEW = { width: 780, height: 620, x: 20, y: 70 } as const;
const VIEW_END = 350;

/** The colours of the films. */
export const LOOK = {
  grass: '#1f4a38', stripe: '#1b4232', light: '#facc15',
  home: '#f8fafc', homeInk: '#0b1220', homeKeeper: '#facc15',
  away: '#be123c', awayInk: '#ffffff', awayKeeper: '#7c3aed',
} as const;

const FIRST = {
  h1: [7, 34], h4: [11, 21], h5: [11, 47], h3: [20, 9], h2: [20, 61], h6: [25, 27], h8: [25, 41],
  h11: [53, 10], h9: [55, 28], h10: [55, 40], h7: [53, 60],
  o1: [101, 34], o9: [19, 30], o10: [19, 39], o7: [30, 15], o8: [31, 28.6], o6: [31, 39.4], o11: [30, 55],
  o2: [58, 13], o5: [59, 28.6], o4: [59, 39.4], o3: [58, 57],
} satisfies Record<string, Point>;
const IDS = Object.keys(FIRST) as DemoId[];

const px = ([d, w]: Point): Point => [Math.round(40 + d * 10), Math.round(40 + w * 10)];
export const START = Object.fromEntries(IDS.map((id) => [id, px(FIRST[id])])) as Record<DemoId, Point>;

/** The wide back four, joined by a line while it draws the press. */
export const FOUR: DemoId[] = ['h3', 'h4', 'h5', 'h2'];
/** The empty middle, as x, y, width, height. */
export const GAP = [350, 250, 240, 290] as const;

/** Where the ten drops to when the visitor has not moved it: the empty middle. */
export const DEFAULT_TARGET: Point = [478, 402];

export const clampTarget = ([x, y]: Point): Point => [
  Math.round(Math.max(400, Math.min(560, x))),
  Math.round(Math.max(200, Math.min(580, y))),
];

/** The seven has come to the ball with its marker; the run in behind: from, bend, to. */
const RUN_BEHIND: Point[] = [[56, 53], [62, 63.6], [71, 53.6]].map((place) => px(place as Point));

interface Move {
  /** Seconds of the start and the end. */
  time: [number, number];
  ball: Point;
  players: Partial<Record<DemoId, Point>>;
}

/** The ten drops by itself, over two moves, to where the visitor put it. */
const DROP: [number, number] = [2.1, 4.2];

/** Short to draw them in, the ten between the lines, the seven in behind, the nine into the box. */
function moves(target: Point): Move[] {
  const [d, w]: Point = [(target[0] - 40) / 10, (target[1] - 40) / 10];
  const wing = 51.8;
  // The keeper's pass goes between the pressing pairs, wherever the ten waits.
  const lane = (at: number) => 36.6 + (w - 36.6) * ((at - 8.8) / (d - 8.8));
  return [
    { time: [0.6, 1.6], ball: [12.4, 47.6], players: { h5: [11, 47.4], h1: [7, 36], o10: [15.4, 44.4], o9: [16, 31], o11: [23, 57], o6: [28, 44], o8: [28, 29], o7: [25, 17], h8: [25, 46.6], h2: [21, 61.6] } },
    { time: [2.1, 2.9], ball: [8.8, 36.6], players: { h1: [7.4, 36], o10: [13.8, 41], o9: [15, 30.6], o4: [57.4, 39], o5: [59, 29], h9: [56.6, 24.4], h6: [25, 25] } },
    { time: [3.4, 4.4], ball: [d - 1.2, w + 0.2], players: { o4: [Math.max(54, d + 4.5), 38], o10: [15, lane(15) + 3.5], o9: [15, lane(15) - 6], o6: [31, lane(31) + 6.5], o8: [31, lane(31) - 6.5] } },
    { time: [4.6, 5.5], ball: [54.6, 35], players: { h10: [53, 34.6], h11: [60, 12], h9: [61.4, 25], h7: [56, 53], o4: [60.4, 36], o5: [64, 29], o2: [63, 15], o3: [60, 54], o6: [42, 40], o8: [42, 31], h8: [36, 45], h6: [36, 25] } },
    { time: [5.7, 7.1], ball: [72.6, 54], players: { h7: [71, 53.6], o3: [67.2, 52.6], o4: [66, 39.6], o5: [69, 30], o2: [67, 18], h9: [70, 25], h11: [69, 13], h10: [57, 35], o1: [101, 35.4] } },
    { time: [7.2, 8.4], ball: [91.6, wing], players: { h7: [90, wing - 0.4], o3: [85.6, wing - 2.4], o4: [87, 39], o5: [91, 28], o2: [86, 20], h9: [87, 27.6], h11: [86, 15], h10: [73, 38], h8: [54, 45], h6: [52, 27], o6: [62, 42], o8: [60, 31], o1: [102.6, 37.4] } },
    { time: [8.5, 9.2], ball: [95.8, 34.4], players: { h7: [90.6, wing], h9: [94.4, 33.6], o3: [88, wing - 2.6], o4: [90.6, 38], o5: [97, 29.6], o2: [92, 20.6], h11: [94, 18], h10: [82, 38], o1: [103, 35.8] } },
    { time: [9.3, 9.8], ball: [106.4, 31.4], players: { h9: [96, 33.4], o1: [103.2, 34.8] } },
  ];
}

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
const part = (t: number) => Math.max(0, Math.min(1, t));

export const DEMO_END = 10.8;
/** The move with the run of the seven. */
const RUN = 4;

export interface Frame {
  players: Record<DemoId, Point>;
  ball: Point;
  /** The move being played: 0 before the first one, 8 for the goal. */
  step: number;
  /** The left edge of what is seen. */
  view: number;
  /** 0..1: the line of the back four, the empty middle, the "goal" word. */
  four: number;
  gap: number;
  goal: number;
}

/** The pitch `seconds` after the start. */
export function frameAt(seconds: number, target: Point): Frame {
  const players = { ...START, h10: mix(START.h10, target, ease(part((seconds - DROP[0]) / (DROP[1] - DROP[0])))) };
  let ball = px([8.6, 34.6]);
  let step = 0;
  const all = moves(target);
  all.forEach(({ time: [from, to], ball: ballTo, players: next }, index) => {
    if (seconds <= from) return;
    step = index + 1;
    const t = ease(part((seconds - from) / (to - from)));
    for (const [id, place] of Object.entries(next) as [DemoId, Point][]) {
      const end = px(place);
      if (id === 'h7' && index === RUN) {
        const [ready, bend, behind] = RUN_BEHIND;
        players.h7 = mix(mix(ready, bend, t), mix(bend, behind, t), t);
      } else players[id] = mix(players[id], end, t);
    }
    ball = mix(ball, px(ballTo), t);
  });
  const shown = (from: number, to: number) => part((seconds - from) * 3) * part((to - seconds) * 3);
  return {
    players, ball, step,
    view: VIEW.x + (VIEW_END - VIEW.x) * ease(part((seconds - 5.9) / 2.5)),
    four: shown(0.6, 2.3),
    gap: shown(2.1, 4.2),
    goal: part((seconds - 9.7) * 5),
  };
}

/** The words of the moves, in the order they are played. */
export const DEMO_WORDS = ['name', 'draw', 'gap', 'press', 'four', 'behind', 'box', 'cross', 'goal'] as const;
export type DemoNames = Record<(typeof DEMO_WORDS)[number], string>;

const point = ([x, y]: Point) => ({ x: Math.round(x), y: Math.round(y) });

export function demoBoard(target: Point, names: DemoNames): BoardDocument {
  const empty = createDocument(names.name, getPitchDimensions('landscape', 'full'));
  const [ready, bend, behind] = RUN_BEHIND;
  // Each finished move is one step of the board.
  const times = [0, ...moves(target).map(({ time }) => time[1])];
  return {
    ...empty,
    pitchSettings: { ...DEFAULT_PITCH_SETTINGS, orientation: 'landscape', view: 'full', theme: 'custom', primaryColor: LOOK.grass, stripeColor: LOOK.stripe, lineColor: 'rgba(255, 255, 255, 0.55)' },
    teamSettings: {
      ...DEFAULT_TEAM_SETTINGS,
      home: { ...DEFAULT_TEAM_SETTINGS.home, primaryColor: LOOK.home, secondaryColor: LOOK.homeInk, goalkeeperColor: LOOK.homeKeeper },
      away: { ...DEFAULT_TEAM_SETTINGS.away, primaryColor: LOOK.away, secondaryColor: LOOK.awayInk, goalkeeperColor: LOOK.awayKeeper },
    },
    playerOrientationSettings: { enabled: true, showArms: true, showVision: false, followBall: true, zoomThreshold: 40 },
    steps: times.map((seconds, index) => {
      const frame = frameAt(seconds, target);
      const players = IDS.map((id): BoardElement => ({
        id,
        type: 'player',
        team: id[0] === 'h' ? 'home' : 'away',
        number: Number(id.slice(1)),
        position: point(frame.players[id]),
        radius: 15,
        isGoalkeeper: id === 'h1' || id === 'o1',
        ...(id === 'h7' && index === RUN + 1 ? { motionPath: [point(mix(mix(ready, bend, 0.5), mix(bend, behind, 0.5), 0.5))] } : {}),
      }));
      const gap: BoardElement[] = index === 2 ? [{
        id: 'gap', type: 'zone', shape: 'rect', position: { x: GAP[0], y: GAP[1] }, width: GAP[2], height: GAP[3],
        fillColor: LOOK.light, opacity: 0.2, borderStyle: 'dashed', borderColor: LOOK.light, borderWidth: 2,
      }] : [];
      return {
        id: `demo-${index}`,
        name: names[DEMO_WORDS[index]],
        duration: 1,
        ...(index === 1 ? { outlines: FOUR.slice(1).map((id, i) => ({ players: [FOUR[i], id], color: LOOK.light })) } : {}),
        elements: [...gap, ...players, { id: 'ball', type: 'ball', position: point(frame.ball) }],
      };
    }),
  };
}

/** `/import/demo/478-402`: the board address that carries the arranged move. */
export const demoPath = (target: Point, language: string): string =>
  `/import/demo/${target[0]}-${target[1]}?lang=${language}`;
