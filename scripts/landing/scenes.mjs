/**
 * Boards behind the films on the TMC Studio home page. Places are in metres
 * (d = from the left goal line, w = across the pitch); 10 px = 1 m on the board.
 */
import { DEFAULT_PITCH_SETTINGS, DEFAULT_PLAYER_DEFAULTS, DEFAULT_TEAM_SETTINGS, PLAIN_PITCH_LINES, getPitchDimensions } from '../../packages/core/dist/index.js';

const DATE = '2026-12-22T00:00:00.000Z';
const at = ([d, w]) => ({ x: Math.round(40 + d * 10), y: Math.round(40 + w * 10) });
/** `h7` = our 7, `o9` = their 9, `j10` = a neutral player. */
const TEAMS = { h: 'home', o: 'away', j: 'team3' };

/** Every step keeps the same players; `move` holds the new places, `via` the bends of the runs. */
function board({ name, view = 'full', start, ball, steps, title, still = [], sees = [], goalkeepers = [], outline, turn = {}, portrait = false, look = {}, first = {} }) {
  // Standing pitch: the attack goes up.
  const put = portrait ? ([d, w]) => at([w, 105 - d]) : at;
  const orientation = portrait ? 'portrait' : 'landscape';
  let places = start;
  const plain = view === 'plain';
  const step = (index, label, ballAt, via = {}, line, { seconds, outlines, add = [] } = {}) => ({
    id: `step-${index}`,
    // A default name is not shown as a caption.
    name: label || `Step ${index + 1}`,
    duration: 0.8,
    ...(seconds ? { moveSeconds: seconds } : {}),
    ...(line ? { outline: line } : {}),
    ...(outlines ? { outlines } : {}),
    elements: [
      ...still,
      ...add,
      ...Object.entries(places).map(([id, place]) => ({
        id, type: 'player', team: TEAMS[id[0]], number: Number(id.slice(1)), position: put(place), ...look.player,
        isGoalkeeper: goalkeepers.includes(id), showVision: sees.includes(id),
        ...(turn[id] === undefined ? {} : { orientation: turn[id], directionSet: true }),
        ...(via[id] ? { motionPath: via[id].map(put) } : {}),
      })),
      { id: 'ball', type: 'ball', position: put(ballAt) },
    ],
  });
  const all = [step(0, title, ball, {}, outline, first)];
  steps.forEach((s, i) => {
    places = { ...places, ...s.move };
    all.push(step(i + 1, s.title, s.ball, s.via, s.outline, s));
  });
  return {
    version: '1.0.0', name, createdAt: DATE, updatedAt: DATE, currentStepIndex: 0, steps: all,
    pitchConfig: getPitchDimensions(orientation, view),
    pitchSettings: { ...DEFAULT_PITCH_SETTINGS, orientation, view, projection: 'flat', ...look.pitch, ...(plain ? { lines: PLAIN_PITCH_LINES } : {}) },
    teamSettings: { ...DEFAULT_TEAM_SETTINGS, ...look.teams },
    playerDefaults: DEFAULT_PLAYER_DEFAULTS,
    playerOrientationSettings: { enabled: true, showArms: look.arms ?? true, showVision: true, followBall: true, zoomThreshold: 40 },
  };
}

const TEXT = {
  en: { match: ['4-3-3 attack', 'Find the third man', 'Run in behind', 'Far post', 'Goal'], rondo: ['Rondo 4v2', 'Split the two', 'Support again'], throwin: ['Attacking throw-in', 'Open the space', 'Attack the near post'] },
  pl: { match: ['Atak 4-3-3', 'Szukaj trzeciego', 'Bieg za plecy', 'Daleki słupek', 'Gol'], rondo: ['Rondo 4 na 2', 'Podanie między dwoma', 'Pokaż się znowu'], throwin: ['Aut w ataku', 'Zrób miejsce', 'Atak na bliższy słupek'] },
  es: { match: ['Ataque 4-3-3', 'Busca al tercero', 'A la espalda', 'Segundo palo', 'Gol'], rondo: ['Rondo 4 contra 2', 'Pase entre los dos', 'Apoya otra vez'], throwin: ['Saque de banda', 'Abre el espacio', 'Ataca el primer palo'] },
};

export function match(lang, portrait) {
  const [a, b, c, d, e] = TEXT[lang].match;
  return board({
    name: a, title: a, portrait, goalkeepers: ['o1'], sees: ['h10'],
    outline: ['o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8', 'o11'],
    start: {
      h4: [47, 24], h5: [47, 44], h6: [55, 34], h2: [59, 61], h8: [64, 21], h10: [64, 47], h11: [79, 7], h9: [80, 34], h7: [78, 62],
      o1: [102, 34], o2: [88, 13], o5: [87, 27], o4: [87, 41], o3: [88, 55], o7: [73, 15], o6: [71, 28], o8: [71, 41], o11: [73, 54], o9: [58, 27],
    },
    ball: [49, 44.5],
    steps: [
      { ball: [57, 35.4], move: { h6: [55.6, 34.4], h10: [66, 49.5], h2: [62, 62], o9: [57, 27], o8: [68, 40], o11: [72, 54.5] } },
      { title: b, ball: [73.6, 34.8], move: { h9: [75, 34], h10: [71, 47.6], h7: [82, 62], o4: [82, 36.5], o8: [69.4, 38.6], o6: [70, 28.5], o11: [74, 54], h8: [66, 20] } },
      { ball: [73, 48.4], move: { h10: [71.4, 47.6], h7: [86, 60.5], o3: [88, 53], o11: [75, 53], h11: [83, 8], o8: [70, 41] } },
      { title: c, ball: [97, 54.8], via: { h7: [[92, 61]] }, move: { h7: [95.4, 54.4], h11: [92, 15], h9: [86, 33], h10: [79, 46], h8: [80, 23], h6: [64, 35], o3: [91, 50], o4: [91, 41], o5: [92, 31], o2: [93, 20], o1: [103, 36.5], o8: [77, 40], o6: [78, 29] } },
      // The nine takes the centre-backs to the near post, the eleven comes in behind them.
      { title: d, ball: [100.8, 27.2], via: { h11: [[95, 17.5]] }, move: { h7: [95.6, 55.4], h11: [99.6, 26.4], h9: [96.6, 39.4], h10: [84, 48], h8: [84, 24], o5: [94.6, 33], o4: [91.6, 44], o3: [89.4, 51], o2: [93, 20.4], o1: [103, 37.6] } },
      { title: e, seconds: 0.7, ball: [106.6, 31.6], move: { h11: [101, 27.2], o1: [102.6, 36.8] } },
    ],
  });
}

const cone = (id, place) => ({ id, type: 'equipment', equipmentType: 'cone', variant: 'standard', rotation: 0, color: '#f97316', scale: 0.8, position: at(place) });

export function rondo(lang) {
  const [a, b, c] = TEXT[lang].rondo;
  const [x, y, s] = [36, 17, 34];
  return board({
    name: a, title: a, view: 'plain', sees: ['h6'],
    still: [
      { id: 'zone', type: 'zone', shape: 'rect', position: at([x, y]), width: s * 10, height: s * 10, fillColor: '#ffffff', opacity: 0.1, borderStyle: 'dashed', borderColor: '#ffffff', borderWidth: 2 },
      cone('c1', [x, y]), cone('c2', [x + s, y]), cone('c3', [x, y + s]), cone('c4', [x + s, y + s]),
    ],
    start: { h8: [53, 17.5], h10: [70, 34], h6: [53, 51], h4: [36, 34], o5: [48, 29], o9: [58, 38] },
    ball: [54.6, 18.8],
    steps: [
      { ball: [68.4, 33], move: { o5: [54, 27], o9: [63, 34], h6: [57, 51], h8: [50, 17.5] } },
      { title: b, ball: [37.7, 36], move: { o5: [58, 30], o9: [62, 38], h4: [36, 37], h6: [53, 51], h10: [70, 31] } },
      { ball: [51, 49.6], via: { o5: [[50, 30]] }, move: { o5: [43, 34], o9: [52, 42], h6: [49.6, 51], h8: [54, 17.5], h4: [36, 34] } },
      { title: c, ball: [53.6, 19], move: { o5: [47, 38], o9: [54, 44], h8: [52, 17.5], h10: [70, 27], h4: [36, 28] } },
    ],
  });
}

export function throwin(lang) {
  const [a, b, c] = TEXT[lang].throwin;
  return board({
    name: a, title: a, goalkeepers: ['o1'], sees: ['h10'],
    start: {
      h2: [76, 68.8], h7: [85, 60], h10: [73, 54], h8: [70, 41], h9: [87, 44], h11: [87, 24],
      o1: [102, 36], o3: [89, 57], o11: [77, 51], o8: [76, 41], o4: [91.6, 42], o5: [92, 33], o2: [91.6, 22],
    },
    ball: [76, 67.4],
    steps: [
      { title: b, ball: [76.4, 57], via: { h7: [[80, 61]] }, move: { h7: [75, 62], h10: [75, 56], o3: [80, 60], o11: [76.4, 50.6], h9: [85, 46], o4: [89.6, 45] } },
      { ball: [92.6, 60.4], via: { h2: [[84, 68.5]] }, move: { h2: [91, 60], h7: [74, 62.6], o3: [85, 59], o4: [92, 48.6], h9: [87.6, 40], h11: [90, 21], o2: [94, 24.6], h8: [79, 34] } },
      { title: c, ball: [98.2, 40.2], via: { h9: [[92, 42.5]] }, move: { h2: [93, 59.4], h9: [97, 39.4], o4: [93.6, 45.6], o5: [94.4, 33], h11: [96.6, 27], o2: [94, 21.6], h8: [87, 35], o1: [103.4, 36.6] } },
      { ball: [106.6, 33], move: { h9: [98.6, 38.6], o1: [103.6, 35.8] } },
    ],
  });
}

/** The board in the hands of a coach: a small attack before anyone has moved. */
export function touch() {
  return board({
    name: 'TMC Studio', goalkeepers: ['o1'],
    start: { h6: [45, 32], h8: [57, 20], h10: [60, 44], h11: [74, 10], h9: [73, 33], h7: [72, 57], o1: [101, 34], o2: [84, 14], o5: [83, 27], o4: [83, 40], o3: [84, 52], o6: [66, 28], o8: [68, 42] },
    ball: [62, 44.8],
    steps: [],
  });
}

/** A calm, darker look for the tactical film; every colour can be chosen in the app. */
const NIGHT = {
  pitch: { theme: 'custom', primaryColor: '#1f4a38', stripeColor: '#1b4232', lineColor: 'rgba(255, 255, 255, 0.55)' },
  teams: {
    home: { name: 'A', primaryColor: '#f8fafc', secondaryColor: '#0b1220', goalkeeperColor: '#facc15' },
    away: { name: 'B', primaryColor: '#be123c', secondaryColor: '#ffffff', goalkeeperColor: '#7c3aed' },
  },
  player: { radius: 15 },
};
const PRESS = '#fb7185';
const FREE = '#facc15';
/** A bright area to look at, from one corner to the other. */
const light = (id, [d1, w1], [d2, w2], noDim = false) => ({
  id, type: 'zone', shape: 'rect', position: at([d1, w1]), width: (d2 - d1) * 10, height: (w2 - w1) * 10,
  fillColor: FREE, opacity: 0.2, borderStyle: 'dashed', borderColor: FREE, borderWidth: 2, spotlight: true, noDim,
});
const lines = (...groups) => groups.map((players) => ({ players, color: PRESS }));

const BLOCKS = {
  en: ['Against a high block', 'Draw the press', 'Find the third man', 'Play between the lines', 'Against a low block', 'Overload one side', 'Switch the play', 'Attack the half-space', 'Cut it back', 'Goal'],
  pl: ['Wysoki blok', 'Przyciągnij pressing', 'Znajdź trzeciego', 'Zagraj między linie', 'Niski blok', 'Przeciąż jedną stronę', 'Zmień stronę', 'Wejdź w półprzestrzeń', 'Wycofaj', 'Gol'],
  es: ['Contra bloque alto', 'Atrae la presión', 'Busca al tercer hombre', 'Juega entre líneas', 'Contra bloque bajo', 'Sobrecarga un lado', 'Cambia el juego', 'Ataca el intervalo', 'Pase atrás', 'Gol'],
};

/** Building up against a high press: the goalkeeper's pass, the bait, the third man, between the lines. */
export function highBlock(lang) {
  const t = BLOCKS[lang];
  const front = ['o7', 'o9', 'o10', 'o11'];
  const back = ['o2', 'o5', 'o4', 'o3'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['h1'], sees: ['h6'],
    first: { outlines: lines(front, ['o8', 'o6'], back) },
    start: {
      h1: [7, 34], h4: [14, 22], h5: [14, 46], h3: [25, 8], h2: [25, 60.5], h6: [27, 33], h8: [41, 21], h10: [42, 47], h11: [57, 8], h9: [57, 34], h7: [57, 61],
      o9: [22, 27], o10: [23, 40], o7: [33, 11], o11: [33, 57], o8: [38, 27], o6: [39, 42], o2: [61, 13], o5: [62, 28], o4: [62, 40], o3: [61, 57],
    },
    ball: [8.6, 34.8],
    steps: [
      { title: t[1], ball: [15.6, 47], outlines: lines(front), move: { h1: [7, 36], h5: [14.4, 46.4], o10: [18.6, 41.6], o9: [22.6, 34], o11: [28, 57], o7: [30, 17], h6: [27, 30], h10: [38, 48], o6: [40, 45], h2: [25, 61.4], h4: [13, 21] } },
      { ball: [33.2, 48.4], move: { h10: [34.4, 48], o6: [37.6, 46], h6: [28.4, 37], o10: [19.6, 41.8], o9: [22.4, 36.6], o8: [37, 31], o11: [29, 56], h8: [44, 20] } },
      { title: t[2], ball: [30.6, 37], add: [light('third', [24.5, 32], [36, 42.6])], move: { h6: [29.2, 36.4], o8: [38.6, 33], o9: [21, 38], o10: [21.6, 43.6], h9: [53, 35], o4: [58, 38], h8: [48, 20], h11: [58, 7.6], h10: [35.4, 48.6] } },
      { title: t[3], ball: [51.6, 20.8], add: [light('gap', [42, 11], [58.4, 31], true)], outlines: lines(back), move: { h8: [50.2, 20.4], h6: [31, 36], o8: [35, 33.6], o5: [60, 26], o2: [60.6, 13], h11: [60, 7.4], o7: [34, 17], h3: [31, 7.6], h9: [54, 38], o4: [58.6, 39] } },
    ],
  });
}

/** Breaking a low block: overload, switch, the run through the half-space, the cut-back. */
export function lowBlock(lang) {
  const t = BLOCKS[lang];
  const back = ['o2', 'o5', 'o4', 'o3'];
  const middle = ['o7', 'o8', 'o6', 'o10', 'o11'];
  return board({
    name: t[4], title: t[4], look: NIGHT, goalkeepers: ['o1'], sees: ['h10'],
    first: { outlines: lines(back, middle) },
    start: {
      h4: [60, 25], h5: [60, 44], h6: [67, 32], h2: [69, 57], h3: [74, 6], h8: [75, 20], h11: [87, 23.5], h9: [87.4, 33.5], h10: [76, 45], h7: [83, 63],
      o1: [102.6, 34], o2: [91, 19], o5: [92, 28.6], o4: [92, 38.4], o3: [91, 48], o7: [82, 12], o8: [81, 23.6], o6: [81, 34], o10: [81, 44], o11: [82, 54.6], o9: [71, 27],
    },
    ball: [76.4, 20.8],
    steps: [
      { title: t[5], ball: [77.4, 7], outlines: lines([...back, ...middle]), move: { h3: [76, 6.4], h8: [77.6, 17], h11: [86.4, 13.4], h6: [68, 25], o7: [81.4, 8.6], o2: [90.6, 12], o8: [82, 18], o5: [91.6, 21.6], o6: [82, 27], o4: [92, 30.6], o10: [82, 36], o3: [91, 39.6], o11: [83, 45.4], o9: [71, 18], h9: [88, 28], h10: [77, 47] } },
      { ball: [68.8, 25.6], move: { h6: [67.6, 25], o9: [71.6, 20], o7: [80, 10], h8: [76, 15.4], h7: [85, 63.6] } },
      { title: t[6], ball: [87.6, 62.8], add: [light('far', [76, 49], [104.4, 66], true)], move: { h7: [86.4, 62.4], h10: [80, 49.4], o11: [84, 51.6], o3: [90, 52], o4: [91.8, 41], o5: [92, 31.6], o2: [91, 22], o10: [82.6, 43], o6: [82.4, 34], o8: [82, 25], o7: [81, 16], h9: [89, 36], h11: [88, 19], h8: [79, 21], h6: [71, 32], h2: [74, 57.4], o9: [73, 30] } },
      { title: t[7], ball: [97.6, 49.6], add: [light('half', [84, 42.4], [104.4, 54])], via: { h10: [[89, 46]] }, move: { h10: [96.4, 49], h7: [88, 62.6], o3: [89, 56.4], o11: [82, 55.4], o4: [97, 42], o5: [98, 31], o2: [93.4, 21], h9: [96.4, 37], h11: [97, 25.6], h8: [87, 33], o6: [86, 38.6], o10: [87, 45.4], o8: [85, 27], o1: [102.8, 37], h6: [76, 34] } },
      { title: t[8], ball: [92.4, 35], move: { h8: [91, 34.4], o4: [100, 44], h9: [98.4, 39.4], o5: [98.6, 29.8], o6: [87, 37], h10: [96.8, 50] } },
      { title: t[9], seconds: 0.7, ball: [106.6, 31.6], move: { h8: [92, 34], o1: [102.8, 35.6], o5: [98.6, 30] } },
    ],
  });
}
