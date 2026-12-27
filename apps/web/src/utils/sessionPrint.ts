/**
 * The training plan as a file: loads what the pages need (fonts, pictures of
 * the boards, the badge), lays them out with sessionLayout.ts and paints them
 * with jsPDF.
 */
import type { jsPDF } from 'jspdf';
import {
  deliverPdf, drawPageMark, loadPdfFonts, markImage, printableText, registerFonts, type CardFonts, type CardImage,
} from './pdfPage';
import { badge, boardPicture, newDocument } from './sessionPdf';
import type { SessionCard } from './sessionCard';
import {
  layoutSession, PAGE_HEIGHT, PAGE_WIDTH, type Font, type Measure, type Op, type PrintInput, type PrintPages,
} from './sessionLayout';

const family = (font: Font): [string, string] =>
  font === 'display' ? ['Anton', 'normal'] : ['Inter', font === 'bold' ? 'bold' : 'normal'];

/** Widths as the file will have them. */
export function measureWith(pdf: jsPDF, fonts: CardFonts): Measure {
  registerFonts(pdf, fonts);
  return (text, size, font) => {
    pdf.setFont(...family(font));
    pdf.setFontSize(size);
    return pdf.getTextWidth(text);
  };
}

/** The whole card in characters the embedded fonts have. */
function printable<T>(value: T): T {
  if (typeof value === 'string') return (value.startsWith('data:') ? value : printableText(value)) as T;
  if (Array.isArray(value)) return value.map(printable) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'board' ? item : printable(item)])) as T;
}

export interface PrintAssets {
  fonts: CardFonts;
  measure: Measure;
  pictures: (CardImage | undefined)[];
  logo?: CardImage;
  mark?: CardImage;
}

export async function loadPrintAssets(card: SessionCard, forPrint: boolean, mono = false): Promise<PrintAssets> {
  const [pdf, fonts, logo] = await Promise.all([newDocument(), loadPdfFonts(), badge(card.logo)]);
  const pictures: (CardImage | undefined)[] = [];
  for (const exercise of card.exercises) pictures.push(await boardPicture(exercise.board, forPrint, mono));
  return { fonts, measure: measureWith(pdf, fonts), pictures, logo, mark: markImage() };
}

export function layoutWith(
  input: Omit<PrintInput, 'measure' | 'pictures' | 'logo'>, assets: PrintAssets, withLogo: boolean,
): PrintPages {
  const ratio = (image?: CardImage) => (image ? image.width / image.height : 0);
  return layoutSession({
    ...input,
    card: printable(input.card),
    labels: printable(input.labels),
    measure: assets.measure,
    pictures: assets.pictures.map(ratio),
    logo: withLogo ? ratio(assets.logo) : 0,
  });
}

function paint(pdf: jsPDF, op: Op, assets: PrintAssets) {
  switch (op.kind) {
    case 'text':
      pdf.setFont(...family(op.font));
      pdf.setFontSize(op.size);
      pdf.setTextColor(op.color);
      pdf.text(op.text, op.x, op.y);
      break;
    case 'rect':
      if (op.fill) pdf.setFillColor(op.fill);
      if (op.stroke) pdf.setDrawColor(op.stroke);
      pdf.setLineWidth(0.75);
      pdf.rect(op.x, op.y, op.width, op.height, op.fill && op.stroke ? 'FD' : op.fill ? 'F' : 'S');
      break;
    case 'line':
      pdf.setDrawColor(op.color);
      pdf.setLineWidth(0.75);
      pdf.line(op.x, op.y, op.x + op.width, op.y);
      break;
    case 'dot':
      pdf.setFillColor(op.color);
      pdf.circle(op.x, op.y, op.radius, 'F');
      break;
    case 'image': {
      const image = op.image === 'logo' ? assets.logo : assets.pictures[op.image];
      if (image) pdf.addImage(image.data, op.image === 'logo' ? 'PNG' : 'JPEG', op.x, op.y, op.width, op.height);
    }
  }
}

export function paintPages(pdf: jsPDF, pages: Op[][], assets: PrintAssets) {
  registerFonts(pdf, assets.fonts);
  pages.forEach((ops, index) => {
    if (index) pdf.addPage();
    for (const op of ops) paint(pdf, op, assets);
    if (assets.mark) drawPageMark(pdf, assets.mark, 32, PAGE_HEIGHT - 29);
    if (pages.length > 1) {
      pdf.setFont('Inter', 'normal');
      pdf.setFontSize(8);
      pdf.setTextColor('#55647d');
      pdf.text(`${index + 1} / ${pages.length}`, PAGE_WIDTH - 32, PAGE_HEIGHT - 18, { align: 'right' });
    }
  });
}

export async function savePrint(pages: Op[][], assets: PrintAssets, filename: string, print?: boolean) {
  const pdf = await newDocument();
  paintPages(pdf, pages, assets);
  deliverPdf(pdf, filename, print);
}
