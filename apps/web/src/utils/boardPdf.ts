/**
 * The PDF of the board: ordinary A4, one step per page, with the name of the
 * board, the number of the step, its caption and the mark under the picture.
 */
import type { jsPDF } from 'jspdf';
import { drawPageMark, MARK_HEIGHT, markWidth, printableText, type CardImage } from './pdfPage';

export interface BoardPage {
  picture: CardImage;
  /** Empty when the board has one step. */
  counter: string;
  /** Empty when the coach has not named the step. */
  caption: string;
}

const MARGIN = 28;
const HEADER = 28;
const FOOTER = 30;
const INK = '#0b1220';

export const pageOrientation = ({ width, height }: CardImage) => (width >= height ? 'landscape' : 'portrait');

/** Draws on the current page, which is A4 in the orientation of the picture. */
export function drawBoardPage(
  pdf: jsPDF,
  { picture, counter, caption }: BoardPage,
  { title, mark, forPrint }: { title: string; mark: CardImage; forPrint: boolean },
) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const scale = Math.min(
    (pageWidth - MARGIN * 2) / picture.width,
    (pageHeight - MARGIN * 2 - HEADER - FOOTER) / picture.height,
  );
  const width = picture.width * scale;
  const height = picture.height * scale;
  const left = (pageWidth - width) / 2;
  const top = (pageHeight - height - HEADER - FOOTER) / 2;

  pdf.setTextColor(INK);
  let counterWidth = 0;
  if (counter) {
    pdf.setFont('Inter', 'bold');
    pdf.setFontSize(10);
    counterWidth = pdf.getTextWidth(counter) + 12;
    pdf.text(counter, left + width, top + 18, { align: 'right' });
  }
  const oneLine = (text: string, room: number) => {
    const [first = ''] = pdf.splitTextToSize(printableText(text), room) as string[];
    return first;
  };
  pdf.setFont('Anton', 'normal');
  pdf.setFontSize(18);
  if (title) pdf.text(oneLine(title, width - counterWidth), left, top + 19);

  pdf.addImage(picture.data, 'JPEG', left, top + HEADER, width, height);

  const foot = top + HEADER + height + 9;
  if (caption) {
    pdf.setFontSize(12);
    const text = oneLine(caption.toLocaleUpperCase(), width - markWidth(mark) - 40);
    if (!forPrint) {
      pdf.setFillColor(INK);
      pdf.rect(left, foot - 2, pdf.getTextWidth(text) + 22, 19, 'F');
      pdf.setFillColor('#ffd500');
      pdf.rect(left, foot - 2, 4, 19, 'F');
      pdf.setTextColor('#ffffff');
    }
    pdf.text(text, left + (forPrint ? 0 : 12), foot + 12);
  }
  drawPageMark(pdf, mark, left + width - markWidth(mark), foot + (19 - MARK_HEIGHT) / 2 - 2);
}

export type PerPage = 1 | 2 | 4 | 8;

const A4: readonly [number, number] = [595.28, 841.89];
const GAP = 12;
/** The line under each picture with its number and caption. */
const LABEL = 16;

/** How to lay this many pictures on A4 so that they come out the largest. */
export function sheetLayout(picture: { width: number; height: number }, perPage: PerPage) {
  let best = { orientation: 'portrait' as 'portrait' | 'landscape', columns: 1, rows: perPage as number, scale: 0 };
  for (const orientation of ['portrait', 'landscape'] as const) {
    const [pageWidth, pageHeight] = orientation === 'portrait' ? A4 : [A4[1], A4[0]];
    for (let columns = 1; columns <= perPage; columns += 1) {
      if (perPage % columns) continue;
      const rows = perPage / columns;
      const scale = Math.min(
        (pageWidth - MARGIN * 2 - GAP * (columns - 1)) / columns / picture.width,
        ((pageHeight - MARGIN * 2 - HEADER - FOOTER - GAP * (rows - 1)) / rows - LABEL) / picture.height,
      );
      if (scale > best.scale) best = { orientation, columns, rows, scale };
    }
  }
  return best;
}

/** Several steps on the current page: the name on top, the mark at the foot. */
export function drawBoardSheet(
  pdf: jsPDF,
  pages: readonly BoardPage[],
  perPage: PerPage,
  { title, mark }: { title: string; mark: CardImage },
) {
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const { columns, rows, scale } = sheetLayout(pages[0].picture, perPage);
  const width = pages[0].picture.width * scale;
  const height = pages[0].picture.height * scale;
  const left = (pageWidth - width * columns - GAP * (columns - 1)) / 2;
  const top = MARGIN + HEADER + Math.max(0, (pageHeight - MARGIN * 2 - HEADER - FOOTER - (height + LABEL) * rows - GAP * (rows - 1)) / 2);

  pdf.setTextColor(INK);
  pdf.setFont('Anton', 'normal');
  pdf.setFontSize(18);
  if (title) pdf.text((pdf.splitTextToSize(printableText(title), pageWidth - MARGIN * 2) as string[])[0] ?? '', left, top - 9);

  pdf.setFont('Inter', 'bold');
  pdf.setFontSize(8);
  pages.forEach(({ picture, counter, caption }, i) => {
    const x = left + (i % columns) * (width + GAP);
    const y = top + Math.floor(i / columns) * (height + LABEL + GAP);
    pdf.addImage(picture.data, 'JPEG', x, y, width, height);
    const label = [counter, caption].filter(Boolean).join(' · ');
    if (label) pdf.text((pdf.splitTextToSize(printableText(label), width) as string[])[0] ?? '', x, y + height + 11);
  });
  drawPageMark(pdf, mark, pageWidth - MARGIN - markWidth(mark), pageHeight - MARGIN - MARK_HEIGHT);
}
