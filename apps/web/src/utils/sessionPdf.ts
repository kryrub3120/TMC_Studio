/**
 * The training card: A4 portrait, real (selectable) text, drawn with jsPDF.
 * jsPDF and the fonts are loaded only when a coach asks for the file.
 */
import type { jsPDF } from 'jspdf';
import type { BoardDocument } from '@tmc/core';
import interRegular from '../assets/pdf-fonts/Inter-Regular.ttf?url';
import interBold from '../assets/pdf-fonts/Inter-Bold.ttf?url';
import anton from '../assets/pdf-fonts/Anton-Regular.ttf?url';
import { boardPreviewImage } from '../lib/exercisePreview';
import { buildSessionCard, type Labelled, type SessionCard, type SessionCardInput } from './sessionCard';

/** Base64 of the three TTF files. */
export interface CardFonts {
  regular: string;
  bold: string;
  display: string;
}

export interface CardImage {
  data: string;
  width: number;
  height: number;
}

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 36;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - MARGIN;
const INK = '#111b2e';
const MUTED = '#55647d';
const RULE = '#cfd8e6';
const BLOCKS = ['#ffd166', '#75efd0', '#acfa68', '#9cc9ff'];
const IMAGE_WIDTH = WIDTH * 0.44;
const IMAGE_HEIGHT = IMAGE_WIDTH * 10 / 16;

function register(pdf: jsPDF, fonts: CardFonts) {
  const add = (file: string, data: string, family: string, style: string) => {
    pdf.addFileToVFS(file, data);
    pdf.addFont(file, family, style);
  };
  add('Inter-Regular.ttf', fonts.regular, 'Inter', 'normal');
  add('Inter-Bold.ttf', fonts.bold, 'Inter', 'bold');
  add('Anton-Regular.ttf', fonts.display, 'Anton', 'normal');
}

/** The embedded fonts have the four arrows, but not the two-headed one. */
function printable<T>(value: T): T {
  if (typeof value === 'string') return value.replaceAll('↔', '←→') as T;
  if (Array.isArray(value)) return value.map(printable) as T;
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === 'board' ? item : printable(item)])) as T;
}

export function drawSessionCard(
  pdf: jsPDF,
  card: SessionCard,
  fonts: CardFonts,
  images: (CardImage | undefined)[],
  logo?: CardImage,
) {
  register(pdf, fonts);
  card = printable(card);
  let y = MARGIN;

  const style = (size: number, weight: 'normal' | 'bold' = 'normal', color = INK, family = 'Inter') => {
    pdf.setFont(family, weight);
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  };
  const wrap = (text: string, width: number): string[] => pdf.splitTextToSize(text, width) as string[];
  const room = (height: number) => {
    if (y + height <= BOTTOM) return;
    pdf.addPage();
    y = MARGIN;
  };
  /** Lines from the current position down, carried over to the next page. */
  const write = (lines: string[], x: number, size: number, weight: 'normal' | 'bold' = 'normal', color = INK) => {
    for (const line of lines) {
      room(size * 1.4);
      style(size, weight, color);
      pdf.text(line, x, y + size);
      y += size * 1.4;
    }
  };
  /** "Label: text" with a bold label, wrapped to the width. */
  const paragraph = ({ label, text }: Labelled, x: number, width: number, size = 10) => {
    if (!label) return write((style(size), wrap(text, width)), x, size);
    style(size, 'bold');
    const head = `${label}: `;
    const headWidth = pdf.getTextWidth(head);
    style(size);
    // A long label takes a line of its own; otherwise the text starts beside it.
    if (headWidth > width / 2) {
      write([`${label}:`], x, size, 'bold');
      style(size);
      return write(wrap(text, width), x, size);
    }
    const [first = '', ...rest] = wrap(text, width - headWidth);
    room(size * 1.4);
    style(size, 'bold');
    pdf.text(head, x, y + size);
    write([first], x + headWidth, size);
    if (rest.length) {
      const remaining = text.slice(text.indexOf(first) + first.length).trim();
      style(size);
      write(wrap(remaining, width), x, size);
    }
  };
  const rule = () => {
    pdf.setDrawColor(RULE);
    pdf.setLineWidth(0.75);
    pdf.line(MARGIN, y, MARGIN + WIDTH, y);
  };

  // Heading: name, date and club on the left, the club's badge on the right.
  const headWidth = logo ? WIDTH - 64 : WIDTH;
  if (logo) {
    const scale = 52 / Math.max(logo.width, logo.height);
    const width = logo.width * scale;
    pdf.addImage(logo.data, 'PNG', MARGIN + WIDTH - width, y, width, logo.height * scale);
  }
  style(24, 'normal', INK, 'Anton');
  for (const line of wrap(card.title, headWidth)) {
    pdf.text(line, MARGIN, y + 22);
    y += 29;
  }
  y += 2;
  for (const line of [card.subtitle, card.club].filter(Boolean)) {
    style(11, 'normal', line === card.club ? MUTED : INK);
    write(wrap(line, headWidth), MARGIN, 11, 'normal', line === card.club ? MUTED : INK);
  }
  y = Math.max(y, logo ? MARGIN + 52 : y) + 12;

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
      pdf.rect(x, y, width, 30, 'F');
      style(9, 'bold', '#08231f');
      pdf.text(String(index + 1), x + 4, y + 12);
      const minutes = `${item.minutes}'`;
      if (pdf.getTextWidth(minutes) <= width - 6) pdf.text(minutes, x + 4, y + 24);
      x += width + gap;
    });
    y += 42;
  }

  if (card.facts.length) {
    const column = WIDTH / card.facts.length;
    card.facts.forEach((fact, index) => {
      const x = MARGIN + column * index;
      style(14, 'bold');
      pdf.text(wrap(fact.value, column - 8)[0] ?? '', x, y + 14);
      style(8, 'normal', MUTED);
      pdf.text(wrap(fact.label, column - 8)[0] ?? '', x, y + 26);
    });
    y += 38;
  }

  for (const line of card.lead) {
    paragraph(line, MARGIN, WIDTH);
    y += 2;
  }

  card.exercises.forEach((item, index) => {
    const image = images[index];
    const textX = image ? MARGIN + IMAGE_WIDTH + 14 : MARGIN;
    const textWidth = image ? WIDTH - IMAGE_WIDTH - 14 : WIDTH;
    // Measured first, so that a block that fits on a page is never split.
    style(12, 'bold');
    const title = wrap(item.title, textWidth);
    style(9);
    const meta = wrap(item.meta, textWidth);
    style(10);
    const bodyLines = item.body.reduce((sum, part) => sum + wrap(part.label ? `${part.label}: ${part.text}` : part.text, textWidth).length, 0);
    const textHeight = title.length * 16.8 + meta.length * 12.6 + bodyLines * 14 + item.body.length * 3 + 4;
    const height = Math.max(textHeight, image ? IMAGE_HEIGHT : 0) + 22;
    y += 8;
    room(Math.min(height, BOTTOM - MARGIN));
    rule();
    y += 10;

    const top = y;
    const page = pdf.getCurrentPageInfo().pageNumber;
    if (image) pdf.addImage(image.data, 'JPEG', MARGIN, top, IMAGE_WIDTH, IMAGE_HEIGHT);
    write(title, textX, 12, 'bold');
    write(meta, textX, 9, 'normal', MUTED);
    y += 4;
    for (const part of item.body) {
      paragraph(part, textX, textWidth);
      y += 3;
    }
    if (image && pdf.getCurrentPageInfo().pageNumber === page) y = Math.max(y, top + IMAGE_HEIGHT);
  });

  for (const section of card.sections) {
    y += 8;
    // The heading stays with its first line.
    room(48);
    rule();
    y += 10;
    write([section.title], MARGIN, 12, 'bold');
    y += 2;
    for (const line of section.lines) {
      paragraph(line, MARGIN, WIDTH);
      y += 2;
    }
  }

  const pages = pdf.getNumberOfPages();
  if (pages > 1) {
    for (let page = 1; page <= pages; page += 1) {
      pdf.setPage(page);
      style(8, 'normal', MUTED);
      pdf.text(`${page} / ${pages}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 18, { align: 'right' });
    }
  }
}

async function fontData(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font not loaded: ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let start = 0; start < bytes.length; start += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(start, start + 0x8000));
  }
  return window.btoa(binary);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image not loaded'));
    image.src = source;
  });
}

async function boardPicture(board: BoardDocument | undefined): Promise<CardImage | undefined> {
  const source = board && boardPreviewImage(board);
  if (!source) return;
  const image = await loadImage(source);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 750;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#2d8a3e';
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

export async function downloadSessionPdf(input: SessionCardInput, filename: string) {
  const card = buildSessionCard(input);
  const [{ jsPDF }, regular, bold, display, logo] = await Promise.all([
    import('jspdf'), fontData(interRegular), fontData(interBold), fontData(anton), badge(card.logo),
  ]);
  const images: (CardImage | undefined)[] = [];
  for (const exercise of card.exercises) images.push(await boardPicture(exercise.board));
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
  drawSessionCard(pdf, card, { regular, bold, display }, images, logo);
  pdf.save(`${filename}.pdf`);
}
