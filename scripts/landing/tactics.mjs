/**
 * Tactical films, one concept each, with a title slide. Same rules as in scenes.mjs:
 * d = metres from the left goal line, w = across the pitch. The action keeps within
 * 54 m across, or the app shows the whole pitch instead of the close-up.
 */
import { at, board } from './scenes.mjs';

/** A calm, darker look for the tactical film; every colour can be chosen in the app. */
export const NIGHT = {
  pitch: { theme: 'custom', primaryColor: '#1f4a38', stripeColor: '#1b4232', lineColor: 'rgba(255, 255, 255, 0.55)' },
  teams: {
    home: { name: 'A', primaryColor: '#f8fafc', secondaryColor: '#0b1220', goalkeeperColor: '#facc15' },
    away: { name: 'B', primaryColor: '#be123c', secondaryColor: '#ffffff', goalkeeperColor: '#7c3aed' },
  },
  player: { radius: 15 },
  // The ten looks over the shoulder while the body stays open.
  separateVision: true,
};
export const PRESS = '#fb7185';
export const FREE = '#facc15';
/** A bright area to look at, from one corner to the other. */
export const light = (id, [d1, w1], [d2, w2], noDim = false) => ({
  id, type: 'zone', shape: 'rect', position: at([d1, w1]), width: (d2 - d1) * 10, height: (w2 - w1) * 10,
  fillColor: FREE, opacity: 0.2, borderStyle: 'dashed', borderColor: FREE, borderWidth: 2, spotlight: true, noDim,
});
/** One line from player to player, not a shape around them. */
export const joined = (color, ...groups) => groups.flatMap((players) => players.slice(1).map((id, i) => ({ players: [players[i], id], color })));
export const lines = (...groups) => joined(PRESS, ...groups);
/** Words of the coach beside a player; `thought` is what the player sees. */
export const say = (id, anchorId, content, place, bubble = 'speech') => ({
  id, type: 'text', content, position: at(place), anchorId, bubble, fontSize: 18, fontFamily: 'Inter', color: '#ffffff', bold: true, italic: false, ...PLATE[bubble],
  // The camera frames this width too; without it the app guesses one line and shows the whole pitch.
  boxWidth: Math.max(...content.split('\n').map((line) => line.length)) * 10,
});

const PLATE = { thought: { backgroundColor: '#ffffff', borderColor: '#cbd5e1' }, speech: { backgroundColor: '#ffffff', borderColor: '#cbd5e1' } };

/** Title slides: what is trained, against what or how, and the concept. */
const TITLES = {
  pl: {
    high: ['Budowanie', 'kontra wysoki blok', 'Koncept: trzeci zawodnik'],
    low: ['Budowanie', 'kontra niski blok', 'Koncept: zmiana strony'],
    striker: ['Napastnik', 'Atak za plecy', 'Koncept: piłka zamknięta, piłka otwarta'],
    lose: ['Skrzydłowy', 'Zerwanie krycia', 'Koncept: ruch do piłki i od piłki'],
    inside: ['Skrzydłowy', 'Zejście do środka', 'Koncept: obieg robi miejsce'],
    target: ['Otwarcie pod presją', 'Target man', 'Koncept: długa piłka, zgranie, atak przestrzeni'],
    attract: ['Budowanie 1-4-2-4', 'Przyciągnij i zaatakuj', 'Krótko, między linie, za plecy, pole karne'],
    wide: ['Otwarcie od bramki', 'Budowanie 1-4-2-4', 'Koncept: szeroka czwórka przyciąga rywala'],
  },
  // Only the film on the home page is in three languages.
  en: {
    attract: ['1-4-2-4 build-up', 'Attract and attack', 'Short, between the lines, in behind, the box'],
    wide: ['Playing out from goal', '1-4-2-4 build-up', 'Concept: a wide back four draws them in'],
  },
  es: {
    attract: ['Salida en 1-4-2-4', 'Atraer para atacar', 'En corto, entre líneas, a la espalda, al área'],
    wide: ['Saque de puerta', 'Salida en 1-4-2-4', 'Concepto: cuatro abiertos atraen al rival'],
  },
};
const WORDS = {
  pl: {
    attract: { shape: 'Ustawienie 1-4-2-4', short: '1. Przyciągnij krótko', wait: 'Czekaj,\naż podejdą', six: 'Sześciu poszło w pressing', between: '2. Zejdź między linie', drop: 'Nikt za mną\nnie idzie', through: 'Zagraj przez pressing', come: '3. Zerwij krycie', pull: 'Do piłki:\nwyciągam obrońcę', behind: 'Atakuj plecy', box: '4. Uzupełnij pole karne', fill: 'Wbiegam przed\nstopera', cut: 'Dograj', goal: 'Gol' },
    high: ['Wysoki blok', 'Przyciągnij pressing', 'Znajdź trzeciego', 'Zagraj między linie'],
    low: ['Niski blok', 'Przestrzeń między liniami', 'Przeciąż jedną stronę', 'Skanuj przed przyjęciem', 'Zmień stronę', 'Wejdź w półprzestrzeń', 'Wycofaj', 'Gol', 'Pozycjonuj się\nmiędzy liniami', 'Daleka strona\njest wolna'],
    striker: ['Piłka zamknięta', 'Piłka otwarta', 'Atakuj plecy', 'Gol', 'Podający pod presją:\nzostaję', 'Ma czas i widzi:\nruszam'],
    lose: ['Skrzydłowy jest kryty', 'Ruch do piłki', 'Ruch od piłki', 'Dogranie', 'Gol', 'Wyciągnij\nobrońcę'],
    inside: ['Jeden na jeden', 'Obieg robi miejsce', 'Zejście do środka', 'Strzał w długi róg', 'Zabieram\nbocznego'],
    target: ['Nie da się otworzyć', 'Krótko do obrońcy', 'Długa na napastnika', 'Zgranie', 'Atakuj przestrzeń', 'Jest presja:\ngram długą'],
    wide: ['Ustawienie 1-4-2-4', 'Szeroka czwórka przyciąga', 'Środek jest pusty', 'Zagraj przez pressing', 'Czterech na czterech', 'Atakuj za plecy', 'Czekaj,\naż podejdą'],
  },
  en: {
    attract: { shape: '1-4-2-4 shape', short: '1. Play short to attract', wait: 'Wait until\nthey come', six: 'Six have gone to press', between: '2. Drop between the lines', drop: 'Nobody\nfollows me', through: 'Play through the press', come: '3. Lose your marker', pull: 'To the ball:\nI pull him out', behind: 'Attack the space behind', box: '4. Fill the box', fill: 'In front of\nthe centre-back', cut: 'Cut it back', goal: 'Goal' },
    wide: ['1-4-2-4 shape', 'The wide four draws them in', 'The middle is empty', 'Play through the press', 'Four against four', 'Attack the space behind', 'Wait until\nthey come'],
  },
  es: {
    attract: { shape: 'Dibujo 1-4-2-4', short: '1. Juega en corto para atraer', wait: 'Espera a\nque vengan', six: 'Seis han saltado a presionar', between: '2. Baja entre líneas', drop: 'Nadie\nme sigue', through: 'Supera la presión', come: '3. Desmárcate', pull: 'Al balón:\narrastro al defensa', behind: 'Ataca la espalda', box: '4. Llena el área', fill: 'Por delante\ndel central', cut: 'Pase atrás', goal: 'Gol' },
    wide: ['Dibujo 1-4-2-4', 'Cuatro abiertos atraen', 'El centro queda libre', 'Supera la presión', 'Cuatro contra cuatro', 'Ataca la espalda', 'Espera a\nque vengan'],
  },
};

/** Building up against a high press: the goalkeeper's pass, the bait, the third man, between the lines. */
function high(lang) {
  const t = WORDS[lang].high;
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
      { title: t[2], ball: [30.6, 37], add: [light('third', [24.5, 32], [36, 42.6])], move: { h6: [29.2, 36.4], o8: [37, 39], o9: [21, 38], o10: [21.6, 43.6], h9: [53, 35], o4: [58, 38], h8: [48, 20], h11: [58, 7.6], h10: [35.4, 48.6] } },
      { title: t[3], ball: [51.6, 20.8], add: [light('gap', [41, 11], [58.4, 50], true)], outlines: lines(back), move: { h8: [50.2, 20.4], h6: [31, 36], o8: [35.6, 39], o5: [60, 26], o2: [60.6, 13], h11: [60, 7.4], o7: [34, 17], h3: [31, 7.6], h9: [54, 38], o4: [58.6, 39] } },
    ],
  });
}

/** Breaking a low block: overload, switch, the run through the half-space, the cut-back. */
function low(lang) {
  const t = WORDS[lang].low;
  const back = ['o2', 'o5', 'o4', 'o3'];
  const middle = ['o7', 'o8', 'o6', 'o10', 'o11'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['o1'], sees: [],
    first: { outlines: lines(back, middle) },
    start: {
      h4: [60, 22], h5: [60, 42], h6: [67, 30], h2: [68, 57], h3: [74, 9.4], h8: [74, 21], h11: [85, 12], h9: [88, 36], h10: [73, 45], h7: [82, 62],
      o1: [102.6, 34], o2: [92, 18], o5: [93, 28.6], o4: [93, 38.4], o3: [92, 48], o7: [80, 14], o8: [79, 24.4], o6: [79, 34], o10: [79, 44], o11: [80, 54], o9: [71.4, 34],
    },
    ball: [68.4, 30.8],
    steps: [
      // The second and the third line, and the eight who goes in between.
      { title: t[1], ball: [75.4, 10], outlines: lines(back, middle), add: [light('between', [81.4, 13], [90.4, 46], true), say('go', 'h8', t[8], [95.4, 10])],
        move: { h8: [85.6, 25], h11: [87, 11.6], h6: [67, 25], o7: [80.8, 10.4], o8: [79, 20], o6: [79, 29.6], o10: [79, 39.4], o11: [80, 49.4], o2: [92, 15], o5: [93, 24], o4: [93, 34], o3: [92, 43.6], o9: [74, 27] } },
      { title: t[2], ball: [85.8, 19.8], sees: ['h10'], outlines: lines(back, middle),
        move: { h8: [84.6, 19.2], h3: [76.4, 9], h6: [68, 20], h9: [87.4, 29.6], h10: [73.4, 43], h11: [88, 9.6], h2: [70, 57], o7: [81.8, 11.4], o8: [80, 20.4], o6: [77.8, 27], o10: [82.6, 36], o11: [81, 43], o2: [92, 13.6], o5: [91.4, 21.4], o4: [92, 30], o3: [91.4, 38.4], o9: [72.4, 24.4] } },
      // Looks at the ball side, then over the shoulder at the free side, before the ball comes.
      { title: t[3], seconds: 2.2, ball: [85.8, 19.8], sees: ['h10'], looks: { h10: { gazePath: [-55], gaze: 95 } }, add: [light('far', [77, 49], [104.4, 63], true), say('sees', 'h10', t[9], [55, 51], 'thought')],
        move: { h7: [84, 62], h10: [73.6, 42], h2: [72, 56], o3: [91.4, 38], o9: [73.4, 24] } },
      { ball: [74.8, 42.6], sees: ['h10'], looks: { h10: { gaze: 0 } }, add: [light('far', [77, 49], [104.4, 63], true)], move: { h10: [73.6, 42], h7: [85, 62], h8: [84, 21], h2: [75, 54.6], o10: [82, 38.6], o11: [80.6, 45], o9: [72.4, 30], o6: [77.4, 30] } },
      { title: t[4], ball: [87.6, 62.4], sees: ['h10'], outlines: lines(back), move: { h7: [86.4, 62], h2: [81, 52.4], o11: [84.6, 50], o3: [90.4, 52.4], o4: [92, 41], o5: [92, 31.6], o2: [91.4, 22], o10: [82, 42], o6: [81.6, 34], o8: [81.4, 25.6], o7: [81, 17], h9: [89, 37], h11: [89, 16], h8: [82.6, 29], h6: [71, 30], o9: [73, 36] } },
      { title: t[5], ball: [97.6, 49.6], add: [light('half', [84, 42.4], [104.4, 54])], via: { h2: [[89, 47]] }, move: { h2: [96.4, 49], h7: [88, 62], o3: [89, 56.6], o11: [83, 55], o4: [98.6, 42.6], o5: [98, 31], o2: [93.4, 21], h9: [96.4, 37], h11: [97, 25.6], h8: [87, 32], o6: [85, 38], o10: [86, 45.4], o8: [84, 27], o1: [102.8, 37], h6: [75, 32], h10: [77, 44] } },
      { title: t[6], ball: [92.4, 35], move: { h8: [91, 34.4], o4: [100, 44], h9: [98.4, 39.4], o5: [98.6, 29.8], o6: [86.4, 37], h2: [96.8, 50] } },
      { title: t[7], seconds: 0.7, ball: [106.6, 31.6], move: { h8: [92, 34], o1: [102.8, 35.6], o5: [98.6, 30] } },
    ],
  });
}

/** When to run behind: not while the passer is pressed, at once when the ball is open. */
function striker(lang) {
  const t = WORDS[lang].striker;
  const back = ['o2', 'o5', 'o4', 'o3'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['o1'],
    first: { sees: ['h6'], outlines: lines(back), add: [say('stay', 'h9', t[4], [81, 19], 'thought')] },
    start: { h5: [43, 40], h6: [54, 30], h8: [57, 46], h7: [70, 57], h11: [70, 11], h9: [71, 34], o9: [51, 41], o6: [57.4, 31], o8: [61, 44], o2: [75, 14], o5: [76, 28], o4: [76, 40], o3: [75, 54], o1: [100, 34] },
    ball: [52.4, 30.2],
    steps: [
      { title: t[1], ball: [44.8, 40.4], sees: ['h5'], outlines: lines(back), add: [say('go', 'h9', t[5], [81, 19], 'thought')], move: { h5: [43.4, 40], h9: [68, 36.4], o4: [73.6, 38.6], o5: [75.4, 28], o6: [55, 33], o9: [52, 38], h6: [52, 25] } },
      { title: t[2], ball: [91.2, 39.6], sees: [], add: [light('behind', [77, 22], [99, 48], true)], via: { h9: [[71, 43], [78, 43.6]] }, move: { h9: [90, 39], o4: [84.4, 40.4], o5: [85, 32], o3: [82, 51], o2: [82, 17], h7: [82, 56], h11: [81, 12], h8: [68, 45], o8: [66, 49.6], o1: [99, 35.4] } },
      { title: t[3], seconds: 0.8, ball: [106.6, 37], move: { h9: [92, 39], o1: [99.4, 34.4], o4: [87, 41.4], o5: [89, 33] } },
    ],
  });
}

/** Towards the ball to bring the marker along, then away from it, in behind. */
function lose(lang) {
  const t = WORDS[lang].lose;
  const back = ['o5', 'o4', 'o3'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['o1'],
    first: { outlines: lines(back) },
    start: { h2: [56, 57], h6: [53, 40], h7: [77, 60], h10: [66, 45], h9: [79, 37], h11: [80, 17], o11: [63, 52], o6: [69, 41], o3: [80, 57.4], o4: [83, 42], o5: [83, 29], o2: [84, 21], o1: [101, 35] },
    ball: [57.6, 57.6],
    steps: [
      { title: t[1], ball: [57.6, 57.6], add: [light('left', [76, 49], [98, 65], true), say('pull', 'h7', t[5], [66, 64])], move: { h7: [67.6, 60], o3: [71.4, 58.6], o11: [62, 53], h9: [80, 36] } },
      { title: t[2], ball: [89.6, 59], add: [light('left', [76, 49], [98, 65], true)], via: { h7: [[67.4, 63], [73, 63.6]] }, move: { h7: [88.2, 58.4], o3: [80.6, 57], h9: [90, 37], o4: [89, 43], o5: [90, 32], o2: [89, 22], h11: [91, 17.6], h10: [80, 47], o6: [79, 42], h2: [62, 57], o1: [102, 36.6] } },
      { title: t[3], ball: [98.4, 35.6], move: { h9: [97, 35], h7: [89, 58.6], o3: [84.6, 57], o4: [92.4, 42.4], o5: [94, 29.6], o2: [92.6, 19], h11: [96, 23], h10: [87, 45], o6: [84, 40], o1: [102.6, 37.8] } },
      { title: t[4], seconds: 0.7, ball: [106.6, 32], move: { h9: [98.6, 35], o1: [102.8, 37] } },
    ],
  });
}

/** The full-back runs round the outside and takes a marker away; the winger comes inside and shoots. */
function inside(lang) {
  const t = WORDS[lang].inside;
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['o1'], sees: ['h7'],
    start: { h7: [73, 58], h2: [60, 58], h6: [58, 40], h10: [74, 44], h9: [86, 37], h11: [83, 20], o3: [78, 56.6], o11: [70, 51], o6: [78, 42.4], o4: [88, 41], o5: [88, 31], o2: [87, 20], o1: [102, 35.4] },
    ball: [74.6, 57.6],
    steps: [
      { title: t[1], ball: [75.4, 56], sees: ['h7'], add: [light('in', [79, 40], [92, 54], true), say('round', 'h2', t[4], [93, 47])], via: { h2: [[70, 63]] }, move: { h2: [84, 62], h7: [74, 56], o3: [81.4, 59], o11: [70, 51], h10: [70, 38], o6: [74, 40] } },
      { title: t[2], ball: [86.4, 45.4], sees: ['h7'], via: { h7: [[79, 51]] }, move: { h7: [85, 45.4], o3: [84.6, 54], h2: [90, 62], o11: [76, 49], o4: [89.6, 38], h9: [89.4, 33], o5: [92, 30], h11: [91, 17.6], o2: [91, 21.6], o6: [80, 41], h10: [76, 36], o1: [102.6, 37.6] } },
      { title: t[3], seconds: 0.9, ball: [106.6, 31.2], move: { h7: [86, 45], o1: [102.8, 36.8], o4: [90.4, 38.4] } },
    ],
  });
}

/** Everyone marked at the goal kick: short to draw them in, long to the striker, lay-off, run in behind. */
function target(lang) {
  const t = WORDS[lang].target;
  const press = ['o7', 'o9', 'o10', 'o11'];
  const back = ['o2', 'o5', 'o4', 'o3'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['h1'],
    first: { outlines: lines(press, ['o8', 'o6'], back) },
    start: { h1: [7, 34], h4: [13, 25], h5: [13, 44], h6: [25, 34], h8: [41, 26], h10: [43, 42], h11: [55, 17], h9: [57, 35], h7: [54, 52], o9: [20, 29], o10: [20, 40], o7: [27, 18], o11: [27, 52], o8: [30, 30.6], o6: [40, 38], o2: [60, 18], o5: [61, 29], o4: [61, 38], o3: [60, 51] },
    ball: [8.6, 34.6],
    steps: [
      { title: t[1], ball: [14.4, 44.8], outlines: lines(press), add: [say('long', 'h5', t[5], [1, 49], 'thought')], move: { h5: [13, 44.4], h1: [7, 36], o10: [17.6, 42.4], o9: [17, 33], o11: [22, 50], o7: [24, 22], h9: [55, 36], o4: [58.4, 37.4], h10: [45, 43], o6: [40, 41], h6: [25, 37], o8: [29, 34] } },
      { title: t[2], ball: [54.4, 37.4], move: { h9: [53, 36.8], o4: [56.4, 37.8], o5: [60, 30], h10: [46.4, 42], o6: [41.4, 43.6], h8: [46, 28], h7: [55, 51], h11: [56, 18], o3: [60.4, 50], o2: [60.4, 20], o11: [27, 49], o10: [21, 42] } },
      { title: t[3], ball: [48.6, 41.6], sees: ['h10'], move: { h10: [47.4, 41], h7: [57, 52], o4: [55, 38.6], o6: [43, 44.4], h9: [52.6, 36], h8: [49, 28], o3: [61, 48.4] } },
      { title: t[4], ball: [74.6, 47], sees: ['h10'], add: [light('space', [62, 26], [79, 54.6], true)], via: { h7: [[64, 53]] }, move: { h7: [73.4, 46.4], o3: [67.4, 48], o4: [62, 39], o5: [68, 32], o2: [67, 22], h11: [71, 21], h9: [60, 34], h8: [58, 29], h10: [50, 40.4] } },
    ],
  });
}

/** Four at the back stand wide from the goal kick; who comes to press leaves the middle empty. */
function wide(lang) {
  const t = WORDS[lang].wide;
  const four = ['h3', 'h4', 'h5', 'h2'];
  const front = ['h11', 'h9', 'h10', 'h7'];
  return board({
    name: t[0], title: t[0], look: NIGHT, goalkeepers: ['h1'],
    first: { outlines: joined(FREE, four, ['h6', 'h8'], front) },
    start: { h1: [7, 34], h4: [11, 21], h5: [11, 47], h3: [20, 9], h2: [20, 61], h6: [25, 27], h8: [25, 41], h11: [53, 10], h9: [55, 28], h10: [55, 40], h7: [53, 60], o9: [19, 30], o10: [19, 39], o7: [30, 15], o8: [31, 28.6], o6: [31, 39.4], o11: [30, 55], o2: [58, 13], o5: [59, 28.6], o4: [59, 39.4], o3: [58, 57] },
    ball: [8.6, 34.6],
    steps: [
      { title: t[1], ball: [12.4, 47.6], outlines: joined(FREE, four), add: [say('wait', 'h5', t[6], [7, 54])], move: { h5: [11, 47.4], h1: [7, 36], o10: [15.4, 44.4], o9: [16, 31], o11: [23, 57], o6: [28, 44], o8: [28, 29], o7: [25, 17], h8: [25, 45.6], h2: [21, 61.6] } },
      { title: t[2], ball: [8.8, 36.6], add: [light('gap', [31, 21], [55, 50], true)], move: { h1: [7.4, 36], o10: [13.8, 41], o9: [15, 30.6], h10: [47, 38], o4: [57.4, 39], o5: [59, 29], h9: [56.6, 24.4], h6: [25, 25] } },
      { title: t[3], ball: [42.6, 36.4], sees: ['h10'], move: { h10: [43.8, 36.2], o4: [54, 38], o10: [15, 40], o6: [31, 43], o8: [31, 30] } },
      { title: t[4], ball: [54.6, 35], sees: ['h10'], outlines: [...joined(FREE, front), ...lines(['o2', 'o5', 'o4', 'o3'])], move: { h10: [53, 34.6], h11: [60, 12], h9: [61.4, 25], h7: [61, 58], o4: [60.4, 36], o5: [64, 29], o2: [63, 15], o3: [63, 53], o6: [42, 40], o8: [42, 31], h8: [36, 45], h6: [36, 25] } },
      { title: t[5], ball: [72.4, 54], add: [light('behind', [63, 42], [73.6, 61], true)], via: { h7: [[66, 59.4]] }, move: { h7: [71, 53.6], o3: [67.2, 52.6], o4: [64, 39.6], o5: [68, 30], o2: [67, 18], h9: [70, 25], h11: [69, 13], h10: [57, 35] } },
    ],
  });
}

/**
 * The film of the home page, in four phases and three shots: play short to draw them in, the ten between
 * the lines, the seven loses the marker and runs in behind, the nine fills the box.
 */
function attract(lang) {
  const t = WORDS[lang].attract;
  const four = ['h3', 'h4', 'h5', 'h2'];
  const front = ['h11', 'h9', 'h10', 'h7'];
  // Where a shot ends, the next one begins, nearer to the ball.
  const received = { h10: [43.8, 36.2], h6: [28, 25], h8: [28, 46.6], h11: [56, 11], h9: [57, 25.6], h7: [57, 59.4], o6: [31, 42], o8: [31, 30], o4: [54, 38.4], o5: [59.6, 29], o2: [59.6, 13.6], o3: [60, 56] };
  const behind = { h7: [78, 54], h10: [57, 36], h9: [71, 26.4], h11: [70, 13], o3: [73.6, 52.6], o4: [69, 41], o5: [70, 31], o2: [69, 18.6] };
  return [
    board({
      name: t.shape, title: t.shape, look: NIGHT, goalkeepers: ['h1'],
      first: { outlines: joined(FREE, four, ['h6', 'h8'], front) },
      start: { h1: [7, 34], h4: [11, 21], h5: [11, 47], h3: [20, 9], h2: [20, 61], h6: [25, 27], h8: [25, 41], h11: [53, 10], h9: [55, 28], h10: [55, 40], h7: [53, 60], o9: [21, 30], o10: [21, 39], o7: [31, 15], o8: [33, 28.6], o6: [33, 39.4], o11: [31, 55], o2: [58, 13], o5: [59, 28.6], o4: [59, 39.4], o3: [58, 57] },
      ball: [8.6, 34.6],
      steps: [
        { title: t.short, ball: [12.4, 47.6], outlines: joined(FREE, four), add: [say('wait', 'h5', t.wait, [6, 54])], move: { h5: [11, 47.4], h1: [7, 36], o10: [15.6, 44.2], o9: [16.6, 32], o11: [23, 57], o6: [28, 44], o8: [28.6, 30], o7: [26, 16], h8: [25, 46.6], h2: [21, 61.6] } },
        { title: t.six, ball: [8.8, 36.6], outlines: lines(['o7', 'o9', 'o10', 'o11'], ['o8', 'o6']), move: { h1: [7.4, 36], o10: [13.8, 41], o9: [14.6, 31], o11: [22.4, 57.4], o7: [23, 13.4], o8: [26.6, 28.4], h6: [25, 25] } },
        { title: t.between, ball: [8.8, 36.6], sees: ['h10'], add: [light('gap', [31, 21], [55, 50], true), say('drop', 'h10', t.drop, [36, 42.4], 'thought')], move: { h10: [47, 37], o4: [57.4, 39], o5: [59, 29], h9: [56.6, 25] } },
        { title: t.through, ball: [42.6, 36.4], sees: ['h10'], move: { ...received, o10: [15, 40.6], o9: [15.4, 31] } },
      ],
    }),
    board({
      name: t.shape, look: NIGHT, sees: ['h10'],
      start: received, ball: [42.6, 36.4],
      steps: [
        { title: t.come, ball: [52.6, 35], add: [say('pull', 'h7', t.pull, [47, 57.6])], move: { h10: [51, 34.6], h7: [56, 52.6], o3: [60, 53.6], o4: [58.4, 37.4], o5: [62, 29.4], o2: [62, 15], h9: [61, 24.6], h11: [60, 11.6], h8: [36, 45], h6: [36, 26], o6: [39, 41], o8: [39, 30] } },
        { title: t.behind, seconds: 1.7, ball: [79.4, 54.4], add: [light('behind', [64, 43], [81, 62], true)], via: { h7: [[57.4, 57.4], [64, 60.4]] }, move: { ...behind, h6: [44, 28], h8: [44, 45], o6: [47, 41], o8: [47, 31] } },
      ],
    }),
    board({
      name: t.shape, look: NIGHT, goalkeepers: ['o1'],
      start: { ...behind, o1: [101, 35.4] }, ball: [79.4, 54.4],
      steps: [
        { title: t.box, seconds: 1.5, ball: [92, 52], add: [light('box', [93, 26], [103, 42], true), say('fill', 'h9', t.fill, [70, 23], 'thought')], move: { h7: [90.6, 51.6], o3: [86.6, 50], h9: [88, 32], h11: [87, 17], h10: [76, 38], o4: [87.6, 41], o5: [91.6, 29.6], o2: [88.6, 20.6], o1: [102.4, 37] } },
        { title: t.cut, ball: [97, 36.6], add: [light('box', [93, 26], [103, 42], true)], move: { h9: [95.6, 36], h7: [91.4, 51.6], o5: [95.6, 31.6], o4: [91.6, 40.4], h11: [95, 22], o2: [93, 20], h10: [85, 39], o3: [88, 49], o1: [103.2, 36.2] } },
        { title: t.goal, seconds: 0.7, ball: [106.6, 32], move: { h9: [97, 35.6], o1: [103.4, 35] } },
      ],
    }),
  ];
}

const FILMS = { attract, high, low, striker, lose, inside, target, wide };
/** Each film: the board and its title slide. */
export const TACTICS = Object.fromEntries(Object.keys(FILMS).map((name) => [name, { scene: FILMS[name], title: (lang) => TITLES[lang][name] }]));
