import { defenceOptions } from './defence';
import type { Draft, Lang } from './types';

type Options = Record<string, Record<Lang, string>>;

// Codes and labels from public.dictionary_terms, also needed offline.
const lists = {
  rondo_goal: {
    possession: { pl: 'Utrzymanie piłki', en: 'Keeping possession', es: 'Mantener la posesión' },
    passing_receiving: { pl: 'Podania i przyjęcie', en: 'Passing and receiving', es: 'Pase y control' },
    between_lines: { pl: 'Gra między liniami / podanie przenikające', en: 'Playing between the lines (splitting pass)', es: 'Juego entre líneas / pase filtrado' },
    switch_width: { pl: 'Zmiana strony / szerokość', en: 'Switching play / width', es: 'Cambio de orientación / amplitud' },
    beat_press: { pl: 'Wyjście spod pressingu', en: 'Playing out of pressure', es: 'Salir de la presión' },
    press_win_ball: { pl: 'Pressing i odbiór', en: 'Pressing and winning the ball', es: 'Presión y recuperación' },
    transitions: { pl: 'Przejścia (obrona ↔ atak)', en: 'Transitions (defence ↔ attack)', es: 'Transiciones (defensa ↔ ataque)' },
    finishing: { pl: 'Wykończenie / strzał', en: 'Finishing / shooting', es: 'Finalización / tiro' },
    scanning: { pl: 'Orientacja i skanowanie', en: 'Scanning and awareness', es: 'Orientación y percepción' },
    warm_up: { pl: 'Rozgrzewka / aktywacja', en: 'Warm-up / activation', es: 'Calentamiento / activación' },
  },
  rondo_type: {
    classic: { pl: 'Klasyczne (keep-away)', en: 'Classic keep-away', es: 'Clásico (mantener el balón)' },
    positional: { pl: 'Pozycyjne', en: 'Positional', es: 'Posicional' },
    neutrals: { pl: 'Z neutralnymi (jokerami)', en: 'With neutral players', es: 'Con comodines' },
    transition: { pl: 'Z przejściem (transition)', en: 'Transition', es: 'Con transición' },
    goals: { pl: 'Z bramkami / wykończeniem', en: 'With goals / finishing', es: 'Con porterías / finalización' },
    three_team: { pl: 'Trzy drużyny', en: 'Three-team', es: 'Tres equipos' },
    pressing: { pl: 'Pressing / counterpressing', en: 'Pressing / counter-pressing', es: 'Presión / contrapresión' },
    multi_set: { pl: 'Zestaw kilku rond', en: 'Multi-rondo set', es: 'Serie de varios rondos' },
  },
  positional: {
    positional: { pl: 'Pozycyjne', en: 'Positional', es: 'Posicional' },
    non_positional: { pl: 'Apozycyjne', en: 'Non-positional', es: 'No posicional' },
    both: { pl: 'Obie', en: 'Both', es: 'Ambos' },
    unspecified: { pl: 'Nieokreślone', en: 'Undetermined', es: 'Sin especificar' },
  },
  field_shape: {
    square: { pl: 'kwadrat', en: 'Square', es: 'Cuadrado' },
    rectangle: { pl: 'prostokąt', en: 'Rectangle', es: 'Rectángulo' },
    circle: { pl: 'koło', en: 'Circle', es: 'Círculo' },
    diamond: { pl: 'romb', en: 'Diamond', es: 'Rombo' },
    hexagon: { pl: 'sześciokąt', en: 'Hexagon', es: 'Hexágono' },
    other: { pl: 'inny', en: 'Other', es: 'Otro' },
  },
  throwin_goal: {
    chance_shot: { pl: 'Sytuacja bramkowa / strzał', en: 'Goal chance / shot', es: 'Ocasión de gol / tiro' },
    cross_box_entry: { pl: 'Dośrodkowanie / wejście w pole karne', en: 'Cross / box entry', es: 'Centro / llegada al área' },
    possession: { pl: 'Utrzymanie posiadania', en: 'Keeping possession', es: 'Mantener la posesión' },
    territory: { pl: 'Zyskanie terenu', en: 'Gaining territory', es: 'Ganar terreno' },
    switch_escape: { pl: 'Zmiana strony / wyjście z presji', en: 'Switch / escaping pressure', es: 'Cambio de orientación / salir de la presión' },
    beat_press: { pl: 'Wyjście spod pressingu', en: 'Playing out of pressure', es: 'Salir de la presión' },
    second_ball: { pl: 'Druga piłka / kontrpressing', en: 'Second ball / counter-press', es: 'Segunda jugada / contrapresión' },
    surprise: { pl: 'Zaskoczenie (szybkie wznowienie)', en: 'Surprise (quick restart)', es: 'Sorpresa (reanudación rápida)' },
    technique_range: { pl: 'Technika i zasięg wrzutu', en: 'Throw technique and range', es: 'Técnica y alcance del saque' },
  },
  zone: {
    ultra_low: { pl: 'Ultraniska', en: 'Ultra-low (next to own box)', es: 'Muy baja (junto a nuestra área)' },
    low: { pl: 'Niska', en: 'Low (defensive third)', es: 'Baja (tercio defensivo)' },
    middle: { pl: 'Średnia', en: 'Middle (middle third)', es: 'Media (tercio medio)' },
    high: { pl: 'Wysoka', en: 'High (attacking third)', es: 'Alta (tercio ofensivo)' },
    several: { pl: 'Wiele stref', en: 'Several zones', es: 'Varias zonas' },
  },
  side: {
    left: { pl: 'Lewa', en: 'Left', es: 'Izquierda' },
    right: { pl: 'Prawa', en: 'Right', es: 'Derecha' },
    both: { pl: 'Obie', en: 'Both', es: 'Ambas' },
  },
  solution_type: {
    direct_long_box: { pl: 'Bezpośredni – długi w pole karne', en: 'Direct – long throw into the box', es: 'Directo – saque largo al área' },
    long_flick_behind: { pl: 'Długi – na zgranie / za linię obrony', en: 'Long – flick-on / in behind', es: 'Largo – prolongación / a la espalda de la defensa' },
    short_back: { pl: 'Krótki – do tyłu (utrzymanie)', en: 'Short – backwards (retain)', es: 'Corto – hacia atrás (conservar)' },
    short_forward_line: { pl: 'Krótki – do przodu wzdłuż linii', en: 'Short – forward down the line', es: 'Corto – hacia delante por la banda' },
    short_inside: { pl: 'Krótki – do środka', en: 'Short – inside', es: 'Corto – hacia dentro' },
    combination: { pl: 'Kombinacja (ściana / trzeci zawodnik)', en: 'Combination (wall pass / third man)', es: 'Combinación (pared / tercer hombre)' },
    switch_after: { pl: 'Zmiana strony po aucie', en: 'Switch of play after throw', es: 'Cambio de orientación tras el saque' },
    quick_throw: { pl: 'Szybki aut (zaskoczenie)', en: 'Quick throw (surprise)', es: 'Saque rápido (sorpresa)' },
    overload: { pl: 'Przeciążenie strefy (overload)', en: 'Overload near the ball', es: 'Sobrecarga cerca del balón' },
    technique: { pl: 'Technika wrzutu', en: 'Throwing technique', es: 'Técnica de saque' },
    multi_set: { pl: 'Zestaw kilku rozwiązań', en: 'Set of several solutions', es: 'Serie de varias soluciones' },
  },
  throw_direction: {
    forward: { pl: 'Do przodu', en: 'Forward', es: 'Hacia delante' },
    backward: { pl: 'Do tyłu', en: 'Backward', es: 'Hacia atrás' },
    inside: { pl: 'Do środka', en: 'Inside', es: 'Hacia dentro' },
    into_box: { pl: 'W pole karne', en: 'Into the box', es: 'Al área' },
    various: { pl: 'Różne', en: 'Various', es: 'Varias' },
  },
} satisfies Record<string, Options>;

export const CHOICE_FIELDS = [
  'phase', 'unit', 'zone', 'side', 'solutionType', 'throwDirection', 'rondoType', 'goal', 'positional', 'fieldShape', 'age', 'level',
] as const;
export type ChoiceField = (typeof CHOICE_FIELDS)[number];
type Choice = { field: ChoiceField; options: Options; required: boolean };

const choice = (field: ChoiceField, options: Options, required = true): Choice => ({ field, options, required });
const shared = [choice('age', defenceOptions.age), choice('level', defenceOptions.level)];

/** Dictionary fields of each library, in the order the editor shows them. */
export const CHOICES: Record<Draft['kind'], readonly Choice[]> = {
  rondo: [
    choice('rondoType', lists.rondo_type), choice('goal', lists.rondo_goal), ...shared,
    choice('positional', lists.positional, false), choice('fieldShape', lists.field_shape, false),
  ],
  throwin: [
    choice('zone', lists.zone), choice('side', lists.side), choice('solutionType', lists.solution_type),
    choice('goal', lists.throwin_goal), ...shared, choice('throwDirection', lists.throw_direction, false),
  ],
  defence: [
    choice('phase', defenceOptions.phase), choice('unit', defenceOptions.unit), choice('goal', defenceOptions.goal), ...shared,
  ],
};

export function hasOption(options: Options, code: unknown): code is string {
  return typeof code === 'string' && Object.prototype.hasOwnProperty.call(options, code);
}

export function choiceLabel({ field, options }: Choice, draft: Draft, lang: Lang): string {
  const code = draft[field];
  return hasOption(options, code) ? options[code]![lang] : '';
}

export type MissingKey = ChoiceField | 'title' | 'description' | 'players' | 'format' | 'steps' | 'coaching'
  | 'mistakes' | 'easier' | 'harder' | 'variants' | 'board';

const filled = (value: string | undefined) => Boolean(value?.trim());
const filledList = (items: readonly string[]) => items.some(filled);

/** Everything a drill still needs before it can be published. */
export function missingFields(draft: Draft): MissingKey[] {
  const missing: MissingKey[] = [];
  const need = (key: MissingKey, ok: boolean) => { if (!ok) missing.push(key); };
  need('title', filled(draft.title));
  need('description', filled(draft.description));
  const players = /^\d{1,2}$/.test(draft.players.trim()) ? Number(draft.players) : 0;
  need('players', draft.kind === 'throwin' ? players >= 1 && players <= 11 : players >= 2 && players <= 30);
  if (draft.kind === 'rondo') need('format', /^\d+(\+\d+)?v\d+(\+\d+)?$/.test(draft.format?.trim() ?? ''));
  if (draft.kind !== 'throwin') need('zone', filled(draft.zone));
  for (const item of CHOICES[draft.kind]) if (item.required) need(item.field, hasOption(item.options, draft[item.field]));
  need('steps', filledList(draft.steps));
  need('coaching', filledList(draft.coaching));
  need('mistakes', filledList(draft.mistakes));
  if (draft.kind === 'throwin') {
    need('variants', filledList(draft.variants));
  } else {
    need('easier', filledList(draft.easier));
    need('harder', filledList(draft.harder));
  }
  // A new board already holds a ball, so the ball alone is not a drawing.
  need('board', Boolean(draft.board?.steps.some((step) => step.elements.some((element) => element.type !== 'ball'))));
  return missing;
}
