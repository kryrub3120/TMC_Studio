import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createDocument, DEFAULT_EXERCISE_DETAILS } from '@tmc/core';
import {
  buildExerciseSeed,
  buildSessionSeed,
  contentImportSource,
  importContent,
  isImportedDrill,
  PENDING_CONTENT_IMPORT_TTL_MS,
  savePendingContentImport,
  takePendingContentImport,
  parseContentImportPath,
  type ContentImportLabels,
  type DrillImportData,
} from './contentImport';

const labels: ContentImportLabels = {
  easier: 'Łatwiej',
  harder: 'Trudniej',
  variants: 'Warianty',
  area: 'Pole',
  setup: 'Ustawienie wyjściowe',
  playersCount: (count) => `zawodnicy: ${count}`,
};

const terms = [
  { list: 'rondo_goal', code: 'possession', label_pl: 'Utrzymanie piłki', label_en: 'Keeping possession', label_es: 'Conservación' },
  { list: 'rondo_goal', code: 'third_man', label_pl: 'Gra przez trzeciego', label_en: 'Third man', label_es: null },
  { list: 'rondo_type', code: 'positional', label_pl: 'Pozycyjne', label_en: 'Positional', label_es: 'Posicional' },
];

function rondo(overrides: Partial<DrillImportData> = {}): DrillImportData {
  return {
    drill: {
      id: 'd1', code: 'R-001', library: 'rondo', access: 'free', main_goal: 'possession', extra_goals: ['third_man'],
      rondo_details: [{ format: '4v2', rondo_type: 'positional', players: 6, work_min: 2, rest_min: 1, sets: 4 }],
      throwin_details: null,
    },
    translation: { locale: 'pl', title: 'Dziadek 4v2', summary: 'Cztery osoby na bokach.', area: '10×10 m', equipment: '1 piłka, 4 pachołki' },
    content: {
      description: 'Czterech na zewnątrz utrzymuje piłkę.', setup: null,
      coaching_points: ['Otwarta postawa', 'Podanie na lepszą nogę'], easier: ['Pole 12×12 m'], harder: ['Dwa kontakty'], variants: [],
    },
    board: null,
    terms,
    ...overrides,
  };
}

function boardWithStepNames() {
  const board = createDocument('R-001');
  // Two boards made a millisecond apart must still be equal.
  board.createdAt = board.updatedAt = '2026-12-30T12:00:00.000Z';
  board.steps = [
    { id: 's1', name: 'Ustawienie', names: { en: 'Setup', es: 'Colocación' }, elements: [], duration: 1000 },
    { id: 's2', name: 'Odbiór', names: { en: 'Win the ball' }, elements: [], duration: 1000 },
  ];
  return board;
}

describe('parseContentImportPath', () => {
  it('reads the drill code and the language', () => {
    expect(parseContentImportPath('/import/drill/r-001', '?lang=pl&utm_source=rondopedia'))
      .toEqual({ kind: 'drill', code: 'R-001', language: 'pl' });
    expect(parseContentImportPath('/import/drill/A-0012/', '?lang=de'))
      .toEqual({ kind: 'drill', code: 'A-0012', language: 'en' });
  });

  it('reads a training plan id', () => {
    expect(parseContentImportPath('/import/plan/0D9F5C1E-1111-4111-8111-111111111111', '?lang=es'))
      .toEqual({ kind: 'plan', id: '0d9f5c1e-1111-4111-8111-111111111111', language: 'es' });
    expect(parseContentImportPath('/import/plan/new', '?lang=es')).toBeNull();
  });

  it('keeps a request across sign-in once', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    } as unknown as Storage;
    savePendingContentImport({ kind: 'drill', code: 'A-002', language: 'pl' }, storage);
    expect(takePendingContentImport(storage)).toEqual({ kind: 'drill', code: 'A-002', language: 'pl' });
    expect(takePendingContentImport(storage)).toBeNull();
    storage.setItem('tmc-content-import', `{"kind":"drill","code":"../x","language":"pl","savedAt":${Date.now()}}`);
    expect(takePendingContentImport(storage)).toBeNull();
  });

  it('keeps the request in localStorage so the e-mail link tab can resume it', () => {
    const memory = () => {
      const values = new Map<string, string>();
      return {
        values,
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => { values.set(key, value); },
        removeItem: (key: string) => { values.delete(key); },
      };
    };
    const local = memory();
    const session = memory();
    vi.stubGlobal('localStorage', local);
    vi.stubGlobal('sessionStorage', session);
    try {
      savePendingContentImport({ kind: 'plan', id: '0d9f5c1e-1111-4111-8111-111111111111', language: 'es' });
      expect(session.values.size).toBe(0);
      expect(local.values.has('tmc-content-import')).toBe(true);
      expect(takePendingContentImport()).toEqual({ kind: 'plan', id: '0d9f5c1e-1111-4111-8111-111111111111', language: 'es' });
      expect(local.values.size).toBe(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('drops a request older than an hour', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    } as unknown as Storage;
    const savedAt = 1_000_000;
    savePendingContentImport({ kind: 'drill', code: 'R-001', language: 'pl' }, storage, savedAt);
    expect(takePendingContentImport(storage, savedAt + PENDING_CONTENT_IMPORT_TTL_MS)).toEqual({ kind: 'drill', code: 'R-001', language: 'pl' });
    savePendingContentImport({ kind: 'drill', code: 'R-001', language: 'pl' }, storage, savedAt);
    expect(takePendingContentImport(storage, savedAt + PENDING_CONTENT_IMPORT_TTL_MS + 1)).toBeNull();
    expect(values.size).toBe(0);
    // A request saved before this change (no timestamp) is not resumed.
    storage.setItem('tmc-content-import', '{"kind":"drill","code":"R-001","language":"pl"}');
    expect(takePendingContentImport(storage)).toBeNull();
  });

  it('ignores other paths and malformed codes', () => {
    expect(parseContentImportPath('/board', '')).toBeNull();
    expect(parseContentImportPath('/import/drill/x-001', '')).toBeNull();
    expect(parseContentImportPath('/import/drill/%E0%A4%A', '')).toBeNull();
  });
});

describe('isImportedDrill', () => {
  it('only skips automatic guidance for exercises with a saved drill origin', () => {
    expect(isImportedDrill()).toBe(false);
    expect(isImportedDrill(DEFAULT_EXERCISE_DETAILS)).toBe(false);
    expect(isImportedDrill({ ...DEFAULT_EXERCISE_DETAILS, sourceGraphicProjectId: 'graphic' })).toBe(false);
    expect(isImportedDrill({ ...DEFAULT_EXERCISE_DETAILS, sourceDrillCode: 'R-001' })).toBe(true);
  });
});

describe('buildExerciseSeed', () => {
  it('maps a rondo to the exercise fields', () => {
    const result = buildExerciseSeed(rondo(), labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.name).toBe('R-001 Dziadek 4v2');
    expect(result.seed.description).toBe('Cztery osoby na bokach.\n\nCzterech na zewnątrz utrzymuje piłkę.');
    expect(result.seed.board).toBeNull();
    expect(result.seed.exerciseDetails).toEqual({
      sourceDrillCode: 'R-001',
      durationMinutes: 11,
      intervalSets: 4,
      intervalWorkMinutes: 2,
      intervalRestMinutes: 1,
      players: '4v2 (zawodnicy: 6)',
      category: 'Pozycyjne',
      objective: 'Utrzymanie piłki, Gra przez trzeciego',
      organization: 'Pole: 10×10 m',
      coachingPoints: '• Otwarta postawa\n• Podanie na lepszą nogę',
      progression: 'Łatwiej:\n• Pole 12×12 m\n\nTrudniej:\n• Dwa kontakty',
      equipment: '1 piłka, 4 pachołki',
    });
  });

  it('falls back to English labels when Spanish is missing and keeps a valid diagram', () => {
    const board = createDocument('R-001');
    const data = rondo({ board, translation: { ...rondo().translation, locale: 'es' } });
    const result = buildExerciseSeed(data, labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.exerciseDetails.objective).toBe('Conservación, Third man');
    expect(result.seed.board?.steps).toEqual(board.steps);
  });

  it('drops a diagram that fails validation', () => {
    const result = buildExerciseSeed(rondo({ board: { steps: 'broken' } }), labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.board).toBeNull();
  });

  it('reports a Premium drill without readable content as locked', () => {
    const premium = rondo({ content: null });
    premium.drill = { ...premium.drill, access: 'premium' };
    expect(buildExerciseSeed(premium, labels)).toEqual({ status: 'locked' });
    expect(buildExerciseSeed(rondo({ content: null }), labels)).toEqual({ status: 'not_found' });
  });

  it('marks exercise seeds', () => {
    const result = buildExerciseSeed(rondo(), labels);
    expect(result.status === 'ok' && result.seed.type).toBe('exercise');
  });

  it('does not repeat the summary when the description equals it', () => {
    const data = rondo({
      translation: { ...rondo().translation, summary: 'Cztery osoby na bokach.' },
      content: { ...rondo().content!, description: '  CZTERY   osoby na bokach. ' },
    });
    const result = buildExerciseSeed(data, labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.description).toBe('CZTERY   osoby na bokach.');
    expect(result.seed.description.match(/cztery/gi)).toHaveLength(1);
  });

  it('does not repeat the summary when the description starts with it', () => {
    const data = rondo({
      translation: { ...rondo().translation, summary: 'Cztery osoby na bokach.' },
      content: { ...rondo().content!, description: 'Cztery osoby na bokach.\n\nCzterech na zewnątrz utrzymuje piłkę.' },
    });
    const result = buildExerciseSeed(data, labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.description).toBe('Cztery osoby na bokach.\n\nCzterech na zewnątrz utrzymuje piłkę.');
    expect(result.seed.description.match(/cztery osoby na bokach/gi)).toHaveLength(1);
  });

  it('keeps the summary and a different description separated by a blank line', () => {
    const result = buildExerciseSeed(rondo(), labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.description).toBe('Cztery osoby na bokach.\n\nCzterech na zewnątrz utrzymuje piłkę.');
  });

  it('uses 12 minutes and the players in action for a throw-in', () => {
    const data = rondo({
      drill: {
        id: 'd2', code: 'A-001', library: 'throwin', access: 'free', main_goal: 'keep_ball', extra_goals: [],
        rondo_details: null, throwin_details: { solution_type: 'short', players_in_action: 4 },
      },
    });
    const result = buildExerciseSeed(data, labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.exerciseDetails.sourceDrillCode).toBe('A-001');
    expect(result.seed.exerciseDetails.durationMinutes).toBe(12);
    expect(result.seed.exerciseDetails.intervalSets).toBeUndefined();
    expect(result.seed.exerciseDetails.players).toBe('zawodnicy: 4');
    expect(result.seed.exerciseDetails.category).toBe('short');
  });

  it('files a defending drill under its section', () => {
    const data = rondo({
      drill: {
        id: 'd3', code: 'D-001', library: 'defence', access: 'free', main_goal: 'win_ball', extra_goals: [],
        rondo_details: null, throwin_details: null,
        defence_details: { phase: 'low', format: '8v8', players: 16, work_min: 3, rest_min: 1, sets: 4 },
      },
      terms: [{ list: 'defence_phase', code: 'low', label_pl: 'Obrona niska', label_en: 'Low block', label_es: 'Bloque bajo' }],
    });
    const result = buildExerciseSeed(data, labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.exerciseDetails).toMatchObject({ sourceDrillCode: 'D-001', category: 'Obrona niska', players: '8v8 (zawodnicy: 16)' });
  });
});

describe('buildExerciseSeed step names', () => {
  it('translates step names for en and es and keeps Polish for pl, without names left on the project board', () => {
    const board = boardWithStepNames();
    const source = boardWithStepNames();
    const seed = (language: 'pl' | 'en' | 'es') => {
      const result = buildExerciseSeed(rondo({ board, translation: { ...rondo().translation, locale: language } }), labels);
      if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
      return result.seed.board;
    };
    const en = seed('en');
    const es = seed('es');
    const pl = seed('pl');
    expect(en?.steps.map((step) => step.name)).toEqual(['Setup', 'Win the ball']);
    expect(es?.steps.map((step) => step.name)).toEqual(['Colocación', 'Odbiór']);
    expect(pl?.steps.map((step) => step.name)).toEqual(['Ustawienie', 'Odbiór']);
    for (const result of [en, es, pl]) {
      expect(result?.steps.every((step) => !('names' in step))).toBe(true);
      expect(JSON.stringify(result)).not.toContain('"names"');
    }
    // The shared diagram is untouched.
    expect(source.steps[0].names).toEqual({ en: 'Setup', es: 'Colocación' });
    expect(JSON.stringify(board)).toBe(JSON.stringify(source));
  });

  it('keeps Polish names when names are missing or malformed and still imports the diagram', () => {
    const board = createDocument('R-001');
    board.steps = [
      { id: 's1', name: 'Ustawienie', elements: [], duration: 1000 },
      { id: 's2', name: 'Odbiór', elements: [], duration: 1000 },
      { id: 's3', name: 'Podanie i ruch', elements: [], duration: 1000 },
      { id: 's4', name: 'Odbiór przy linii', elements: [], duration: 1000 },
    ];
    (board.steps[0] as unknown as { names: unknown }).names = 'Setup';
    (board.steps[1] as unknown as { names: unknown }).names = null;
    (board.steps[2] as unknown as { names: unknown }).names = { en: 42, es: { text: 'Pase y movimiento' } };
    (board.steps[3] as unknown as { names: unknown }).names = ['Win it'];
    const result = buildExerciseSeed(rondo({ board, translation: { ...rondo().translation, locale: 'en' } }), labels);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.board?.steps.map((step) => step.name)).toEqual(['Ustawienie', 'Odbiór', 'Podanie i ruch', 'Odbiór przy linii']);
    expect(result.seed.board?.steps.every((step) => !('names' in step))).toBe(true);
  });
});

describe('contentImportSource', () => {
  it('names the library of the drill and where its Premium is sold', () => {
    const source = (code: string) => contentImportSource({ kind: 'drill', code, language: 'pl' }, null);
    expect(source('R-001')).toEqual({ name: 'Rondopedia', premiumHref: 'https://rondopedia.com/pl/premium/' });
    expect(source('A-001')).toEqual({ name: 'Throwinpedia', premiumHref: 'https://throwinpedia.com/pl/premium/' });
    expect(source('D-001')).toEqual({ name: 'Defensopedia', premiumHref: 'https://defensopedia.com/pl/premium/' });
  });
});

describe('importContent', () => {
  function fakeClient(tables: Record<string, unknown>) {
    const calls: Array<{ table: string; filters: Array<[string, unknown]> }> = [];
    const client = {
      from(table: string) {
        const call = { table, filters: [] as Array<[string, unknown]> };
        calls.push(call);
        const data = tables[table];
        const builder = {
          select: () => builder,
          eq: (column: string, value: unknown) => { call.filters.push([column, value]); return builder; },
          in: () => builder,
          maybeSingle: () => Promise.resolve({ data: data ?? null, error: null }),
          then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: data ?? [], error: null }).then(resolve),
        };
        return builder;
      },
    };
    return { client: client as unknown as SupabaseClient, calls };
  }

  it('returns not_found when the drill is not visible', async () => {
    const { client } = fakeClient({});
    await expect(importContent(client, { kind: 'drill', code: 'R-999', language: 'pl' }, labels, true))
      .resolves.toEqual({ status: 'not_found' });
  });

  it('falls back to another language when the requested one has no translation', async () => {
    const data = rondo();
    const { client, calls } = fakeClient({
      drills: data.drill,
      drill_translations: [{ ...data.translation, locale: 'en', title: 'Grandpa 4v2' }],
      drill_contents: data.content,
      drill_assets: { board_document: null },
      dictionary_terms: terms,
    });
    const result = await importContent(client, { kind: 'drill', code: 'R-001', language: 'es' }, labels, false);
    if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
    expect(result.seed.name).toBe('R-001 Grandpa 4v2');
    expect(result.seed.exerciseDetails.objective).toBe('Keeping possession, Third man');
    const contentCall = calls.find((call) => call.table === 'drill_contents');
    expect(contentCall?.filters).toContainEqual(['locale', 'en']);
  });

  it('uses the requested language for step names of an imported drill', async () => {
    const data = rondo();
    const board = boardWithStepNames();
    const { client } = fakeClient({
      drills: data.drill,
      drill_translations: [
        data.translation,
        { ...data.translation, locale: 'en', title: 'Grandpa 4v2' },
        { ...data.translation, locale: 'es', title: 'Abuelo 4v2' },
      ],
      drill_contents: data.content,
      drill_assets: { board_document: board },
      dictionary_terms: terms,
    });
    const expected = {
      pl: ['Ustawienie', 'Odbiór'],
      en: ['Setup', 'Win the ball'],
      es: ['Colocación', 'Odbiór'],
    } as const;
    for (const language of ['pl', 'en', 'es'] as const) {
      const result = await importContent(client, { kind: 'drill', code: 'R-001', language }, labels, false);
      if (result.status !== 'ok' || result.seed.type !== 'exercise') throw new Error(result.status);
      expect(result.seed.board?.steps.map((step) => step.name)).toEqual(expected[language]);
      expect(result.seed.board?.steps.every((step) => !('names' in step))).toBe(true);
    }
    expect(board.steps[0].names).toEqual({ en: 'Setup', es: 'Colocación' });
  });
});

describe('training plans', () => {
  const plan = {
    plan: {
      id: 'p1', name: 'Wtorek U12', plan_date: '2026-12-15', goal: 'possession', notes: 'Boisko B', library: 'rondo' as const,
      training_plan_items: [
        { position: 2, minutes: null, notes: null, custom_title: 'Gra 7v7', drill_id: null },
        { position: 1, minutes: 12, notes: 'Dwa kontakty', custom_title: null, drill_id: 'd1' },
        { position: 3, minutes: 8, notes: null, custom_title: null, drill_id: 'gone' },
      ],
    },
    drills: [{
      id: 'd1', code: 'R-001',
      drill_translations: [{ locale: 'en' as const, title: 'Grandpa 4v2' }, { locale: 'pl' as const, title: 'Dziadek 4v2' }],
      drill_assets: { board_document: createDocument('R-001') },
    }],
    terms,
    language: 'pl' as const,
  };

  it('maps a plan to a session with diagram snapshots and no exercise projects', () => {
    let next = 0;
    const result = buildSessionSeed(plan, () => `item-${++next}`);
    if (result.status !== 'ok' || result.seed.type !== 'session') throw new Error(result.status);
    expect(result.seed.name).toBe('Wtorek U12');
    expect(result.seed.sessionPlanDetails.date).toBe('2026-12-15');
    expect(result.seed.sessionPlanDetails.objectives).toBe('Utrzymanie piłki');
    expect(result.seed.sessionPlanDetails.organizationNotes).toBe('Boisko B');
    const items = result.seed.sessionPlanDetails.exercises ?? [];
    expect(items.map((item) => [item.name, item.durationMinutes, item.notes, item.projectId])).toEqual([
      ['R-001 Dziadek 4v2', 12, 'Dwa kontakty', 'content:R-001'],
      ['Gra 7v7', 10, '', 'content:block-2'],
    ]);
    expect(items[0].previewDocument?.name).toBe('R-001');
    expect(items[1].previewDocument).toBeUndefined();
  });

  it('translates step names in a plan diagram and removes names', () => {
    const board = boardWithStepNames();
    for (const [language, names] of [
      ['pl', ['Ustawienie', 'Odbiór']],
      ['en', ['Setup', 'Win the ball']],
      ['es', ['Colocación', 'Odbiór']],
    ] as const) {
      const data = {
        ...plan,
        language,
        drills: [{ ...plan.drills[0], drill_assets: { board_document: board } }],
      };
      const result = buildSessionSeed(data);
      if (result.status !== 'ok' || result.seed.type !== 'session') throw new Error(result.status);
      const preview = result.seed.sessionPlanDetails.exercises?.[0].previewDocument;
      expect(preview?.steps.map((step) => step.name)).toEqual(names);
      expect(preview?.steps.every((step) => !('names' in step))).toBe(true);
    }
    expect(board.steps[0].names).toEqual({ en: 'Setup', es: 'Colocación' });
  });

  it('keeps the default session date when the plan has none', () => {
    const result = buildSessionSeed({ ...plan, plan: { ...plan.plan, plan_date: null } });
    if (result.status !== 'ok' || result.seed.type !== 'session') throw new Error(result.status);
    expect(result.seed.sessionPlanDetails).not.toHaveProperty('date');
  });

  it('asks a guest to sign in before reading a private plan', async () => {
    const client = { from: () => { throw new Error('no request expected'); } } as unknown as SupabaseClient;
    await expect(importContent(client, { kind: 'plan', id: 'p1', language: 'pl' }, labels, false))
      .resolves.toEqual({ status: 'sign_in' });
  });
});
