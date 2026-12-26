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
