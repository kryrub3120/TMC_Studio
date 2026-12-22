import type { Draft, Lang } from './types';

// Codes and labels from the Defensopedia dictionary, also needed offline.
export const defenceFields = ['phase', 'unit', 'goal', 'age', 'level'] as const;
export const defenceOptions = {
  phase: {
    goal_kick: {
      pl: 'Rzut od bramki rywala',
      en: 'Opponent goal kick',
      es: 'Saque de meta rival',
    },
    high: {
      pl: 'Obrona wysoka',
      en: 'High press',
      es: 'Presión alta',
    },
    middle_to_high: {
      pl: 'Skok ze średniej do wysokiej',
      en: 'Jump from mid to high',
      es: 'Salto de media a alta',
    },
    middle: {
      pl: 'Obrona średnia',
      en: 'Mid block',
      es: 'Bloque medio',
    },
    low_to_middle: {
      pl: 'Skok z niskiej do średniej',
      en: 'Jump from low to mid',
      es: 'Salto de baja a media',
    },
    low: {
      pl: 'Obrona niska',
      en: 'Low block',
      es: 'Bloque bajo',
    },
    box: {
      pl: 'Obrona pola karnego',
      en: 'Defending the box',
      es: 'Defensa del área',
    },
    transition: {
      pl: 'Przejście z ataku do obrony (lejek)',
      en: 'Attack-to-defence transition (funnel)',
      es: 'Transición ataque-defensa (embudo)',
    },
    individual: {
      pl: 'Zachowania indywidualne',
      en: 'Individual defending',
      es: 'Defensa individual',
    },
    goalkeeper: {
      pl: 'Rola bramkarza',
      en: 'The goalkeeper’s role',
      es: 'El papel del portero',
    },
  },
  unit: {
    player: {
      pl: 'Zawodnik',
      en: 'Single player',
      es: 'Un jugador',
    },
    back_line: {
      pl: 'Linia obrony',
      en: 'Back line',
      es: 'Línea defensiva',
    },
    midfield: {
      pl: 'Linia pomocy',
      en: 'Midfield line',
      es: 'Línea de medios',
    },
    front_line: {
      pl: 'Linia ataku',
      en: 'Front line',
      es: 'Línea de ataque',
    },
    two_lines: {
      pl: 'Dwie formacje',
      en: 'Two lines',
      es: 'Dos líneas',
    },
    team: {
      pl: 'Cały zespół',
      en: 'Whole team',
      es: 'Todo el equipo',
    },
    goalkeeper: {
      pl: 'Bramkarz z linią obrony',
      en: 'Goalkeeper and back line',
      es: 'Portero y línea defensiva',
    },
  },
  goal: {
    win_ball: {
      pl: 'Odbiór piłki',
      en: 'Winning the ball',
      es: 'Recuperar el balón',
    },
    steer: {
      pl: 'Kierowanie gry rywala',
      en: 'Steering the opponent',
      es: 'Orientar al rival',
    },
    protect_centre: {
      pl: 'Zamknięcie środka',
      en: 'Protecting the centre',
      es: 'Cerrar el centro',
    },
    compactness: {
      pl: 'Zwartość między formacjami',
      en: 'Compactness between lines',
      es: 'Compactar las líneas',
    },
    delay: {
      pl: 'Opóźnienie ataku',
      en: 'Delaying the attack',
      es: 'Temporizar',
    },
    counterpress: {
      pl: 'Kontrpressing po stracie',
      en: 'Counter-pressing',
      es: 'Presión tras pérdida',
    },
    protect_depth: {
      pl: 'Obrona przestrzeni za plecami',
      en: 'Protecting the space behind',
      es: 'Proteger la espalda',
    },
    stop_shot: {
      pl: 'Blokowanie strzałów i dośrodkowań',
      en: 'Blocking shots and crosses',
      es: 'Bloquear tiros y centros',
    },
    cover: {
      pl: 'Asekuracja i komunikacja',
      en: 'Cover and communication',
      es: 'Coberturas y comunicación',
    },
  },
  age: {
    u6_u8: {
      pl: 'U6–U8',
      en: 'U6–U8',
      es: 'U6–U8',
    },
    u9_u11: {
      pl: 'U9–U11',
      en: 'U9–U11',
      es: 'U9–U11',
    },
    u12_u13: {
      pl: 'U12–U13',
      en: 'U12–U13',
      es: 'U12–U13',
    },
    u14_u15: {
      pl: 'U14–U15',
      en: 'U14–U15',
      es: 'U14–U15',
    },
    u16_u19: {
      pl: 'U16–U19',
      en: 'U16–U19',
      es: 'U16–U19',
    },
    senior: {
      pl: 'Seniorzy',
      en: 'Senior',
      es: 'Sénior',
    },
    adult_amateur: {
      pl: 'Dorośli amatorzy',
      en: 'Adult amateurs',
      es: 'Adultos aficionados',
    },
  },
  level: {
    beginner: {
      pl: 'Podstawowy',
      en: 'Beginner',
      es: 'Básico',
    },
    intermediate: {
      pl: 'Średni',
      en: 'Intermediate',
      es: 'Intermedio',
    },
    advanced: {
      pl: 'Zaawansowany',
      en: 'Advanced',
      es: 'Avanzado',
    },
  },
};

export function defenceLabel(
  field: (typeof defenceFields)[number],
  code: string | undefined,
  lang: Lang,
) {
  return (
    Object.entries(defenceOptions[field]).find(([key]) => key === code)?.[1][
      lang
    ] ?? ''
  );
}

export function defenceCsv(draft: Draft, code: string) {
  if (draft.kind !== 'defence' || !/^D-\d{3}$/.test(code) || !draft.board) {
    throw new Error('Invalid defence export');
  }
  const clean = (items: string[]) =>
    items.map((item) => item.trim()).filter(Boolean);
  const steps = clean(draft.steps).map(
    (text, index) => `${index + 1}) ${text}`,
  );
  const row = {
    ID: code,
    Status: 'Gotowe',
    Dostęp: draft.access === 'premium' ? 'Premium' : 'Darmowe',
    'Nazwa PL': draft.title,
    Dział: defenceLabel('phase', draft.phase, 'pl'),
    Formacja: defenceLabel('unit', draft.unit, 'pl'),
    'Liczba graczy': draft.players,
    'Cel główny': defenceLabel('goal', draft.goal, 'pl'),
    Wiek: defenceLabel('age', draft.age, 'pl'),
    Poziom: defenceLabel('level', draft.level, 'pl'),
    'Wymiary pola': draft.zone,
    'Przebieg krok po kroku (PL)': [draft.description, ...steps].join('\n'),
    'Punkty coachingowe': clean(draft.coaching).join('; '),
    'Typowe błędy': clean(draft.mistakes).join('; '),
    'Progresja – łatwiej': clean(draft.easier).join('; '),
    'Progresja – trudniej': clean(draft.harder).join('; '),
    'Diagram TMC Studio (link / ID)': `content/admin-boards/${code}.json`,
  };
  const cell = (value: string) => {
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return [Object.keys(row), Object.values(row)]
    .map((line) => line.map(cell).join(','))
    .join('\r\n');
}
