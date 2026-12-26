/**
 * What every PDF of TMC Studio has in common: the embedded fonts and the mark
 * with the address, which stands under the content of every page and is a link.
 */
import type { jsPDF } from 'jspdf';
import interRegular from '../assets/pdf-fonts/Inter-Regular.ttf?url';
import interBold from '../assets/pdf-fonts/Inter-Bold.ttf?url';
import anton from '../assets/pdf-fonts/Anton-Regular.ttf?url';
import { STROKES, WORDMARK, WORDMARK_WIDTH } from '../stage/drawMark';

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

export const SITE_URL = 'https://tmcstudio.app';
/** Height of the mark on a page, in points. */
export const MARK_HEIGHT = 15;

export function registerFonts(pdf: jsPDF, fonts: CardFonts) {
  const add = (file: string, data: string, family: string, style: string) => {
    pdf.addFileToVFS(file, data);
    pdf.addFont(file, family, style);
  };
  add('Inter-Regular.ttf', fonts.regular, 'Inter', 'normal');
  add('Inter-Bold.ttf', fonts.bold, 'Inter', 'bold');
  add('Anton-Regular.ttf', fonts.display, 'Anton', 'normal');
}

/** The fonts of the page have the four arrows, but not the two-headed one. */
export const printableText = (text: string) => text.replaceAll('↔', '←→');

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

export async function loadPdfFonts(): Promise<CardFonts> {
  const [regular, bold, display] = await Promise.all([fontData(interRegular), fontData(interBold), fontData(anton)]);
  return { regular, bold, display };
}

/** The mark in the colours for white paper, as a transparent PNG. */
export function markImage(): CardImage {
  const size = 96;
  const unit = (size * 0.74) / 716;
  const nameEnd = size * 1.62 + WORDMARK_WIDTH * unit;
  const canvas = document.createElement('canvas');
  const measure = canvas.getContext('2d')!;
  const address = `600 ${size * 0.66}px Inter, system-ui, sans-serif`;
  measure.font = address;
  canvas.width = Math.ceil(nameEnd + size * 0.55 + measure.measureText('tmcstudio.app').width);
  canvas.height = Math.ceil(size * 1.36);
  const ctx = canvas.getContext('2d')!;
  const top = size * 0.18;

  ctx.save();
  ctx.translate(0, top - size * 0.16);
  ctx.scale((size * 1.32) / 100, (size * 1.32) / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // The bright green of the mark cannot be read on white paper.
  STROKES.forEach(([color, lineWidth, path]) => {
    ctx.strokeStyle = color === '#acfa68' ? '#3f7b0a' : '#1f7a72';
    ctx.lineWidth = lineWidth;
    ctx.stroke(new Path2D(path));
  });
  ctx.fillStyle = '#3f7b0a';
  ctx.beginPath();
  ctx.arc(63, 15, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#10291c';
  ctx.save();
  ctx.translate(size * 1.62, top + size * 0.13);
  ctx.scale(unit, unit);
  ctx.translate(-66, 708);
  ctx.fill(new Path2D(WORDMARK));
  ctx.restore();

  ctx.font = address;
  ctx.textBaseline = 'middle';
  ctx.fillText('tmcstudio.app', nameEnd + size * 0.55, top + size * 0.52);
  return { data: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height };
}

export const markWidth = (mark: CardImage) => (MARK_HEIGHT * mark.width) / mark.height;

/** The mark on the current page, top left corner at (x, y). Clicking it opens the site. */
export function drawPageMark(pdf: jsPDF, mark: CardImage, x: number, y: number) {
  pdf.addImage(mark.data, 'PNG', x, y, markWidth(mark), MARK_HEIGHT, 'tmc-mark', 'FAST');
  pdf.link(x, y, markWidth(mark), MARK_HEIGHT, { url: SITE_URL });
}

/**
 * Saves the file, or opens the print window of the browser for it. A phone or a
 * tablet cannot print from a hidden frame, so there the file is saved and
 * printed from the viewer.
 */
export function deliverPdf(pdf: jsPDF, filename: string, print = false) {
  // With the built-in PDF viewer off, the frame never loads: save the file instead.
  if (!print || !window.matchMedia('(pointer: fine)').matches || navigator.pdfViewerEnabled === false) {
    pdf.save(`${filename}.pdf`);
    return;
  }
  document.getElementById('tmc-print-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'tmc-print-frame';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  const url = URL.createObjectURL(pdf.output('blob'));
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  };
  frame.src = url;
  document.body.appendChild(frame);
}
