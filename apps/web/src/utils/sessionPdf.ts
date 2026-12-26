/**
 * The training card and the card of one exercise: A4 portrait, real
 * (selectable) text, drawn with jsPDF. jsPDF and the fonts are loaded only
 * when a coach asks for the file.
 */
import type { jsPDF } from 'jspdf';
import type { BoardDocument } from '@tmc/core';
import { boardPdfImage } from '../lib/exercisePreview';
import { deliverPdf, drawPageMark, loadPdfFonts, markImage, printableText, registerFonts, type CardFonts, type CardImage } from './pdfPage';
import {
  buildExerciseCard, buildSessionCard, type ExerciseCard, type ExerciseCardInput, type Fact,
  type SessionCard, type SessionCardInput,
} from './sessionCard';

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 36;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - MARGIN;
const INK = '#111b2e';
const MUTED = '#55647d';
const RULE = '#cfd8e6';
const FOCUS = '#0b6b4f';
const BLOCKS = ['#ffd166', '#75efd0', '#acfa68', '#9cc9ff'];
const IMAGE_WIDTH = WIDTH * 0.38;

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
  /** Repeated at the top of every page after the first. */
  let running: (() => void) | undefined;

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
    running?.();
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
  const rule = () => {
    pdf.setDrawColor(RULE);
    pdf.setLineWidth(0.75);
    pdf.line(MARGIN, at.y, MARGIN + WIDTH, at.y);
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

  return { at, style, wrap, room, write, bullets, rule, heading, facts, nextPage, setRunning: (draw: () => void) => { running = draw; } };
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

export function drawSessionCard(
  pdf: jsPDF,
  card: SessionCard,
  fonts: CardFonts,
  images: (CardImage | undefined)[],
  logo?: CardImage,
  mark?: CardImage,
) {
  const { at, style, wrap, room, write, bullets, rule, heading, facts, setRunning } = sheet(pdf, fonts);
  card = printable(card);

  heading(card.title, card.subtitle, card.club, logo);
  setRunning(() => {
    style(9, 'bold');
    pdf.text(wrap(card.title, WIDTH / 2)[0] ?? '', MARGIN, at.y + 9);
    style(9);
    pdf.text(card.subtitle, MARGIN + WIDTH, at.y + 9, { align: 'right' });
    at.y += 18;
  });

  // Timeline: one block per exercise, as wide as its share of the time.
  const total = card.exercises.reduce((sum, item) => sum + item.minutes, 0);
  if (total) {
    const gap = 2;
    const count = card.exercises.length;
    // Every block keeps room for its number, however short the exercise.
    const least = Math.min(20, (WIDTH - gap * (count - 1)) / count);
    const spare = WIDTH - gap * (count - 1) - least * count;
    let x = MARGIN;
    card.exercises.forEach((item, index) => {
      const width = least + spare * (item.minutes / total);
      pdf.setFillColor(BLOCKS[index % BLOCKS.length]);
      pdf.rect(x, at.y, width, 20, 'F');
      style(8, 'bold', '#08231f');
      const minutes = `${item.minutes}'`;
      const minutesWidth = pdf.getTextWidth(minutes);
      const nameRoom = width - minutesWidth - 14;
      // The name when it fits in one line, otherwise the number of the exercise.
      const label = pdf.getTextWidth(item.name) <= nameRoom ? item.name : String(index + 1);
      if (pdf.getTextWidth(label) <= width - 6) pdf.text(label, x + 4, at.y + 13);
      if (pdf.getTextWidth(label) + minutesWidth <= width - 12) pdf.text(minutes, x + width - 4, at.y + 13, { align: 'right' });
      x += width + gap;
    });
    at.y += 28;
  }

  facts(card.facts);

  for (const { label, text } of card.lead) {
    style(10, 'bold');
    const head = label ? `${label}: ` : '';
    const headWidth = pdf.getTextWidth(head);
    style(10);
    const lines = wrap(text, WIDTH - headWidth);
    room(14);
    style(10, 'bold');
    if (head) pdf.text(head, MARGIN, at.y + 10);
    write(lines, MARGIN + headWidth, 10);
    at.y += 2;
  }

  card.exercises.forEach((item, index) => {
    const image = images[index];
    const imageHeight = image ? (IMAGE_WIDTH * image.height) / image.width : 0;
    const textX = image ? MARGIN + IMAGE_WIDTH + 12 : MARGIN;
    const textWidth = image ? WIDTH - IMAGE_WIDTH - 12 : WIDTH;
    // Measured first, so that a block that fits on a page is never split.
    style(11, 'bold');
    const title = wrap(item.title, textWidth);
    const time = item.time ? pdf.getTextWidth(`${item.time}  `) : 0;
    style(9);
    const meta = wrap(item.meta, textWidth - time);
    style(9, 'bold');
    const focus = item.focus ? wrap(item.focus, textWidth) : [];
    style(9);
    const body = item.body.map((text) => wrap(text, textWidth));
    const points = item.points.reduce((sum, point) => sum + wrap(point, textWidth - 10).length * 12.6 + 1, 0);
    const textHeight = title.length * 15.4 + meta.length * 12.6 + focus.length * 12.6 + 4
      + body.reduce((sum, lines) => sum + lines.length * 12.6 + 3, 0) + points;
    const height = Math.max(textHeight, imageHeight) + 16;
    at.y += 6;
    room(Math.min(height, BOTTOM - MARGIN - 18));
    rule();
    at.y += 8;

    const top = at.y;
    const page = pdf.getCurrentPageInfo().pageNumber;
    if (image) pdf.addImage(image.data, 'JPEG', MARGIN, top, IMAGE_WIDTH, imageHeight);
    write(title, textX, 11, 'bold');
    if (item.time) {
      style(9, 'bold');
      pdf.text(item.time, textX, at.y + 9);
    }
    meta.forEach((line) => write([line], textX + time, 9, 'normal', MUTED));
    at.y += 2;
    write(focus, textX, 9, 'bold', FOCUS);
    at.y += 2;
    for (const lines of body) {
      write(lines, textX, 9);
      at.y += 3;
    }
    bullets(item.points, textX, textWidth, 9);
    if (image && pdf.getCurrentPageInfo().pageNumber === page) at.y = Math.max(at.y, top + imageHeight);
  });

  for (const list of card.lists) {
    at.y += 8;
    // The heading stays with its first line.
    room(48);
    rule();
    at.y += 8;
    write([list.title], MARGIN, 10, 'bold');
    at.y += 2;
    style(9, 'bold');
    const labelWidth = Math.min(WIDTH * 0.3, Math.max(0, ...list.lines.map(({ label }) => pdf.getTextWidth(label ?? ''))) + 14);
    for (const { label, text } of list.lines) {
      room(12.6);
      style(9, 'bold');
      if (label) pdf.text(wrap(label, labelWidth - 6)[0] ?? '', MARGIN, at.y + 9);
      style(9);
      write(wrap(text, WIDTH - labelWidth), MARGIN + labelWidth, 9);
      at.y += 2;
    }
  }

  if (card.notes.length) {
    const gap = 16;
    const column = (WIDTH - gap * (card.notes.length - 1)) / card.notes.length;
    const columns = card.notes.map((note) => {
      style(9, 'bold');
      const title = wrap(note.title, column);
      style(9);
      return { title, text: wrap(note.text, column) };
    });
    const height = Math.max(...columns.map(({ title, text }) => (title.length + text.length) * 12.6)) + 24;
    at.y += 8;
    // Side by side when they fit on a page, one under another when they are long.
    if (height <= BOTTOM - MARGIN - 18) {
      room(height);
      rule();
      at.y += 8;
      const top = at.y;
      let end = top;
      columns.forEach(({ title, text }, index) => {
        at.y = top;
        const x = MARGIN + (column + gap) * index;
        write(title, x, 9, 'bold');
        write(text, x, 9);
        end = Math.max(end, at.y);
      });
      at.y = end;
    } else {
      for (const note of card.notes) {
        room(48);
        rule();
        at.y += 8;
        write([note.title], MARGIN, 9, 'bold');
        style(9);
        write(wrap(note.text, WIDTH), MARGIN, 9);
        at.y += 6;
      }
    }
  }

  footer(pdf, style, mark);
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
async function boardPicture(board: BoardDocument | undefined, forPrint: boolean): Promise<CardImage | undefined> {
  const source = board && boardPdfImage(board, forPrint);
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
async function badge(source: string | undefined): Promise<CardImage | undefined> {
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

const newDocument = async () => {
  const { jsPDF } = await import('jspdf');
  return new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
};

export async function downloadSessionPdf(input: SessionCardInput, { filename, forPrint = false, print }: PdfRequest) {
  const card = buildSessionCard(input);
  const [pdf, fonts, logo] = await Promise.all([newDocument(), loadPdfFonts(), badge(card.logo)]);
  const images: (CardImage | undefined)[] = [];
  for (const exercise of card.exercises) images.push(await boardPicture(exercise.board, forPrint));
  drawSessionCard(pdf, card, fonts, images, logo, markImage());
  deliverPdf(pdf, filename, print);
}

export async function downloadExercisePdf(input: ExerciseCardInput, { filename, forPrint = false, print }: PdfRequest) {
  const card = buildExerciseCard(input);
  const [pdf, fonts, logo, picture] = await Promise.all([
    newDocument(), loadPdfFonts(), badge(card.logo), boardPicture(card.board, forPrint),
  ]);
  drawExerciseCard(pdf, card, fonts, picture, logo, markImage());
  deliverPdf(pdf, filename, print);
}
