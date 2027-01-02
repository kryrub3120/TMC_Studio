/**
 * Boards behind the films on the TMC Studio home page. Places are in metres
 * (d = from the left goal line, w = across the pitch); 10 px = 1 m on the board.
 */
import { DEFAULT_PITCH_SETTINGS, DEFAULT_PLAYER_DEFAULTS, DEFAULT_TEAM_SETTINGS, PLAIN_PITCH_LINES, getPitchDimensions } from '../../packages/core/dist/index.js';

const DATE = '2026-12-22T00:00:00.000Z';
export const at = ([d, w]) => ({ x: Math.round(40 + d * 10), y: Math.round(40 + w * 10) });
/** `h7` = our 7, `o9` = their 9, `j10` = a neutral player. */
const TEAMS = { h: 'home', o: 'away', j: 'team3' };

/** Every step keeps the same players; `move` holds the new places, `via` the bends of the runs. */
export function board({ name, view = 'full', start, ball, steps, title, still = [], sees = [], goalkeepers = [], outline, turn = {}, portrait = false, look = {}, first = {} }) {
  // Standing pitch: the attack goes up.
  const put = portrait ? ([d, w]) => at([w, 105 - d]) : at;
  const orientation = portrait ? 'portrait' : 'landscape';
  let places = start;
  const plain = view === 'plain';
  const step = (index, label, ballAt, via = {}, line, { seconds, outlines, add = [], sees: seen = sees, looks = {} } = {}) => ({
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
        isGoalkeeper: goalkeepers.includes(id), showVision: seen.includes(id), ...looks[id],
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
    playerOrientationSettings: { enabled: true, showArms: look.arms ?? true, showVision: true, followBall: true, separateVision: look.separateVision ?? false, zoomThreshold: 40 },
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
export function touch(look) {
  return board({
    name: 'TMC Studio', look, goalkeepers: ['o1'],
    start: { h6: [45, 32], h8: [57, 20], h10: [60, 44], h11: [74, 10], h9: [73, 33], h7: [72, 57], o1: [101, 34], o2: [84, 14], o5: [83, 27], o4: [83, 40], o3: [84, 52], o6: [66, 28], o8: [68, 42] },
    ball: [62, 44.8],
    steps: [],
  });
}
