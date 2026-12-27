import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { jsPDF } from 'jspdf';
import { DEFAULT_SESSION_PLAN_DETAILS } from '@tmc/core';
import { drawBoardPage, pageOrientation, sheetLayout } from './boardPdf';
import { registerFonts } from './pdfPage';
import { buildSessionCard } from './sessionCard';
import { layoutSession } from './sessionLayout';
import { measureWith, paintPages } from './sessionPrint';

const font = (name: string) => readFileSync(new URL(`../assets/pdf-fonts/${name}.ttf`, import.meta.url)).toString('base64');
const fonts = { regular: font('Inter-Regular'), bold: font('Inter-Bold'), display: font('Anton-Regular') };
const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAX+XDSwAAAABJRU5ErkJggg==';
const mark = { data: pixel, width: 700, height: 130 };
const links = (file: string) => file.match(/\/URI \(https:\/\/tmcstudio\.app\)/g)?.length ?? 0;

describe('TMC Studio mark in PDFs', () => {
  it('puts the board on A4 with a link to the site on every page', () => {
    const picture = { data: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYwLjMxLjEwMgD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABLAAEBAAAAAAAAAAAAAAAAAAAABgEBAAAAAAAAAAAAAAAAAAAABhABAAAAAAAAAAAAAAAAAAAAABEBAAAAAAAAAAAAAAAAAAAAAP/AABEIAAIAAgMBIgACEQADEQD/2gAMAwEAAhEDEQA/AIsAVCX/2Q==', width: 2100, height: 1360 };
    const pdf = new jsPDF({ orientation: pageOrientation(picture), unit: 'pt', format: 'a4' });
    registerFonts(pdf, fonts);
    for (let step = 0; step < 3; step += 1) {
      if (step) pdf.addPage('a4', 'landscape');
      drawBoardPage(pdf, { picture: { ...picture }, counter: `${step + 1} / 3`, caption: 'Podanie ↔ do tyłu' }, { title: 'Skok', mark, forPrint: false });
    }
    expect(Math.round(pdf.internal.pageSize.getWidth())).toBe(842);
    expect(Math.round(pdf.internal.pageSize.getHeight())).toBe(595);
    expect(links(pdf.output())).toBe(3);
  });

  it('marks every page of the training card', () => {
    const card = buildSessionCard({
      name: 'Trening', projects: [], language: 'pl', t: (key: string) => key,
      details: { ...DEFAULT_SESSION_PLAN_DETAILS, squadGroups: [], staffAssignments: [],
        exercises: Array.from({ length: 6 }, (_, i) => ({ id: String(i), projectId: String(i), name: 'Gra', durationMinutes: 10, notes: 'Notatka. '.repeat(120) })) },
    });
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const { pages } = layoutSession({
      card, layout: 'full', parts: { squad: true, notes: true, staff: true, load: true }, forPrint: false, pictures: [], logo: 0,
      labels: { goal: '', load: '', staff: '', beforeTraining: '', note: '', content: '', organization: '', progression: '', equipment: '' },
      measure: measureWith(new jsPDF({ unit: 'pt', format: 'a4' }), fonts),
    });
    paintPages(pdf, pages, { fonts, measure: () => 0, pictures: [], mark });
    expect(pdf.getNumberOfPages()).toBeGreaterThan(1);
    expect(links(pdf.output())).toBe(pdf.getNumberOfPages());
  });
});

describe('several boards on a page', () => {
  it.each([[2, 1, 2], [4, 2, 2], [8, 2, 4]] as const)('puts %i lying boards in %i columns and %i rows', (perPage, columns, rows) => {
    expect(sheetLayout({ width: 1130, height: 760 }, perPage)).toMatchObject({ columns, rows });
  });
});
