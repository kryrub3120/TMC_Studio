/**
 * The card of one exercise (the training plan is in sessionPrint.ts): A4 portrait, real
 * (selectable) text, drawn with jsPDF. jsPDF and the fonts are loaded only
 * when a coach asks for the file.
 */
import type { jsPDF } from 'jspdf';
import type { BoardDocument } from '@tmc/core';
import { boardPdfImage } from '../lib/exercisePreview';
import { deliverPdf, drawPageMark, loadPdfFonts, markImage, printableText, registerFonts, type CardFonts, type CardImage } from './pdfPage';
import {
  buildExerciseCard, type ExerciseCard, type ExerciseCardInput, type Fact,
} from './sessionCard';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 36;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - MARGIN;
const INK = '#111b2e';
const MUTED = '#55647d';

/** The whole card in characters the embedded fonts have. */
function printable<T>(value: T): T {
  if (typeof value === 'string') return printableText(value) as T;
  if (Array.isArray(value)) return value.map(printable) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'board' ? item : printable(item)])) as T;
}

/** A position on the sheet and the ways of putting text there. */
function sheet(pdf: jsPDF, fonts: CardFonts) {
  registerFonts(pdf, fonts);
  const at = { y: MARGIN };
  const style = (size: number, weight: 'normal' | 'bold' = 'normal', color = INK, family = 'Inter') => {
    pdf.setFont(family, weight);
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  };
  const wrap = (text: string, width: number): string[] => pdf.splitTextToSize(text, width) as string[];
  const nextPage = () => {
    const page = pdf.getCurrentPageInfo().pageNumber;
    if (page < pdf.getNumberOfPages()) pdf.setPage(page + 1);
    else pdf.addPage();
    at.y = MARGIN;
  };
  const room = (height: number) => {
    if (at.y + height > BOTTOM) nextPage();
  };
  /** Lines from the current position down, carried over to the next page. */
  const write = (lines: string[], x: number, size: number, weight: 'normal' | 'bold' = 'normal', color = INK) => {
    for (const line of lines) {
      room(size * 1.4);
      style(size, weight, color);
      pdf.text(line, x, at.y + size);
      at.y += size * 1.4;
    }
  };
  const bullets = (points: string[], x: number, width: number, size: number) => {
    for (const point of points) {
      style(size);
      const lines = wrap(point, width - 10);
      room(size * 1.4);
      pdf.setFillColor(INK);
      pdf.circle(x + 2, at.y + size * 0.68, 1.4, 'F');
      write(lines, x + 10, size);
      at.y += 1;
    }
  };

  /** Name and line under it on the left, the club and its badge on the right. */
  const heading = (title: string, subtitle: string, club: string, logo?: CardImage) => {
    const badgeWidth = logo ? (40 * logo.width) / Math.max(logo.width, logo.height) : 0;
    style(11, 'bold');
    const clubLines = club ? wrap(club, WIDTH * 0.34).slice(0, 2) : [];
    const clubWidth = Math.max(0, ...clubLines.map((line) => pdf.getTextWidth(line)));
    const side = clubWidth + (badgeWidth ? badgeWidth + 8 : 0);
    if (logo) {
      const scale = 40 / Math.max(logo.width, logo.height);
      pdf.addImage(logo.data, 'PNG', MARGIN + WIDTH - badgeWidth, MARGIN, badgeWidth, logo.height * scale);
    }
    style(11, 'bold');
    clubLines.forEach((line, index) => {
      pdf.text(line, MARGIN + WIDTH - (badgeWidth ? badgeWidth + 8 : 0), MARGIN + (clubLines.length > 1 ? 16 : 24) + index * 14, { align: 'right' });
    });
    const width = side ? WIDTH - side - 16 : WIDTH;
    style(24, 'normal', INK, 'Anton');
    for (const line of wrap(title, width)) {
      pdf.text(line, MARGIN, at.y + 22);
      at.y += 29;
    }
    if (subtitle) {
      style(11);
      write(wrap(subtitle, width), MARGIN, 11);
    }
    at.y = Math.max(at.y, side ? MARGIN + 40 : at.y) + 12;
  };

  /** Label above, value below, in equal columns. */
  const facts = (list: Fact[]) => {
    if (!list.length) return;
    const column = WIDTH / list.length;
    let height = 0;
    list.forEach((fact, index) => {
      const x = MARGIN + column * index;
      style(8, 'normal', MUTED);
      pdf.text(wrap(fact.label, column - 8)[0] ?? '', x, at.y + 8);
      style(12, 'bold');
      const lines = wrap(fact.value, column - 8);
      lines.forEach((line, row) => pdf.text(line, x, at.y + 23 + row * 14));
      height = Math.max(height, 26 + lines.length * 14);
    });
    at.y += height;
  };

  return { at, style, wrap, room, write, bullets, heading, facts };
}

/** The mark on every page, and page numbers when there is more than one. */
function footer(pdf: jsPDF, style: ReturnType<typeof sheet>['style'], mark?: CardImage) {
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    if (mark) drawPageMark(pdf, mark, MARGIN, PAGE_HEIGHT - 29);
    if (pages > 1) {
      style(8, 'normal', MUTED);
      pdf.text(`${page} / ${pages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 18, { align: 'right' });
    }
  }
}

export function drawExerciseCard(
  pdf: jsPDF,
  card: ExerciseCard,
  fonts: CardFonts,
  picture?: CardImage,
  logo?: CardImage,
  mark?: CardImage,
) {
  const { at, style, wrap, room, write, bullets, heading, facts } = sheet(pdf, fonts);
  card = printable(card);

  heading(card.title, card.subtitle, card.club, logo);
  facts(card.facts);

  if (picture) {
    at.y += 6;
    const scale = Math.min(WIDTH / picture.width, 390 / picture.height);
    const width = picture.width * scale;
    room(picture.height * scale);
    pdf.addImage(picture.data, 'JPEG', MARGIN + (WIDTH - width) / 2, at.y, width, picture.height * scale);
    at.y += picture.height * scale + 10;
  }

  const gap = 18;
  const column = card.left.length && card.right.length ? (WIDTH - gap) / 2 : WIDTH;
  const top = { y: at.y, page: pdf.getCurrentPageInfo().pageNumber };
  const part = (title: string, x: number) => {
    // The heading stays with its first line.
    room(30);
    write([title], x, 10, 'bold');
    at.y += 1;
  };
  for (const { title, text } of card.left) {
    part(title, MARGIN);
    style(9);
    write(wrap(text, column), MARGIN, 9);
    at.y += 8;
  }
  const x = card.left.length ? MARGIN + column + gap : MARGIN;
  pdf.setPage(top.page);
  at.y = top.y;
  for (const { title, points } of card.right) {
    part(title, x);
    bullets(points, x, column, 9);
    at.y += 8;
  }

  footer(pdf, style, mark);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image not loaded'));
    image.src = source;
  });
}

/** The board cut to its own shape, so that the pitch fills the whole picture. */
export async function boardPicture(board: BoardDocument | undefined, forPrint: boolean, mono = false): Promise<CardImage | undefined> {
  const source = board && boardPdfImage(board, forPrint, mono);
  if (!source) return;
  const image = await loadImage(source.src);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = Math.round(1200 / source.ratio);
  const context = canvas.getContext('2d')!;
  context.fillStyle = forPrint ? '#ffffff' : '#2d8a3e';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL('image/jpeg', 0.9), width: canvas.width, height: canvas.height };
}

/** The badge as PNG: it may be stored as SVG or WebP, which jsPDF cannot embed. */
export async function badge(source: string | undefined): Promise<CardImage | undefined> {
  if (!source) return;
  try {
    const image = await loadImage(source);
    const width = image.naturalWidth || 200;
    const height = image.naturalHeight || 200;
    const scale = Math.min(1, 400 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
  } catch {
    // A broken badge must not cost the coach the whole card.
    return;
  }
}

export interface PdfRequest {
  filename: string;
  /** Pictures of the boards in black on white, when the board is set for printing. */
  forPrint?: boolean;
  /** Open the print window instead of saving the file. */
  print?: boolean;
}

export const newDocument = async () => {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
};

export async function downloadExercisePdf(input: ExerciseCardInput, { filename, forPrint = false, print }: PdfRequest) {
  const card = buildExerciseCard(input);
  const [pdf, fonts, logo, picture] = await Promise.all([
    newDocument(), loadPdfFonts(), badge(card.logo), boardPicture(card.board, forPrint),
  ]);
  drawExerciseCard(pdf, card, fonts, picture, logo, markImage());
  deliverPdf(pdf, filename, print);
}
