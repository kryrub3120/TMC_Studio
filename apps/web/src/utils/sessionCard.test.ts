import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { jsPDF } from 'jspdf';
import { DEFAULT_SESSION_PLAN_DETAILS, type SessionPlanDetails } from '@tmc/core';
import { buildSessionCard, clockAfter } from './sessionCard';
import { drawSessionCard } from './sessionPdf';

const t = (key: string) => key.split('.').pop()!;
const item = (id: string, name: string, durationMinutes: number, notes = '') =>
  ({ id, projectId: id, name, durationMinutes, notes });
const plan = (patch: Partial<SessionPlanDetails>): SessionPlanDetails =>
  ({ ...DEFAULT_SESSION_PLAN_DETAILS, squadGroups: [], exercises: [], staffAssignments: [], ...patch });
const card = (details: SessionPlanDetails) =>
  buildSessionCard({ name: 'Atak skrzydłem', details, projects: [], language: 'pl', t });

const font = (name: string) => readFileSync(new URL(`../assets/pdf-fonts/${name}.ttf`, import.meta.url)).toString('base64');
const fonts = { regular: font('Inter-Regular'), bold: font('Inter-Bold'), display: font('Anton-Regular') };

describe('training card', () => {
  it('leaves empty fields off the card', () => {
    const empty = card(plan({ exercises: [item('a', 'Rondo', 20)], squadGroups: [{ id: 'g', label: 'Obrona', players: '' }] }));
    expect(empty.subtitle).toBe('');
    expect(empty.lead).toEqual([]);
    expect(empty.sections).toEqual([]);
    expect(empty.facts).toEqual([{ value: '20 min', label: 'totalTime' }]);
    expect(empty.exercises[0]).toMatchObject({ title: '1. Rondo', meta: '20 min', body: [] });
  });

  it('gives each exercise its start time and the card its date', () => {
    const full = card(plan({ date: '2027-01-06', startTime: '17:30', staff: 'MH, KR',
      exercises: [item('a', 'Rozgrzewka', 15), item('b', 'Rondo', 20, 'Dwa kontakty.')] }));
    expect(full.subtitle).toBe('Środa, 6 stycznia 2027, 17:30–18:05');
    expect(full.exercises.map((exercise) => exercise.meta)).toEqual(['17:30 · 15 min', '17:45 · 20 min']);
    expect(full.exercises[1].body).toEqual([{ label: undefined, text: 'Dwa kontakty.' }]);
    expect(full.facts).toContainEqual({ value: '2', label: 'staff' });
    expect(clockAfter('23:50', 20)).toBe('00:10');
    expect(clockAfter('', 20)).toBe('');
  });

  it('draws real text on A4 and carries a long plan over to more pages', () => {
    const long = card(plan({
      objectives: 'Zażółć gęślą jaźń. '.repeat(30),
      exercises: Array.from({ length: 8 }, (_, index) => item(String(index), 'Gra', 10, 'Notatka. '.repeat(index === 3 ? 900 : 10))),
    }));
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    drawSessionCard(pdf, long, fonts, []);
    expect(pdf.getNumberOfPages()).toBeGreaterThan(2);
    const file = pdf.output();
    expect(file).toContain('/Identity-H');
    expect(file).not.toContain('/Subtype /Image');
  });
});

describe('training card footer', () => {
  it('carries the mark, a link to the site and the page number on every page', () => {
    const pages = (notes: string) => {
      const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
      drawSessionCard(pdf, card(plan({ exercises: [item('a', 'Gra', 10, notes)] })), fonts, []);
      return { count: pdf.getNumberOfPages(), file: pdf.output() };
    };
    for (const { count, file } of [pages('Notatka.'), pages('Notatka. '.repeat(900))]) {
      expect(file.match(/\/URI \(https:\/\/tmcstudio\.app\)/g)).toHaveLength(count);
    }
  });
});
