/**
 * Diagrams of the SAMPLE drills (R-901…R-904, A-901…A-904, D-901…D-910), see content/samples/README.md.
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
  type StepNames,
  type Team,
} from '@tmc/core';

const DATE = '2026-12-19T00:00:00.000Z';

type Point = readonly [number, number];
type StepSpec = { name: string; elements: BoardElement[] };

/** English and Spanish step names for every Polish name used in the sample boards. */
const STEP_NAMES = {
  'Ustawienie': { en: 'Setup', es: 'Colocación' },
  'Podanie i ruch': { en: 'Pass and move', es: 'Pase y movimiento' },
  'Podanie przez środek': { en: 'Pass through the middle', es: 'Pase por el centro' },
  'Wyjście spod pressingu': { en: 'Playing out of pressure', es: 'Salida de la presión' },
  'Odbiór i przejście': { en: 'Win the ball and switch', es: 'Recuperar y cambiar' },
  'Wrzut do tyłu i wyjście': { en: 'Backward throw-in and play out', es: 'Saque atrás y salida' },
  'Ściana z „8” i bieg wzdłuż linii': { en: 'Wall pass with 8 and run down the line', es: 'Pared con el 8 y carrera por la banda' },
  'Do „6”, przez „4” na drugą stronę': { en: 'To 6, via 4, switch sides', es: 'Al 6, por el 4, cambio de lado' },
  'Długi wrzut, przedłużenie, strzał': { en: 'Long throw, flick-on, shot', es: 'Saque largo, prolongación, disparo' },
  '9 odcina drugą stronę': { en: '9 cuts off the switch', es: 'El 9 corta el cambio de lado' },
  'Zamknięta linia boczna': { en: 'Touchline closed', es: 'Banda cerrada' },
  'Odbiór': { en: 'Win the ball', es: 'Recuperar' },
  'Podanie w poprzek to sygnał': { en: 'Square pass is the trigger', es: 'El pase horizontal es la señal' },
  '7 naciska na bocznego': { en: '7 presses the wide player', es: 'El 7 presiona al lateral' },
  'Odbiór i podanie do 9': { en: 'Win the ball and find 9', es: 'Recuperar y pasar al 9' },
  'Podanie do tyłu: sygnał': { en: 'Back pass: the trigger', es: 'Pase atrás: la señal' },
  'Cała drużyna rusza wyżej': { en: 'Whole team pushes up', es: 'Todo el equipo sube' },
  'Odbiór przy linii': { en: 'Win the ball by the touchline', es: 'Recuperar en la banda' },
  'Przesunięcie za piłką': { en: 'Shift with the ball', es: 'Basculación tras el balón' },
  'Nacisk na bocznego': { en: 'Press the wide player', es: 'Presión al lateral' },
  'Podanie do tyłu, linie wyżej': { en: 'Back pass, lines push up', es: 'Pase atrás, líneas arriba' },
  'Rywal gra do tyłu': { en: 'Opponent plays back', es: 'El rival juega atrás' },
  'Linie wychodzą razem': { en: 'Lines step up together', es: 'Las líneas salen juntas' },
  'Nacisk na przyjmującego': { en: 'Press the receiver', es: 'Presión al receptor' },
  'Doskok do zawodnika z piłką': { en: 'Close down the ball carrier', es: 'Achique al poseedor' },
  'Przesunięcie do boku': { en: 'Shift towards the ball', es: 'Basculación hacia el balón' },
  'Zablokowane podanie do środka': { en: 'Inside pass blocked', es: 'Pase interior bloqueado' },
  'Skrzydłowy idzie do linii': { en: 'Winger attacks the line', es: 'El extremo ataca la línea' },
  'Wycofanie i blok strzału': { en: 'Drop back and block the shot', es: 'Repliegue y bloqueo del disparo' },
  'Wybicie i wyjście linii': { en: 'Clearance and line pushes out', es: 'Despeje y salida de la línea' },
  'Najbliższy opóźnia atak': { en: 'Nearest player delays', es: 'El más cercano retrasa' },
  'Powrót do środka': { en: 'Recover to the middle', es: 'Vuelta al centro' },
  'Zamknięty środek, gra do boku': { en: 'Middle closed, play wide', es: 'Centro cerrado, juego a banda' },
  'Dojście w czasie podania': { en: 'Close down as the ball travels', es: 'Achique mientras viaja el balón' },
  'Hamowanie i ustawienie bokiem': { en: 'Brake and stand side-on', es: 'Frenar y colocarse de lado' },
  'Linia się cofa, bramkarz schodzi niżej': { en: 'Line drops, keeper drops deeper', es: 'La línea retrocede, el portero baja' },
  'Podanie za plecy: decyzja bramkarza': { en: 'Ball in behind: keeper decides', es: 'Pase a la espalda: decide el portero' },
  'Wznowienie do boku': { en: 'Restart out wide', es: 'Reanudación a banda' },
} satisfies Record<string, StepNames>;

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
 * the runner towards where he is going, except on defending boards (`watchBall`): there a shifting
 * block keeps its eyes on the ball.
 */
function orient(steps: StepSpec[], watchBall = false): StepSpec[] {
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
        const own = arrows.find((arrow) => arrow.arrowType !== 'pass' && !(watchBall && arrow.arrowType === 'run') && near(arrow.startPoint, element.position, 20))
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

function board(code: string, name: string, pitchConfig: PitchConfig, pitchSettings: PitchSettings, specs: StepSpec[], watchBall = false): BoardDocument {
  // Rondos are drawn in a 680 × 680 box; centre it on the editor's 1050 × 680 plain pitch.
  const steps = orient(pitchSettings.view === 'plain'
    ? specs.map((step) => ({ ...step, elements: shift(step.elements, 225, 40) }))
    : specs, watchBall);
  return {
    version: '1.0.0',
    name: `PRZYKŁAD ${code} – ${name}`,
    createdAt: DATE,
    updatedAt: DATE,
    currentStepIndex: 0,
    steps: steps.map((step, index) => {
      const names = (STEP_NAMES as Record<string, StepNames>)[step.name];
      if (!names) throw new Error(`${code}: missing translations for step "${step.name}"`);
      return { id: `${code}-step-${index + 1}`, name: step.name, names: { ...names }, elements: step.elements, duration: 0.8 };
    }),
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

// Defending (Defensopedia): our goal is on the left of the full pitch and at the top of the half pitch and the box.
// d = metres from our goal line, w = metres across the pitch. Our team (home) defends.
const fullPitch = getPitchDimensions('landscape', 'full');
const fullSettings: PitchSettings = { ...DEFAULT_PITCH_SETTINGS, orientation: 'landscape', view: 'full', projection: 'flat' };
type Line = Record<string, Point>;
/** Metres from the middle of the player to the middle of his ball. */
const BALL_GAP = 2.4;
interface DefenceStep {
  name: string;
  /** New places of the players who move, by id. */
  move: Line;
  /** Middle point of a curved run, by id. */
  via?: Line;
  /** What happens with the ball on its way to the new place. */
  ball?: { to: Point; type: 'pass' | 'dribble' | 'shoot' };
}

/**
 * Every step keeps the same players and shows where they end up, with arrows from the previous
 * step, so TMC Studio animates the board from step to step. Ids: `h4` = our 4, `o9` = their 9;
 * number 1 is the goalkeeper. All arrows of a step carry its number, as on the drill card.
 */
function defenceBoard(code: string, name: string, view: 'full' | 'half' | 'penalty-area', start: Line, ballStart: Point, steps: DefenceStep[]): BoardDocument {
  const at = ([d, w]: Point): Point => view === 'full' ? [40 + d * 10, 40 + w * 10] : [40 + w * 10, 40 + d * 10];
  const team = (line: Line, via: Line = {}) => Object.entries(line).map(([id, place]) => {
    const number = Number(id.slice(1));
    return player(id, id.startsWith('h') ? 'home' : 'away', number, at(place), {
      isGoalkeeper: number === 1,
      ...(via[id] ? { motionPath: [{ x: at(via[id])[0], y: at(via[id])[1] }] } : {}),
    });
  });
  const round = (value: number) => Math.round(value * 10) / 10;
  const rounded = ([x, y]: Point): Point => [round(x), round(y)];
  // Stop short of the target so the arrow head is not hidden under the player.
  const path = (from: Point, to: Point): [Point, Point] => {
    const [a, b] = [at(from), at(to)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cut = Math.min(20, length / 3) / length;
    return [rounded(a), [round(b[0] - (b[0] - a[0]) * cut), round(b[1] - (b[1] - a[1]) * cut)]];
  };
  // The ball lies next to the player who has it, never on his number.
  const beside = (place: Point, line: Line): Point => {
    const distance = ([d, w]: Point) => Math.hypot(place[0] - d, place[1] - w);
    const owner = Object.values(line).reduce((best, point) => distance(point) < distance(best) ? point : best);
    if (distance(owner) >= BALL_GAP) return place;
    // On top of the player: put it on the side of our goal, which is where the other team plays.
    const push = distance(owner) ? BALL_GAP / distance(owner) : 0;
    return push ? [owner[0] + (place[0] - owner[0]) * push, owner[1] + (place[1] - owner[1]) * push] : [owner[0] - BALL_GAP, owner[1]];
  };
  let places = start;
  let ballPlace = beside(ballStart, start);
  const specs: StepSpec[] = [{ name: 'Ustawienie', elements: [...team(start), ball('b', rounded(at(ballPlace)))] }];
  steps.forEach((step, index) => {
    // One visible number per step; with a badge on every run the block of players becomes unreadable.
    const runs = Object.entries(step.move).map(([id, to], run) => ({
      ...arrow(`run-${index + 1}-${id}`, 'run', ...path(places[id], to), index + 1, step.via?.[id] && at(step.via[id])), showNumber: !step.ball && run === 0,
    }));
    places = { ...places, ...step.move };
    const nextBall = beside(step.ball?.to ?? ballPlace, places);
    const pass = step.ball ? [arrow(`ball-${index + 1}`, step.ball.type, ...path(ballPlace, nextBall), index + 1)] : [];
    ballPlace = nextBall;
    specs.push({ name: step.name, elements: [...team(places, step.via), ball('b', rounded(at(ballPlace))), ...runs, ...pass] });
  });
  if (view === 'full') return board(code, name, fullPitch, fullSettings, specs, true);
  return board(code, name, getPitchDimensions('portrait', view), { ...halfSettings, view }, specs, true);
}

function defenceBoards(): Record<string, BoardDocument> {
  const boards: [string, string, 'full' | 'half' | 'penalty-area', Line, Point, DefenceStep[]][] = [
    ['D-901', 'Rzut od bramki rywala: pressing na jedną stronę', 'full', {
      h1: [22, 34], h2: [61, 60], h4: [54, 40], h5: [54, 26], h3: [60, 10], h6: [72, 34], h8: [77, 46], h10: [77, 22],
      h7: [84, 52], h9: [86, 34], h11: [84, 14],
      o1: [101, 34], o5: [97, 22], o4: [97, 46], o3: [86, 6], o2: [86, 62], o6: [82, 38], o8: [73, 26], o10: [73, 50],
      o11: [58, 14], o9: [57, 34], o7: [58, 56],
    }, [99.5, 34], [
      { name: '9 odcina drugą stronę', via: { h9: [92, 33] }, move: { h9: [94, 26], h11: [86, 11], h6: [79, 36] }, ball: { to: [96, 21], type: 'pass' } },
      { name: 'Zamknięta linia boczna', move: { h11: [88.5, 9], h10: [82, 16], h8: [75.5, 40], h7: [84, 42], h3: [66, 10] }, ball: { to: [85, 5], type: 'pass' } },
      { name: 'Odbiór', move: { h10: [82, 12], h5: [60, 24], h4: [60, 38], h2: [64, 52], o8: [77, 18] }, ball: { to: [81, 11], type: 'pass' } },
    ]],
    ['D-902', 'Obrona wysoka 6v6: trójka z przodu', 'full', {
      h9: [80, 34], h7: [78, 50], h11: [78, 18], h6: [66, 34], h8: [68, 46], h10: [68, 22],
      o1: [102, 34], o4: [92, 24], o5: [92, 44], o2: [84, 8], o3: [84, 60], o6: [75, 38],
    }, [91, 23], [
      { name: 'Podanie w poprzek to sygnał', move: { h9: [87, 40], h7: [82, 54], h11: [78, 26] }, ball: { to: [91, 43], type: 'pass' } },
      { name: '7 naciska na bocznego', move: { h7: [83, 57], h8: [76, 52], h6: [73, 42], h9: [87, 46] }, ball: { to: [83, 60], type: 'pass' } },
      { name: 'Odbiór i podanie do 9', move: { h9: [92, 40], h11: [90, 28] }, ball: { to: [91, 39], type: 'pass' } },
    ]],
    ['D-903', 'Skok ze średniej do wysokiej po podaniu do tyłu', 'full', {
      h1: [12, 34], h2: [38, 56], h4: [36, 41], h5: [36, 27], h3: [38, 12], h7: [51, 54], h6: [49, 40], h8: [49, 28], h11: [51, 14],
      h9: [62, 30], h10: [60, 40],
      o1: [98, 34], o4: [76, 26], o5: [76, 44], o2: [68, 8], o3: [68, 60], o6: [66, 35], o8: [57, 22], o10: [57, 46], o7: [46, 8], o9: [42, 34], o11: [46, 60],
    }, [65, 35], [
      { name: 'Podanie do tyłu: sygnał', move: { h9: [70, 40], h10: [63.5, 38] }, ball: { to: [75, 43], type: 'pass' } },
      { name: 'Cała drużyna rusza wyżej', move: {
        h9: [72.5, 40.5], h7: [64, 56], h6: [60, 44], h8: [60, 32], h11: [62, 22], h2: [50, 57], h4: [48, 43], h5: [48, 30], h3: [50, 16], h1: [24, 34],
      } },
      { name: 'Odbiór przy linii', move: { h7: [66.2, 57], h2: [56, 58], h6: [63, 49], o3: [69, 61] }, ball: { to: [68, 60], type: 'pass' } },
    ]],
    ['D-904', 'Obrona średnia: przesuwanie dwóch linii 8v8', 'full', {
      h2: [37, 52], h4: [35, 40], h5: [35, 28], h3: [37, 16], h7: [48, 50], h6: [46, 39], h8: [46, 29], h11: [48, 18],
      o4: [64, 26], o5: [64, 44], o2: [58, 8], o3: [58, 60], o6: [56, 34], o7: [43, 9], o9: [40, 34], o11: [43, 59],
    }, [63, 26], [
      { name: 'Przesunięcie za piłką', move: { h7: [51, 53], h6: [47, 44], h8: [46, 34], h11: [47, 25], h2: [38, 54], h4: [36, 43], h5: [35, 32], h3: [36, 21] }, ball: { to: [63, 45], type: 'pass' } },
      { name: 'Nacisk na bocznego', move: { h7: [55, 57], h6: [49, 49], h8: [46, 39], h11: [46, 30], h2: [40, 57], h4: [36, 47], h5: [35, 37], h3: [35, 26] }, ball: { to: [57, 60], type: 'pass' } },
      { name: 'Podanie do tyłu, linie wyżej', move: { h7: [57, 52], h6: [52, 45], h8: [51, 36], h11: [52, 26], h2: [43, 54], h4: [41, 43], h5: [43, 31], h3: [42, 22] }, ball: { to: [63, 45], type: 'pass' } },
    ]],
    ['D-905', 'Skok z niskiej do średniej 8v7', 'full', {
      h2: [18, 50], h4: [15, 39], h5: [15, 29], h3: [18, 18], h7: [28, 48], h6: [25, 38], h8: [25, 29], h11: [28, 19],
      o2: [36, 10], o3: [36, 58], o6: [38, 32], o8: [32, 42], o5: [50, 40], o9: [19, 34], o4: [50, 26],
    }, [31, 42], [
      { name: 'Rywal gra do tyłu', move: { h6: [31, 37], h7: [33, 46] }, ball: { to: [49, 40], type: 'pass' } },
      { name: 'Linie wychodzą razem', move: { h6: [40, 38], h7: [40, 48], h8: [36, 28], h11: [39, 20], h2: [30, 50], h4: [28, 39], h5: [28, 29], h3: [30, 18] } },
      { name: 'Nacisk na przyjmującego', move: { h8: [45, 28], h6: [43, 35], h11: [43, 19], o9: [32, 34] }, ball: { to: [49, 26], type: 'pass' } },
    ]],
    ['D-906', 'Obrona niska: linia pomocy przed polem karnym 8v8', 'full', {
      h2: [14, 48], h4: [12, 39], h5: [12, 30], h3: [14, 20], h7: [23, 46], h6: [21, 38], h8: [21, 30], h11: [23, 22],
      o2: [32, 10], o3: [32, 58], o6: [36, 34], o8: [30, 26], o10: [30, 42], o7: [18, 12], o9: [15, 35], o11: [18, 56],
    }, [35, 34], [
      { name: 'Doskok do zawodnika z piłką', move: { h6: [26, 39.5], h8: [22, 34], h7: [23, 48] }, ball: { to: [29, 42], type: 'pass' } },
      { name: 'Przesunięcie do boku', move: { h7: [27, 54], h6: [23, 46], h8: [20, 38], h11: [21, 29], h2: [16, 53], h4: [12, 43], h5: [11, 34], h3: [12, 26] }, ball: { to: [31, 58], type: 'pass' } },
      { name: 'Zablokowane podanie do środka', move: { h6: [24, 48], h8: [22, 41] }, ball: { to: [24, 49], type: 'pass' } },
    ]],
    ['D-907', 'Obrona pola karnego: dośrodkowanie i wycofanie 5v5', 'penalty-area', {
      h1: [1.5, 34], h4: [7, 38], h5: [7, 30], h3: [9, 22], h2: [16, 54], h6: [16, 34],
      o11: [18, 58], o9: [10, 40], o10: [13, 29], o7: [14, 18], o8: [22, 36],
    }, [18, 57], [
      { name: 'Skrzydłowy idzie do linii', move: { h2: [8, 55.5], h4: [5, 39], h5: [5, 32], h3: [6, 25], h6: [12, 36], o11: [7, 59], o9: [7, 41] }, ball: { to: [6.5, 58], type: 'dribble' } },
      { name: 'Wycofanie i blok strzału', move: { h6: [10.5, 36.5], o8: [14.5, 40.5] }, ball: { to: [12.8, 38.8], type: 'pass' } },
      { name: 'Wybicie i wyjście linii', move: { h4: [14, 45], h5: [15, 33], h3: [14, 24], h6: [19, 40], h2: [15, 52] }, ball: { to: [34, 52], type: 'pass' } },
    ]],
    ['D-908', 'Lejek po stracie 6v5', 'full', {
      h1: [14, 34], h4: [50, 40], h5: [50, 26], h6: [60, 34], h2: [70, 56], h8: [72, 40], h11: [76, 18],
      o6: [66, 38], o10: [62, 44], o7: [54, 12], o9: [52, 33], o11: [54, 58],
    }, [66.5, 37], [
      { name: 'Najbliższy opóźnia atak', move: { h8: [66, 41], h6: [57, 36], h4: [45, 38], h5: [45, 29], o10: [58, 45] }, ball: { to: [59, 45], type: 'pass' } },
      { name: 'Powrót do środka', move: { h2: [50.5, 49], h8: [55, 41], h11: [54, 27], h6: [47, 39], h4: [35, 38], h5: [35, 30], o9: [40, 33], o7: [42, 14], o11: [42, 57], o10: [51, 45] }, ball: { to: [50, 45], type: 'dribble' } },
      { name: 'Zamknięty środek, gra do boku', move: { h2: [36, 52], h6: [36, 43], h8: [38, 36], h4: [26, 41], h5: [25, 33], h11: [32, 26] }, ball: { to: [40, 57], type: 'pass' } },
    ]],
    ['D-909', '1v1 w bocznym sektorze', 'penalty-area', {
      h2: [14, 50], o11: [30, 59], o3: [39, 46],
    }, [38, 47], [
      { name: 'Dojście w czasie podania', move: { h2: [25, 54.5] }, ball: { to: [29, 59], type: 'pass' } },
      { name: 'Hamowanie i ustawienie bokiem', move: { h2: [22, 57], o11: [25.5, 61] }, ball: { to: [24.4, 61], type: 'dribble' } },
      { name: 'Odbiór przy linii', move: { h2: [15, 61.5], o11: [17.5, 63.5] }, ball: { to: [14, 62.5], type: 'dribble' } },
    ]],
    ['D-910', 'Bramkarz za linią obrony: podanie za plecy 4v3', 'penalty-area', {
      h1: [11, 34], h2: [32, 48], h4: [30, 38], h5: [30, 28],
      o10: [41, 36], o9: [31, 33], o11: [34, 52],
    }, [40, 36], [
      { name: 'Linia się cofa, bramkarz schodzi niżej', move: { h2: [26, 46], h4: [24, 38], h5: [24, 29], h1: [9, 34], o10: [38, 36], o9: [26, 33] }, ball: { to: [37, 36], type: 'dribble' } },
      { name: 'Podanie za plecy: decyzja bramkarza', move: { h1: [15, 31], o9: [20, 31], h5: [18.5, 26.8] }, ball: { to: [15.8, 30.6], type: 'pass' } },
      { name: 'Wznowienie do boku', move: { h2: [24, 58], h4: [20, 42] }, ball: { to: [23, 58], type: 'pass' } },
    ]],
  ];
  return Object.fromEntries(boards.map((args) => [args[0], defenceBoard(...args)]));
}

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

  return { 'R-901': r901, 'R-902': r902, 'R-903': r903, 'R-904': r904, 'A-901': a901, 'A-902': a902, 'A-903': a903, 'A-904': a904, ...defenceBoards() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = new URL('../../content/samples/boards/', import.meta.url);
  await mkdir(directory, { recursive: true });
  const boards = Object.entries(sampleBoards());
  for (const [code, document] of boards) {
    const validation = validateBoardDocument(document);
    if (!validation.ok) throw new Error(`${code}: ${validation.errors.join(', ')}`);
    await writeFile(new URL(`${code}.json`, directory), `${JSON.stringify(document, null, 2)}\n`);
  }
  console.log(`content/samples/boards: ${boards.length} diagrams`);
}
