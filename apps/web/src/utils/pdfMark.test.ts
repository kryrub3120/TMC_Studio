import { describe, expect, it } from 'vitest';
import { jsPDF } from 'jspdf';
import { drawPdfFooter, pathOps } from './pdfMark';

describe('PDF mark', () => {
  it('turns the outline commands into jsPDF ones', () => {
    expect(pathOps('M0 0H9V6Q9 9 6 9L0 0Z', (x, y) => [x, y])).toEqual([
      { op: 'm', c: [0, 0] },
      { op: 'l', c: [9, 0] },
      { op: 'l', c: [9, 6] },
      { op: 'c', c: [9, 8, 8, 9, 6, 9] },
      { op: 'l', c: [0, 0] },
      { op: 'h', c: [] },
    ]);
  });

  it('writes the address as text, with a link, without any picture', () => {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    drawPdfFooter(pdf, { page: 1, pages: 1, margin: 36 });
    const file = pdf.output();
    expect(file).toContain('(tmcstudio.app) Tj');
    expect(file).toContain('(1 / 1) Tj');
    expect(file).toContain('/URI (https://tmcstudio.app)');
    expect(file).not.toContain('/Subtype /Image');
  });
});
