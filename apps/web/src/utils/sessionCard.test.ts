import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { jsPDF } from 'jspdf';
import { DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import { buildSessionCard, clockAfter } from './sessionCard';
import { CONTENT_HEIGHT, layoutSession, PRINT_LAYOUTS, type Op, type PrintInput, type PrintLayout } from './sessionLayout';
import { measureWith, paintPages } from './sessionPrint';

const t = (key: string) => key.split('.').pop()!;
const item = (id: string, name: string, durationMinutes: number, notes = '') =>
  ({ id, projectId: id, name, durationMinutes, notes });
const plan = (patch: Partial<SessionPlanDetails>): SessionPlanDetails =>
  ({ ...DEFAULT_SESSION_PLAN_DETAILS, squadGroups: [], exercises: [], staffAssignments: [], ...patch });
const card = (details: SessionPlanDetails, projects: never[] = []) =>
  buildSessionCard({ name: 'Atak skrzydłem', details, projects, language: 'pl', t });

const font = (name: string) => readFileSync(new URL(`../assets/pdf-fonts/${name}.ttf`, import.meta.url)).toString('base64');
const fonts = { regular: font('Inter-Regular'), bold: font('Inter-Bold'), display: font('Anton-Regular') };
const measure = measureWith(new jsPDF({ unit: 'pt', format: 'a4' }), fonts);

const layout = (details: SessionPlanDetails, patch: Partial<PrintInput> & { layout: PrintLayout }) => layoutSession({
  card: card(details), parts: { squad: true, notes: true, staff: true, load: true }, forPrint: false, pictures: [], logo: 0,
  labels: { goal: 'Cel', load: 'Obciążenia', staff: 'Sztab', beforeTraining: 'Przed treningiem', note: 'Uwaga',
    content: 'Treść', organization: 'Organizacja', progression: 'Progresja', equipment: 'Sprzęt' },
  measure, ...patch,
});
const texts = (pages: Op[][]) => pages.flat().flatMap((op) => (op.kind === 'text' ? [op.text] : [])).join(' ');
const bottom = (ops: Op[]) => Math.max(...ops.map((op) => (op.kind === 'text' ? op.y : op.kind === 'image' || op.kind === 'rect' ? op.y + op.height : op.y)));

/** A plan with every field the coach can fill in. */
const everything = (count: number, long = 1) => plan({
  date: '2027-01-06', startTime: '17:30', venue: 'Boisko', microcycleDay: 'MD-3', staff: 'Lis, Nowak', playerCount: '18',
  objectives: 'CEL-SESJI', totalDistance: '6200', highSpeedDistance: '450', sprintDistance: '120', microcycle: 'MIKRO', mesocycle: 'MEZO',
  organizationNotes: 'UWAGA-ORG', equipmentNotes: 'UWAGA-SPRZET', lineupNotes: 'UWAGA-SKLADY',
  squadGroups: [{ id: 'g', label: 'Obrona', players: '2. Borek\n3. Ciosek' }],
  staffAssignments: [{ id: 's', staffName: 'Lis', beforeTraining: 'PRZED-TRENINGIEM',
    exerciseResponsibilities: Array.from({ length: count }, (_, i) => `ZADANIE-${i}`) }],
  exercises: Array.from({ length: count }, (_, i) => ({ ...item(String(i), 'Gra pozycyjna', 15, 'NOTATKA '.repeat(long).trim()),
    previewDocument: { steps: [], description: 'TRESC '.repeat(long).trim(), exerciseDetails: {
      players: '8 na 2', category: 'KATEGORIA', objective: 'CEL-CWICZENIA', organization: 'ORGANIZACJA '.repeat(long).trim(),
      coachingPoints: 'punkt jeden\npunkt dwa\npunkt trzy', progression: 'PROGRESJA', equipment: 'PACHOLKI' } } as never })),
});

describe('training card', () => {
  it('draws the drill as the coach left it, and its source graphic only when the drill is empty', () => {
    const board = (name: string, elements: unknown[]) => ({ name, steps: [{ elements }] });
    const drawn = (own: unknown[]) => buildSessionCard({
      name: 'Plan', language: 'pl', t, details: plan({ exercises: [item('drill', 'Rondo', 20)] }),
      projects: [
        { id: 'drill', document: board('own', own), exerciseDetails: { sourceGraphicProjectId: 'graphic' } },
        { id: 'graphic', document: board('graphic', [{}]) },
      ] as never[],
    }).exercises[0].board;
    expect(drawn([{}])).toMatchObject({ name: 'own' });
    expect(drawn([])).toMatchObject({ name: 'graphic' });
  });

  it('leaves empty fields off the card', () => {
    const empty = card(plan({ exercises: [item('a', 'Rondo', 20)], squadGroups: [{ id: 'g', label: 'Obrona', players: '' }] }));
    expect(empty).toMatchObject({ when: '', goal: '', load: '', staff: '', squad: [], notes: [], facts: ['20 min'] });
    expect(empty.exercises[0]).toMatchObject({ name: 'Rondo', meta: ['20 min'], content: '', organization: '', points: [] });
  });

  it('prints the date once and the coaching points as bullets', () => {
    const named = buildSessionCard({ name: 'Trening - 06.01.2027', projects: [], language: 'pl', t,
      details: plan({ date: '2027-01-06', exercises: [{ ...item('a', 'Rondo', 10), previewDocument: {
        steps: [], exerciseDetails: { coachingPoints: '• pierwsze\n- drugie' } } as never }] }) });
    expect(named.title).toBe('Trening');
    expect(named.exercises[0].points).toEqual(['pierwsze', 'drugie']);
  });

  it('gives each exercise its start time and the card its date', () => {
    const full = card(plan({ date: '2027-01-06', startTime: '17:30', staff: 'MH, KR',
      exercises: [item('a', 'Rozgrzewka', 15), item('b', 'Rondo', 20, 'Dwa kontakty.')] }));
    expect(full.when).toBe('Środa, 6 stycznia 2027, 17:30–18:05');
    expect(full.exercises.map(({ time, meta }) => [time, meta])).toEqual([['17:30', ['15 min']], ['17:45', ['20 min']]]);
    expect(full.exercises[1].note).toBe('Dwa kontakty.');
    expect(full.staff).toBe('MH, KR');
    expect(clockAfter('23:50', 20)).toBe('00:10');
    expect(clockAfter('', 20)).toBe('');
  });

  it('puts every filled field into the full layout', () => {
    const file = texts(layout(everything(2), { layout: 'full' }).pages);
    for (const value of ['CEL-SESJI', 'TD 6200', 'HSD 450', 'Sprint 120', 'MIKRO', 'MEZO', 'Lis, Nowak', 'PRZED-TRENINGIEM', 'Borek',
      'MD-3', 'Boisko', '18', '8 na 2', 'KATEGORIA', 'CEL-CWICZENIA', 'NOTATKA', 'TRESC', 'ORGANIZACJA', 'punkt trzy', 'PROGRESJA',
      'PACHOLKI', 'ZADANIE-1', 'UWAGA-ORG', 'UWAGA-SPRZET', 'UWAGA-SKLADY']) {
      expect(file, value).toContain(value);
    }
  });

  it('prints the loads and the notes in every layout, the squad before the exercises', () => {
    for (const kind of PRINT_LAYOUTS) {
      const file = texts(layout(everything(3), { layout: kind }).pages);
      expect(file, kind).toContain('HSD 450');
      expect(file, kind).toContain('NOTATKA');
      expect(file.indexOf('Borek'), kind).toBeLessThan(file.indexOf('Gra pozycyjna'));
    }
  });

  it.each([1, 5, 8, 12])('keeps the card for the training on one page with %i exercises', (count) => {
    const { pages, omitted } = layout(everything(count, 30), { layout: 'sheet', pictures: Array(count).fill(1.4) });
    expect(pages).toHaveLength(1);
    expect(bottom(pages[0])).toBeLessThanOrEqual(28 + CONTENT_HEIGHT + 0.5);
    // Names, the squad, the loads and the notes of the coach never give way.
    const file = texts(pages);
    expect(file).toContain(`${count}. Gra`);
    for (const value of ['Borek', 'HSD', 'NOTATKA']) expect(file).toContain(value);
    // What the window says was left out is what is not on the page.
    const marks = { progression: 'PROGRESJA', equipment: 'PACHOLKI', content: 'TRESC', organization: 'ORGANIZACJA', objective: 'CEL-CWICZENIA', staffTasks: 'ZADANIE-0' } as const;
    for (const [key, value] of Object.entries(marks)) {
      expect(file.includes(value), key).toBe(!omitted.includes(key as keyof typeof marks));
    }
  });

  it('carries a long plan over to more pages and cuts nothing', () => {
    const { pages } = layout(everything(8, 900), { layout: 'full' });
    expect(pages.length).toBeGreaterThan(2);
    for (const page of pages) expect(bottom(page)).toBeLessThanOrEqual(28 + CONTENT_HEIGHT + 0.5);
    expect(texts(pages).match(/NOTATKA/g)).toHaveLength(8 * 900);

    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    paintPages(pdf, pages, { fonts, measure, pictures: [] });
    expect(pdf.getNumberOfPages()).toBe(pages.length);
    expect(pdf.output()).toContain('/Identity-H');
    expect(pdf.output()).not.toContain('/Subtype /Image');
  });
});
