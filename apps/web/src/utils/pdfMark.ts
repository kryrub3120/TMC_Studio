/**
 * The TMC Studio mark and the page footer of a PDF, as vectors. The layout is the
 * one of `stage/drawMark.ts`, so a sheet and a picture carry the same mark.
 */
import type { jsPDF } from 'jspdf';
import { ADDRESS, FIGURE, ON_LIGHT, STROKES, WORDMARK, WORDMARK_WIDTH } from '../stage/drawMark';

export const SITE_URL = 'https://tmcstudio.app';
const ADDRESS_TEXT = 'tmcstudio.app';

type Op = { op: 'm' | 'l' | 'c' | 'h'; c: number[] };

/** The M, L, H, V, Q and Z of the mark's outlines, moved to the page. */
export function pathOps(path: string, at: (x: number, y: number) => [number, number]): Op[] {
  const ops: Op[] = [];
  let x = 0;
  let y = 0;
  for (const [, command, rest] of path.matchAll(/([MLHVQZ])([^MLHVQZ]*)/g)) {
    const n = (rest.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    if (command === 'Z') {
      ops.push({ op: 'h', c: [] });
      continue;
    }
    if (command === 'Q') {
      const [cx, cy, ex, ey] = n;
      ops.push({
        op: 'c',
        c: [
          ...at(x + ((cx - x) * 2) / 3, y + ((cy - y) * 2) / 3),
          ...at(ex + ((cx - ex) * 2) / 3, ey + ((cy - ey) * 2) / 3),
          ...at(ex, ey),
        ],
      });
      [x, y] = [ex, ey];
      continue;
    }
    if (command === 'H') x = n[0];
    else if (command === 'V') y = n[0];
    else [x, y] = n;
    ops.push({ op: command === 'M' ? 'm' : 'l', c: at(x, y) });
  }
  return ops;
}

/**
 * The mark in its colours for white paper. `height` is that of the figure's box.
 * The whole mark is a link to the site. Returns the width it took.
 */
export function drawPdfMark(pdf: jsPDF, { left, middle, height }: { left: number; middle: number; height: number }): number {
  const size = height / FIGURE;
  const top = middle - size * 0.5;
  const scale = height / 100;
  const figure = (x: number, y: number): [number, number] => [left + x * scale, top - size * 0.16 + y * scale];
  const unit = (size * 0.74) / 716;
  const word = (x: number, y: number): [number, number] => [
    left + size * 1.62 + (x - 66) * unit,
    top + size * 0.13 + (y + 708) * unit,
  ];

  pdf.saveGraphicsState();
  pdf.setLineCap('round');
  pdf.setLineJoin('round');
  STROKES.forEach(([, lineWidth, path], i) => {
    pdf.setDrawColor(ON_LIGHT.strokes[i]);
    pdf.setLineWidth(lineWidth * scale);
    pdf.path(pathOps(path, figure));
    pdf.stroke();
  });
  pdf.setFillColor(ON_LIGHT.head);
  pdf.circle(...figure(63, 15), 10.5 * scale, 'F');
  pdf.setFillColor(ON_LIGHT.ink);
  pdf.path(pathOps(WORDMARK, word));
  pdf.fill();

  // The training card embeds Inter; other files use the reader's Helvetica.
  pdf.setFont('Inter' in pdf.getFontList() ? 'Inter' : 'helvetica', 'bold');
  // Font sizes are always in points, coordinates in the document's unit.
  pdf.setFontSize(size * ADDRESS * pdf.internal.scaleFactor);
  pdf.setTextColor(ON_LIGHT.ink);
  const addressLeft = left + size * 2.2 + WORDMARK_WIDTH * unit;
  pdf.text(ADDRESS_TEXT, addressLeft, top + size * 0.52, { baseline: 'middle' });
  const width = addressLeft + pdf.getTextWidth(ADDRESS_TEXT) - left;
  pdf.restoreGraphicsState();
  pdf.link(left, middle - height / 2, width, height, { url: SITE_URL });
  return width;
}

/** On every page: the mark on the left and "1 / 2" on the right, under the content. A4 in points. */
export function drawPdfFooter(pdf: jsPDF, { page, pages, margin }: { page: number; pages: number; margin: number }) {
  const width = pdf.internal.pageSize.getWidth();
  const middle = pdf.internal.pageSize.getHeight() - 19;
  drawPdfMark(pdf, { left: margin, middle, height: 15 });
  pdf.saveGraphicsState();
  pdf.setFont('Inter' in pdf.getFontList() ? 'Inter' : 'helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor('#55647d');
  pdf.text(`${page} / ${pages}`, width - margin, middle, { align: 'right', baseline: 'middle' });
  pdf.restoreGraphicsState();
}
