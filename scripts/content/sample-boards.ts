/**
 * Diagrams of the SAMPLE drills (R-901…R-904, A-901…A-904), see content/samples/README.md.
 * They stand in for boards drawn in TMC Studio until the real drills exist.
 *
 *   node --experimental-strip-types scripts/content/sample-boards.ts
 *
 * writes content/samples/boards/{code}.json. Output is deterministic (fixed ids and dates).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_PITCH_SETTINGS,
  DEFAULT_PLAYER_DEFAULTS,
  DEFAULT_TEAM_SETTINGS,
  PLAIN_PITCH_LINES,
  getPitchDimensions,
  validateBoardDocument,
  type BoardDocument,
  type BoardElement,
  type PitchConfig,
  type PlayerOrientationSettings,
  type PitchSettings,
  type Team,
} from '@tmc/core';

const DATE = '2026-12-19T00:00:00.000Z';

type Point = readonly [number, number];
type StepSpec = { name: string; elements: BoardElement[] };

// isGoalkeeper is explicit: the editor otherwise paints every number 1 in goalkeeper colours.
const player = (id: string, team: Team, number: number, [x, y]: Point, extra: Partial<BoardElement> = {}): BoardElement =>
  // Defenders keep their arms but no vision cone, so the attackers' cones stay readable.
  ({ id, type: 'player', team, number, isGoalkeeper: false, ...(team === 'away' ? { showVision: false } : {}), position: { x, y }, ...extra }) as BoardElement;
const ball = (id: string, [x, y]: Point): BoardElement => ({ id, type: 'ball', position: { x, y } });
const cone = (id: string, [x, y]: Point): BoardElement => ({
  id, type: 'equipment', equipmentType: 'cone', variant: 'standard', rotation: 0, color: '#f97316', scale: 0.7, position: { x, y },
});
const square = (id: string, [x, y]: Point, width: number, height: number): BoardElement => ({
  id, type: 'zone', shape: 'rect', position: { x, y }, width, height,
  fillColor: '#ffffff', opacity: 0.08, borderStyle: 'dashed', borderColor: '#ffffff', borderWidth: 2,
});
const arrow = (
  id: string, arrowType: 'pass' | 'run' | 'shoot' | 'dribble', [x1, y1]: Point, [x2, y2]: Point, number: number, curve?: Point,
): BoardElement => ({
  id, type: 'arrow', arrowType, startPoint: { x: x1, y: y1 }, endPoint: { x: x2, y: y2 }, number, showNumber: true,
  ...(curve ? { curveControl: { x: curve[0], y: curve[1] } } : {}),
});

/** Arms and vision cones on, as coaches draw them in TMC Studio. */
const ORIENTATION: PlayerOrientationSettings = { enabled: true, showArms: true, showVision: true, zoomThreshold: 40 };

type Vector = { x: number; y: number };
const facing = (from: Vector, to: Vector) => (Math.round(Math.atan2(to.x - from.x, from.y - to.y) * 180 / Math.PI) + 360) % 360;
const near = (a: Vector, b: Vector, distance: number) => Math.hypot(a.x - b.x, a.y - b.y) <= distance;

/**
 * Body orientation per step: everyone watches the ball; the player on the ball faces the target
 * of his pass (the first pass arrow that starts at him in this or the next step). Run arrows turn
 * the runner towards where he is going.
 */
function orient(steps: StepSpec[]): StepSpec[] {
  return steps.map((step, index) => {
    const ball = step.elements.find((element) => element.type === 'ball')?.position;
    const arrows = [...step.elements, ...(steps[index + 1]?.elements ?? [])]
      .filter((element): element is Extract<BoardElement, { type: 'arrow' }> => element.type === 'arrow');
    return {
      ...step,
      elements: step.elements.map((element) => {
        if (element.type !== 'player' || element.isGoalkeeper) {
          return element.type === 'player' && ball ? { ...element, orientation: facing(element.position, ball) } : element;
        }
        const own = arrows.find((arrow) => arrow.arrowType !== 'pass' && near(arrow.startPoint, element.position, 20))
          ?? arrows.find((arrow) => arrow.arrowType === 'pass' && near(arrow.startPoint, element.position, 30));
        const target = own?.endPoint ?? ball;
        return target && !near(target, element.position, 5) ? { ...element, orientation: facing(element.position, target) } : element;
      }),
    };
  });
}

function shift(elements: BoardElement[], dx: number, dy: number): BoardElement[] {
  const move = (point: Vector) => ({ x: point.x + dx, y: point.y + dy });
  return elements.map((element): BoardElement => {
    if (element.type === 'arrow') {
      return { ...element, startPoint: move(element.startPoint), endPoint: move(element.endPoint), ...(element.curveControl ? { curveControl: move(element.curveControl) } : {}) };
    }
    return element.type === 'drawing' ? element : { ...element, position: move(element.position) };
  });
}

function board(code: string, name: string, pitchConfig: PitchConfig, pitchSettings: PitchSettings, specs: StepSpec[]): BoardDocument {
  // Rondos are drawn in a 680 × 680 box; centre it on the editor's 1050 × 680 plain pitch.
  const steps = orient(pitchSettings.view === 'plain'
    ? specs.map((step) => ({ ...step, elements: shift(step.elements, 225, 40) }))
    : specs);
  return {
    version: '1.0.0',
    name: `PRZYKŁAD ${code} – ${name}`,
    createdAt: DATE,
    updatedAt: DATE,
    currentStepIndex: 0,
    steps: steps.map((step, index) => ({ id: `${code}-step-${index + 1}`, name: step.name, elements: step.elements, duration: 0.8 })),
    pitchConfig,
    pitchSettings,
    teamSettings: DEFAULT_TEAM_SETTINGS,
    playerDefaults: DEFAULT_PLAYER_DEFAULTS,
    playerOrientationSettings: ORIENTATION,
  };
}

// Rondo: the editor's plain landscape pitch (same size TMC Studio creates). Coordinates below are
// drawn in a 680 × 680 box and centred by board(); the 10 × 10 m square is 400 px.
const rondoPitch: PitchConfig = getPitchDimensions('landscape', 'plain');
const rondoSettings: PitchSettings = { ...DEFAULT_PITCH_SETTINGS, orientation: 'landscape', view: 'plain', projection: 'flat', lines: PLAIN_PITCH_LINES };
const corners = (prefix: string, [x, y]: Point, width: number, height: number) => [
  cone(`${prefix}-c1`, [x, y]), cone(`${prefix}-c2`, [x + width, y]),
  cone(`${prefix}-c3`, [x + width, y + height]), cone(`${prefix}-c4`, [x, y + height]),
];

// Throw-ins: the editor's half-pitch board ("half-2d"), portrait, goal at the top. 10 px = 1 m, touchlines at x = 40 and x = 720.
const halfPitch = getPitchDimensions('portrait', 'half');
const halfSettings: PitchSettings = { ...DEFAULT_PITCH_SETTINGS, orientation: 'portrait', view: 'half', projection: 'flat' };
/** a = metres from the left touchline, b = metres from the goal line at the top. */
const m = (a: number, b: number): Point => [40 + a * 10, 40 + b * 10];

export function sampleBoards(): Record<string, BoardDocument> {
  const r901 = (() => {
    const base = [
      square('z', [140, 140], 400, 400), ...corners('k', [140, 140], 400, 400),
      player('a1', 'home', 1, [340, 150]), player('a2', 'home', 2, [530, 340]),
      player('a3', 'home', 3, [340, 530]), player('a4', 'home', 4, [150, 340]),
      player('d1', 'away', 5, [340, 320]),
    ];
    return board('R-901', 'Rondo 4v1 na rozgrzewkę', rondoPitch, rondoSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', [355, 165])] },
      {
        name: 'Podanie i ruch',
        elements: [...base, ball('b', [515, 330]),
          arrow('p1', 'pass', [355, 165], [515, 330], 1), arrow('r1', 'run', [340, 320], [430, 250], 2),
          arrow('p2', 'pass', [515, 350], [355, 515], 3, [470, 470])],
      },
    ]);
  })();

  const r902 = (() => {
    const base = [
      square('z', [140, 140], 400, 400), ...corners('k', [140, 140], 400, 400),
      player('a1', 'home', 1, [250, 150]), player('a2', 'home', 2, [530, 260]),
      player('a3', 'home', 3, [430, 530]), player('a4', 'home', 4, [150, 420]),
      player('j', 'team3', 10, [340, 340], { label: 'J' }),
      player('d1', 'away', 5, [290, 280]), player('d2', 'away', 6, [400, 400]),
    ];
    return board('R-902', 'Rondo 4+1v2 z jokerem w środku', rondoPitch, rondoSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', [265, 165])] },
      {
        name: 'Podanie przez środek',
        elements: [...base, ball('b', [340, 340]),
          arrow('p1', 'pass', [265, 165], [335, 325], 1), arrow('p2', 'pass', [350, 350], [425, 515], 2),
          arrow('r1', 'run', [400, 400], [420, 470], 3)],
      },
    ]);
  })();

  const r903 = (() => {
    // Rectangle 16 × 12 m drawn 480 × 360 px.
    const base = [
      square('z', [100, 160], 480, 360), ...corners('k', [100, 160], 480, 360),
      player('a1', 'home', 4, [100, 340]), player('a2', 'home', 8, [340, 160]),
      player('a3', 'home', 9, [580, 340]), player('a4', 'home', 6, [340, 520]),
      player('n1', 'team3', 1, [340, 340], { label: 'N' }), player('n2', 'team3', 2, [220, 250], { label: 'N' }),
      player('n3', 'team3', 3, [460, 430], { label: 'N' }),
      player('d1', 'away', 5, [250, 330]), player('d2', 'away', 7, [430, 300]),
      player('d3', 'away', 10, [300, 440]), player('d4', 'away', 11, [420, 220]),
    ];
    return board('R-903', 'Rondo pozycyjne 4v4+3', rondoPitch, rondoSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', [115, 355])] },
      {
        name: 'Wyjście spod pressingu',
        elements: [...base, ball('b', [565, 330]),
          arrow('p1', 'pass', [115, 340], [325, 340], 1), arrow('p2', 'pass', [355, 340], [565, 335], 2),
          arrow('r1', 'run', [250, 330], [310, 330], 3)],
      },
    ]);
  })();

  const r904 = (() => {
    // Two 8 × 8 m squares side by side.
    const left = [square('zl', [60, 220], 260, 260), ...corners('kl', [60, 220], 260, 260)];
    const right = [square('zr', [360, 220], 260, 260), ...corners('kr', [360, 220], 260, 260)];
    const base = [...left, ...right,
      player('a1', 'home', 1, [190, 225]), player('a2', 'home', 2, [315, 350]), player('a3', 'home', 3, [65, 350]),
      player('j1', 'team3', 10, [190, 475], { label: 'J' }), player('j2', 'team3', 11, [490, 350], { label: 'J' }),
      player('d1', 'away', 5, [170, 330]), player('d2', 'away', 6, [230, 380]), player('d3', 'away', 7, [470, 270]),
    ];
    return board('R-904', 'Rondo z przejściem 3+2v3 w dwóch kwadratach', rondoPitch, rondoSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', [205, 240])] },
      {
        name: 'Odbiór i przejście',
        elements: [...base, ball('b', [490, 350]),
          arrow('p1', 'pass', [205, 240], [300, 345], 1),
          arrow('r1', 'run', [230, 380], [290, 360], 2),
          arrow('p2', 'pass', [300, 355], [480, 350], 3),
          arrow('r2', 'run', [170, 330], [420, 300], 4, [300, 280])],
      },
    ]);
  })();

  const a901 = (() => {
    // Ultra-low zone: own goal at the top, the team plays out downwards.
    const gk = player('gk', 'home', 1, m(34, 2), { isGoalkeeper: true });
    const base = [gk,
      player('h2', 'home', 2, m(0.5, 12)), player('h4', 'home', 4, m(14, 8)), player('h6', 'home', 6, m(12, 22)),
      player('h7', 'home', 7, m(4, 26)),
      player('o9', 'away', 9, m(8, 10)), player('o10', 'away', 10, m(10, 20)), player('o11', 'away', 11, m(5, 18)),
    ];
    return board('A-901', 'Aut przy własnym polu karnym: bezpiecznie do tyłu', halfPitch, halfSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', m(0.5, 12))] },
      {
        name: 'Wrzut do tyłu i wyjście',
        elements: [...base, ball('b', m(14, 8)),
          arrow('r1', 'run', m(14, 8), m(16, 6), 1), arrow('p1', 'pass', m(0.5, 12), m(15.5, 6.5), 2),
          arrow('p2', 'pass', m(16, 6), m(33, 3), 3), arrow('r2', 'run', m(0.5, 12), m(3, 16), 4)],
      },
    ]);
  })();

  const a902 = (() => {
    const base = [
      player('h3', 'home', 3, m(0.5, 26)), player('h8', 'home', 8, m(12, 22)), player('h11', 'home', 11, m(4, 40)),
      player('h6', 'home', 6, m(24, 20)),
      player('o7', 'away', 7, m(8, 31)), player('o8', 'away', 8, m(16, 27)), player('o2', 'away', 2, m(10, 46)),
    ];
    return board('A-902', 'Aut w strefie niskiej: ściana i wyjście wzdłuż linii', halfPitch, halfSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', m(0.5, 26))] },
      {
        name: 'Ściana z „8” i bieg wzdłuż linii',
        elements: [...base, ball('b', m(3, 52)),
          arrow('p1', 'pass', m(0.5, 26), m(11, 22.5), 1), arrow('p2', 'pass', m(11.5, 23.5), m(2, 34), 2),
          arrow('r1', 'run', m(0.5, 27), m(1.5, 33), 3), arrow('d1', 'dribble', m(2, 35), m(3, 52), 4),
          arrow('r2', 'run', m(5, 41), m(18, 54), 5, m(16, 42))],
      },
    ]);
  })();

  const a903 = (() => {
    const base = [
      player('h2', 'home', 2, m(0.5, 46)), player('h7', 'home', 7, m(6, 40)), player('h6', 'home', 6, m(10, 50)),
      player('h4', 'home', 4, m(26, 56)), player('h3', 'home', 3, m(60, 44)),
      player('o3', 'away', 3, m(5, 44)), player('o11', 'away', 11, m(8, 47)), player('o8', 'away', 8, m(16, 44)),
    ];
    return board('A-903', 'Aut w środkowej tercji: szybka zmiana strony', halfPitch, halfSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', m(0.5, 46))] },
      {
        name: 'Do „6”, przez „4” na drugą stronę',
        elements: [...base, ball('b', m(60, 44)),
          arrow('r1', 'run', m(14, 46), m(10, 50), 1), arrow('p1', 'pass', m(0.5, 46), m(9.5, 49.5), 2),
          arrow('p2', 'pass', m(10.5, 50.5), m(25.5, 55.5), 3), arrow('p3', 'pass', m(26.5, 55.5), m(59.5, 44.5), 4, m(44, 56))],
      },
    ]);
  })();

  const a904 = (() => {
    const base = [
      player('h2', 'home', 2, m(0.5, 16)), player('h9', 'home', 9, m(16, 9)), player('h5', 'home', 5, m(24, 11)),
      player('h10', 'home', 10, m(26, 18)), player('h11', 'home', 11, m(42, 10)), player('h6', 'home', 6, m(20, 26)),
      player('gk', 'away', 1, m(34, 1.5), { isGoalkeeper: true }),
      player('o4', 'away', 4, m(17, 7)), player('o5', 'away', 5, m(25, 9)), player('o3', 'away', 3, m(41, 8)),
      player('o8', 'away', 8, m(24, 20)),
    ];
    return board('A-904', 'Aut wysoki: długi wrzut na bliższy słupek', halfPitch, halfSettings, [
      { name: 'Ustawienie', elements: [...base, ball('b', m(0.5, 16))] },
      {
        name: 'Długi wrzut, przedłużenie, strzał',
        elements: [...base, ball('b', m(38, 3)),
          arrow('r1', 'run', m(16, 9), m(18, 5), 1), arrow('p1', 'pass', m(0.5, 16), m(18, 5), 2, m(8, 4)),
          arrow('p2', 'pass', m(18, 5), m(38, 4), 3), arrow('r2', 'run', m(42, 10), m(38, 4.5), 4),
          arrow('s1', 'shoot', m(38, 4), m(34, 0.5), 5), arrow('r3', 'run', m(20, 26), m(22, 18), 6)],
      },
    ]);
  })();

  return { 'R-901': r901, 'R-902': r902, 'R-903': r903, 'R-904': r904, 'A-901': a901, 'A-902': a902, 'A-903': a903, 'A-904': a904 };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = new URL('../../content/samples/boards/', import.meta.url);
  await mkdir(directory, { recursive: true });
  for (const [code, document] of Object.entries(sampleBoards())) {
    const validation = validateBoardDocument(document);
    if (!validation.ok) throw new Error(`${code}: ${validation.errors.join(', ')}`);
    await writeFile(new URL(`${code}.json`, directory), `${JSON.stringify(document, null, 2)}\n`);
  }
  console.log('content/samples/boards: 8 diagrams');
}
