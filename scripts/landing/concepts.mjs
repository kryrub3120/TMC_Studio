/**
 * Five concepts of the Spanish positional school, one film each: read the opponent, then choose.
 * Places as in scenes.mjs; a film is one or two shots, each framed from close.
 */
import { board } from './scenes.mjs';
import { FREE, NIGHT, joined, light, lines, say } from './tactics.mjs';

const BACK = ['o2', 'o5', 'o4', 'o3'];
const film = (options) => board({ look: NIGHT, ...options });

const TITLES = {
  pl: {
    carry: ['Stoper z piłką', 'Prowadź, żeby przyciągnąć', 'Kto wyskoczy, ten zostawia wolnego'],
    third: ['Gra przez środek', 'Trzeci zawodnik', 'Zagraj do dalszego, żeby znaleźć bliższego'],
    fix: ['Dwóch na jednego', 'Zwiąż i podaj', 'Podanie dopiero wtedy, gdy obrońca się zdecyduje'],
    nine: ['Fałszywa dziewiątka', 'Stoper ma problem', 'Jedno zejście, dwa rozwiązania'],
    regain: ['Po stracie', 'Odbierz w pięć sekund', 'Najbliżsi do piłki, reszta zamyka podania'],
  },
  en: {
    carry: ['Centre-back on the ball', 'Carry it to attract', 'Whoever jumps leaves a man free'],
    third: ['Playing inside', 'The third man', 'Play to the far one to find the near one'],
    fix: ['Two against one', 'Fix and release', 'Pass only once the defender commits'],
    nine: ['False nine', 'The centre-back’s dilemma', 'One drop, two answers'],
    regain: ['After losing it', 'Win it back in five seconds', 'The nearest press, the rest close the passes'],
  },
  es: {
    carry: ['Central con balón', 'Conducir para atraer', 'Quien salta deja a uno libre'],
    third: ['Juego interior', 'El tercer hombre', 'Juega con el lejano para encontrar al cercano'],
    fix: ['Dos contra uno', 'Fijar y pasar', 'El pase, solo cuando el defensor se decide'],
    nine: ['Falso nueve', 'El dilema del central', 'Un apoyo, dos soluciones'],
    regain: ['Tras pérdida', 'Recupera en cinco segundos', 'Los cercanos al balón, el resto cierra pases'],
  },
};
const WORDS = {
  pl: {
    carry: ['Stoper ma czas', '1. Prowadź w wolne pole', 'Kto do mnie\nwyskoczy?', '2. Wyskoczył: kto jest wolny?', '3. Zagraj za jego plecy', '4. Stoper wyszedł: atakuj lukę', 'Gol'],
    third: ['Ósemka jest zasłonięta', 'Nie widzę\nósemki', '1. Zagraj do dalszego', '2. Zgraj do trzeciego', 'Dostaję przodem\ndo bramki', '3. Atakuj miejsce po stoperze', 'Gol'],
    fix: ['Boczny czeka', '1. Prowadź na obrońcę', 'Jeszcze nie\npodaję', '2. Związany: jest luka', '3. Podaj w lukę', '4. Wycofaj do wbiegającego', 'Gol'],
    nine: ['Zejdź między linie', 'Idzie za mną?', 'Został: odwróć się', 'Prowadź na obronę', 'Ta sama akcja', 'Teraz idzie', 'Idzie: atakuj jego miejsce', 'Gol'],
    regain: ['Atak przed polem karnym', 'Strata', '1. Najbliżsi do piłki', 'Pięć sekund!', '2. Reszta zamyka podania', '3. Odbierz', '4. Atakuj, zanim się ustawią', 'Gol'],
  },
  en: {
    carry: ['The centre-back has time', '1. Carry into free space', 'Who will\njump to me?', '2. He jumped: who is free?', '3. Play in behind him', '4. Centre-back out: attack the gap', 'Goal'],
    third: ['The eight is hidden', 'I can’t see\nthe eight', '1. Play to the far one', '2. Lay it off to the third', 'I get it\nfacing goal', '3. Attack where he left', 'Goal'],
    fix: ['The full-back waits', '1. Drive at the defender', 'Not passing\nyet', '2. Fixed: there is a gap', '3. Pass into the gap', '4. Cut back to the runner', 'Goal'],
    nine: ['Drop between the lines', 'Is he coming?', 'He stayed: turn', 'Drive at the defence', 'Same move again', 'Now he comes', 'He came: attack his space', 'Goal'],
    regain: ['Attack outside the box', 'Ball lost', '1. The nearest press', 'Five seconds!', '2. The rest close passes', '3. Win it', '4. Attack before they set up', 'Goal'],
  },
  es: {
    carry: ['El central tiene tiempo', '1. Conduce al espacio libre', '¿Quién me\nsalta?', '2. Ha saltado: ¿quién queda libre?', '3. Juega a su espalda', '4. Salió el central: ataca el hueco', 'Gol'],
    third: ['El ocho está tapado', 'No veo\nal ocho', '1. Juega con el lejano', '2. Descarga al tercero', 'La recibo\nde cara', '3. Ataca el hueco del central', 'Gol'],
    fix: ['El lateral espera', '1. Conduce hacia el defensor', 'Todavía no\nla paso', '2. Fijado: hay hueco', '3. Pasa al hueco', '4. Pase atrás al que llega', 'Gol'],
    nine: ['Baja entre líneas', '¿Viene conmigo?', 'Se quedó: gírate', 'Conduce hacia la defensa', 'La misma jugada', 'Ahora viene', 'Viene: ataca su espacio', 'Gol'],
    regain: ['Ataque en la frontal', 'Pérdida', '1. Los cercanos al balón', '¡Cinco segundos!', '2. El resto cierra pases', '3. Recupera', '4. Ataca antes de que se ordenen', 'Gol'],
  },
};

/** The centre-back carries the ball until someone jumps; the jump frees a man, and then another. */
function carry(lang) {
  const t = WORDS[lang].carry;
  const middle = ['o7', 'o8', 'o6', 'o11'];
  const second = { h10: [66, 49.4], h9: [75, 35], h8: [66, 24], h7: [76, 58], h11: [75, 11], o4: [70, 44.4], o5: [77.4, 31], o3: [77.4, 53.4], o2: [77, 17], o6: [58, 43], o8: [60, 31.6], o11: [61, 54], o7: [60, 16] };
  return [
    film({
      name: t[0], title: t[0], first: { outlines: lines(middle, BACK) },
      start: { h4: [40, 24], h5: [40, 44], h6: [48, 34], h2: [54, 61], h3: [52, 9], h8: [66, 24], h10: [66, 43], h9: [74.6, 34.6], h7: [75, 58], h11: [74, 11], o9: [48.6, 27], o10: [48.6, 40], o7: [60, 14], o8: [60, 28], o6: [60, 39], o11: [60, 52], o2: [77, 16], o5: [77, 29], o4: [77, 40], o3: [77, 53] },
      ball: [41.4, 44.4],
      steps: [
        { title: t[1], ball: [53.6, 47], outlines: lines(middle), add: [say('who', 'h5', t[2], [37, 51], 'thought')], move: { h5: [52.2, 47], h4: [44, 27], h6: [47.6, 33.4], o10: [50, 42], o9: [49.4, 29.6], o6: [59.4, 40.6], o11: [60, 53] } },
        { title: t[3], ball: [53.8, 47], add: [light('free', [61, 37], [75, 51.6], true)], sees: ['h5'], move: { h5: [52.4, 47], o6: [56.6, 43.6], o11: [60.4, 54], h10: [66, 48], o8: [60, 31] } },
        { title: t[4], ball: [64.8, 49], add: [light('free', [61, 37], [75, 51.6], true)], sees: ['h10'], move: second },
      ],
    }),
    film({
      name: t[0], goalkeepers: ['o1'], sees: ['h10'], start: { ...second, o1: [101, 34] }, ball: [64.8, 49],
      steps: [
        { title: t[5], seconds: 1.7, ball: [89.4, 40.4], add: [light('hole', [75, 33], [93, 49], true)], via: { h9: [[76.4, 40.4]] }, move: { h9: [88, 40.4], o4: [72, 43.4], o5: [84, 34.6], o3: [83, 51], o2: [82, 20], h7: [85, 57], h11: [84, 13], h8: [73, 27], o8: [66, 32], o1: [100.6, 36] } },
        { title: t[6], seconds: 0.8, ball: [106.6, 31.8], sees: [], move: { h9: [90.4, 40], o1: [101.4, 36], o5: [87, 36] } },
      ],
    }),
  ];
}

/** The eight stands behind an opponent; the ball to the nine and back finds him facing the goal. */
function third(lang) {
  const t = WORDS[lang].third;
  const after = { h8: [65.4, 27.4], h9: [71, 34.4], h10: [66, 44], h11: [77, 13], h7: [77, 55], o5: [74.4, 34.6], o4: [78, 42], o3: [78, 52], o2: [78, 18], o8: [61, 31.4], o6: [62, 39], h6: [55, 34] };
  return [
    film({
      name: t[0], title: t[0], sees: ['h6'],
      first: { add: [say('hid', 'h6', t[1], [43, 40], 'thought')], outlines: lines(['o8', 'o6']) },
      start: { h6: [51, 34.6], h8: [61, 26], h10: [62, 45], h9: [73.4, 35], o8: [56.4, 30.6], o6: [57, 40], o9: [46, 29], o5: [77, 33], o4: [77.4, 42], o7: [59, 18] },
      ball: [52.4, 34.8],
      steps: [
        { title: t[2], ball: [68.6, 34.8], sees: ['h6'], outlines: joined(FREE, ['h6', 'h9']), move: { h9: [70, 35], o5: [73.4, 35], h8: [63.4, 26.4], o8: [58, 32], o6: [58.6, 39.4], h10: [64, 45] } },
        { title: t[3], ball: [66.6, 28.4], sees: ['h8'], outlines: joined(FREE, ['h6', 'h9', 'h8']), add: [say('face', 'h8', t[4], [68, 13])], move: { h8: after.h8, h9: after.h9, o5: after.o5, o4: after.o4, o8: after.o8, o6: after.o6, h10: after.h10, h6: [53, 34.4], o7: [61, 18] } },
      ],
    }),
    film({
      name: t[0], goalkeepers: ['o1'], sees: ['h8'], start: { ...after, o1: [101, 34] }, ball: [66.6, 28.4],
      steps: [
        { title: t[5], seconds: 1.6, ball: [91, 28.6], add: [light('hole', [78, 21], [95, 37], true)], via: { h11: [[80, 17], [84, 24]] }, move: { h11: [89.6, 28], o2: [85, 22.4], o5: [77.6, 34], o4: [85, 38], o3: [84, 50], h7: [87, 53], h9: [76, 37.4], h8: [70, 28], h10: [76, 45], o6: [68, 38], o8: [65, 31.6], h6: [60, 34], o1: [101, 33] } },
        { title: t[6], seconds: 0.8, ball: [106.6, 36.4], sees: [], move: { h11: [92, 28.4], o1: [101.8, 32.4], o4: [90, 37] } },
      ],
    }),
  ];
}

/** Two against one: the winger keeps the ball until the full-back is his, then finds the runner. */
function fix(lang) {
  const t = WORDS[lang].fix;
  return film({
    name: t[0], title: t[0], goalkeepers: ['o1'], first: { sees: ['h7'] },
    start: { h7: [72, 59], h2: [64, 50], h10: [72, 38], h9: [85, 35], h11: [84, 21], o3: [84, 56], o11: [71, 53], o4: [88, 44], o5: [88, 33], o2: [88, 23], o6: [77, 43], o8: [77, 32], o1: [102, 36] },
    ball: [73.4, 58.8],
    steps: [
      { title: t[1], ball: [80, 58.4], sees: ['h7'], add: [say('wait', 'h7', t[2], [58, 57.4])], move: { h7: [78.6, 58.6], h2: [69, 50], o3: [84, 58], o11: [74, 55], o4: [88, 44.4], h10: [73, 38] } },
      { title: t[3], ball: [82.2, 58.2], sees: ['h7'], outlines: lines(['o3', 'o4']), add: [light('gap', [83, 45], [99, 57], true)], move: { h7: [80.8, 58.6], o3: [84.2, 60.2], h2: [77, 51.4], o11: [76.6, 56] } },
      { title: t[4], ball: [94, 51.4], sees: ['h2'], add: [light('gap', [83, 45], [99, 57], true)], move: { h2: [92.6, 51.4], h7: [82, 59], o3: [87, 57], o4: [95.6, 47.6], h9: [92, 36], o5: [94, 33.6], h10: [82, 39], h11: [92, 24], o2: [94, 27], o6: [83, 43], o8: [82.6, 34], o1: [102.8, 38.6] } },
      { title: t[5], ball: [90.6, 40.8], sees: [], move: { h10: [89.2, 41], h2: [93.4, 52], o4: [96.4, 47], h9: [98, 41.6], o5: [97, 32.6], o6: [85.4, 43.8], o1: [103, 36.6] } },
      { title: t[6], seconds: 0.8, ball: [106.6, 32.2], move: { h10: [90.4, 40.6], o1: [103.2, 35.4] } },
    ],
  });
}

/** The nine comes short twice: the centre-back who stays gives time, the one who follows gives space. */
function nine(lang) {
  const t = WORDS[lang].nine;
  const start = { h8: [58, 26], h6: [56, 40], h9: [80, 34], h7: [80, 55], h11: [80, 13], h10: [68, 48], o8: [66, 26], o6: [66, 40], o5: [83.4, 30.4], o4: [83.4, 38.4], o3: [83, 51], o2: [83, 17], o1: [102, 34] };
  return [
    film({
      name: t[0], goalkeepers: ['o1'], start, ball: [59.4, 26.4],
      steps: [
        { title: t[0], ball: [59.4, 26.4], sees: ['h9'], outlines: lines(['o5', 'o4']), add: [say('q', 'h9', t[1], [71, 22], 'thought')], move: { h9: [73, 34.6], o5: [82.6, 30.6], o4: [82.6, 38.4] } },
        { title: t[2], ball: [71.8, 34.4], sees: ['h9'], add: [light('time', [68, 28], [82, 42], true)], move: { h9: [73, 34.8], o8: [67.6, 28.6], o6: [67.6, 40.6], o5: [82, 31], o4: [82, 38.4] } },
        { title: t[3], ball: [79, 34.8], sees: ['h9'], outlines: lines(BACK), move: { h9: [77.6, 34.8], o8: [71.4, 30], o6: [71.4, 39.6], o5: [83.4, 31.4], o4: [83.4, 38], h7: [83, 54.6], h11: [83, 13.6], o3: [84, 50], o2: [84, 18], h10: [73, 47] } },
      ],
    }),
    film({
      name: t[0], title: t[4], goalkeepers: ['o1'], start, ball: [59.4, 26.4],
      steps: [
        { title: t[5], ball: [59.4, 26.4], outlines: lines(['h9', 'o5']), sees: ['h8'], move: { h9: [73, 35], o5: [76.4, 34], o8: [65.4, 32], o4: [83, 38.4] } },
        { title: t[6], seconds: 1.7, ball: [91.6, 28.4], add: [light('hole', [79, 21], [96, 36], true)], sees: [], via: { h11: [[82, 15.4], [86, 22.6]] }, move: { h11: [90.2, 28], o2: [87, 21.4], o4: [87, 36.6], o5: [79, 33], o3: [86, 48], h7: [88, 53], h9: [76, 38], o1: [101.4, 32.6], h8: [62, 27] } },
        { title: t[7], seconds: 0.8, ball: [106.6, 36.2], move: { h11: [92.4, 28.4], o1: [102, 32.4], o4: [91.4, 36] } },
      ],
    }),
  ];
}

/** The ball is lost: three round it, the others on the nearest passes, then forward at once. */
function regain(lang) {
  const t = WORDS[lang].regain;
  return film({
    name: t[0], title: t[0], goalkeepers: ['o1'],
    start: { h10: [73, 41], h8: [70, 30], h6: [62, 38], h7: [80, 53], h9: [85, 35], h11: [81, 19], h2: [66, 54], o6: [78, 39], o8: [79, 28], o4: [89, 40], o5: [89, 31], o3: [87, 50], o2: [87, 21], o11: [73, 49], o9: [63, 31], o1: [102, 35] },
    ball: [74.4, 40.8],
    steps: [
      { title: t[1], seconds: 0.8, ball: [77.6, 38.2], move: { o6: [78.6, 38.8], h10: [74.4, 41.2] } },
      { title: t[2], seconds: 1, ball: [78, 37], outlines: joined(FREE, ['h8', 'h10', 'h9', 'h8']), add: [say('five', 'h10', t[3], [56, 44])], move: { o6: [78.8, 38], h10: [76, 40.6], h8: [75, 34.6], h9: [81.6, 35.6], h11: [80, 21] } },
      { title: t[4], ball: [78, 36.8], outlines: joined(FREE, ['h6', 'o9'], ['h2', 'o11'], ['h11', 'o8']), move: { h6: [65.4, 33.4], h2: [71.4, 51.6], h11: [79, 24.6], o11: [74, 48.4], o9: [63, 30.4], o6: [78.8, 38.2] } },
      { title: t[5], seconds: 0.7, ball: [80.6, 34.8], move: { h9: [81.4, 33.8], o6: [78, 38.4], h8: [75.6, 34.4] } },
      { title: t[6], seconds: 1.4, ball: [94, 45.6], add: [light('open', [84, 41], [99, 54], true)], via: { h7: [[86, 54]] }, move: { h7: [92.8, 46], o3: [88.6, 49.4], o4: [91, 39], o5: [90, 31.6], h9: [87, 35], h11: [86, 23], o2: [89, 22.6], h10: [82, 42], o1: [101.8, 37.6] } },
      { title: t[7], seconds: 0.8, ball: [106.6, 33], move: { h7: [94.6, 45.4], o1: [102.6, 37] } },
    ],
  });
}

const FILMS = { carry, third, fix, nine, regain };
export const CONCEPTS = Object.fromEntries(Object.keys(FILMS).map((name) => [name, { scene: FILMS[name], title: (lang) => TITLES[lang][name] }]));
