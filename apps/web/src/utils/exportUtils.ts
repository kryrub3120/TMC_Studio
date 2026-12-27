/**
 * Export utilities for TMC Studio
 * Supports: PNG, JPG, GIF, PDF, SVG
 * 
 * Uses dynamic imports for heavy libraries (gifenc, jspdf)
 * to enable code splitting and reduce initial bundle size
 */

import { isLightPitch } from '@tmc/core';
import type Konva from 'konva';
import { drawMark, markSize, markWidth } from '../stage/drawMark';
import type { GifTimelineFrame } from './gifTimeline';
import { drawBoardPage, drawBoardSheet, pageOrientation, sheetLayout, type BoardPage, type PerPage } from './boardPdf';
import { loadPdfFonts, markImage, registerFonts, type CardImage } from './pdfPage';

export interface ExportOptions {
  filename: string;
  pixelRatio?: number;
  stepDuration?: number;
}

export type ExportFormat = 'png' | 'png-all' | 'jpg' | 'pdf' | 'gif' | 'svg';

export interface BoardSize {
  width: number;
  height: number;
}

/**
 * The whole board in its own units, whatever the zoom, pan or panels show of it.
 * `pixelRatio` is counted against the board, not the screen.
 */
export function boardCanvas(stage: Konva.Stage, board: BoardSize, pixelRatio: number): HTMLCanvasElement {
  // The layers carry the zoom and pan of the view; the stage is only the window on them.
  const restore = unturned(stage);
  try {
    const layer = stage.findOne('.pitch-background')?.getLayer();
    const scale = layer?.scaleX() || 1;
    return stage.toCanvas({
      x: layer?.x() ?? 0,
      y: layer?.y() ?? 0,
      width: board.width * scale,
      height: board.height * scale,
      pixelRatio: pixelRatio / scale,
    });
  } finally {
    restore();
  }
}

/**
 * On a phone or tablet the board may lie turned on screen. A file shows it as the project
 * has it, so it is turned back for the moment of the picture. Returns how to turn it again.
 */
function unturned(stage: Konva.Stage): () => void {
  const layers = (stage.getLayers?.() ?? []).filter((layer) => layer.rotation());
  if (!layers.length) return () => {};
  const undo: (() => void)[] = [];
  const set = (node: Konva.Node, attrs: { x?: number; y?: number; rotation?: number }) => {
    const before = { x: node.x(), y: node.y(), rotation: node.rotation() };
    node.setAttrs(attrs);
    undo.push(() => node.setAttrs(before));
  };
  for (const layer of layers) {
    set(layer, { ...(layer.getAttr('viewPan') as { x: number; y: number }), rotation: 0 });
    for (const node of layer.find('.upright')) set(node, { rotation: 0 });
    for (const node of layer.find((n: Konva.Node) => !!n.getAttr('flatPlace'))) set(node, node.getAttr('flatPlace'));
  }
  return () => { for (const step of undo.reverse()) step(); };
}

/** Takes the colour out of a picture, for a black and white page. */
export function toGrey(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = image;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
  }
  ctx.putImageData(image, 0, 0);
}

/** Where the board file grows a strip under the pitch, and where the mark stands in it. */
export function markStrip(
  grass: { x: number; y: number; width: number; height: number },
  file: { width: number; height: number },
) {
  const size = markSize(file.width, file.height);
  // Goals of an upright pitch hang below it, so the strip starts under them.
  const upright = grass.height > grass.width;
  const top = upright ? file.height : grass.y + grass.height;
  const strip = Math.max(file.height - top, size * 2.2);
  return { size, upright, height: Math.round(top + strip), middle: top + strip / 2 };
}

/**
 * The board as a canvas for a file: on the colour of its pitch up to the edges, with
 * the TMC Studio mark, which every plan has, under the pitch and off its lines.
 */
export function markedCanvas(stage: Konva.Stage, board: BoardSize, pixelRatio: number, pitchColor: string): HTMLCanvasElement {
  const picture = boardCanvas(stage, board, pixelRatio);
  const background = stage.findOne('.pitch-background');
  const rect = background?.getClientRect({ relativeTo: background.getLayer() ?? undefined })
    ?? { x: 0, y: 0, ...board };
  const grass = {
    x: rect.x * pixelRatio, y: rect.y * pixelRatio,
    width: rect.width * pixelRatio, height: rect.height * pixelRatio,
  };
  const strip = markStrip(grass, picture);

  const canvas = document.createElement('canvas');
  canvas.width = picture.width;
  canvas.height = strip.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  ctx.fillStyle = pitchColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(picture, 0, 0);
  // Left under an upright pitch, right under a lying one.
  const x = strip.upright ? grass.x : grass.x + grass.width - markWidth(ctx, strip.size);
  drawMark(ctx, picture.width, picture.height, isLightPitch(pitchColor), { x: Math.max(0, x), y: strip.middle });
  return canvas;
}

export function markedBoard(stage: Konva.Stage, board: BoardSize, pixelRatio: number, pitchColor: string): string {
  return markedCanvas(stage, board, pixelRatio, pitchColor).toDataURL();
}

/**
 * Export single frame as PNG
 */
export function exportPNG(
  stage: { toDataURL: (opts: { pixelRatio: number }) => string },
  options: ExportOptions
): void {
  const dataUrl = stage.toDataURL({ pixelRatio: options.pixelRatio ?? 2 });
  const link = document.createElement('a');
  link.download = `${options.filename}.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * Export single frame as JPG (white background, quality 0.92)
 */
export function exportJPG(
  stage: { toDataURL: (opts: { pixelRatio: number; mimeType?: string }) => string },
  options: ExportOptions
): void {
  const pngDataUrl = stage.toDataURL({ pixelRatio: options.pixelRatio ?? 2 });
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // White background for JPG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const link = document.createElement('a');
    link.download = `${options.filename}.jpg`;
    link.href = jpgDataUrl;
    link.click();
  };
  img.src = pngDataUrl;
}

/**
 * Get image data from data URL
 */
async function getImageData(dataUrl: string): Promise<{ data: Uint8ClampedArray; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      resolve({
        data: imageData.data,
        width: canvas.width,
        height: canvas.height,
      });
    };
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = dataUrl;
  });
}

const PALETTE_SAMPLE_PIXELS = 400_000;

/** Every n-th RGBA pixel, at most `limit` of them. */
function samplePixels(rgba: Uint8ClampedArray, limit: number): Uint8ClampedArray {
  const total = rgba.length / 4;
  // Odd stride, so it does not follow the columns of an even-width image.
  const stride = Math.max(1, Math.ceil(total / Math.max(1, limit))) | 1;
  const out = new Uint8ClampedArray(Math.ceil(total / stride) * 4);
  for (let i = 0, o = 0; i < total; i += stride, o += 4) {
    out.set(rgba.subarray(i * 4, i * 4 + 4), o);
  }
  return out;
}

function joinPixels(parts: Uint8ClampedArray[]): Uint8ClampedArray {
  const out = new Uint8ClampedArray(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Export all steps as animated GIF using gifenc (lazy loaded). */
export async function exportGIF(
  captureFrame: () => Promise<string>,
  timeline: GifTimelineFrame[],
  showFrame: (stepIndex: number, progress: number) => void | Promise<void>,
  options: ExportOptions,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (timeline.length === 0) {
    throw new Error('No frames to export');
  }

  // Lazy load gifenc (code splitting)
  const { GIFEncoder, quantize, applyPalette } = await import('gifenc');

  const capture = async (frame: GifTimelineFrame) => {
    await showFrame(frame.stepIndex, frame.progress);
    return getImageData(await captureFrame());
  };

  // One palette for the whole animation: colours do not flicker, and it is
  // built from every step, because elements can appear in a later one.
  const stills = timeline.filter((frame) => frame.progress === 0);
  const samples: Uint8ClampedArray[] = [];
  for (const [i, still] of stills.entries()) {
    const { data } = await capture(still);
    samples.push(samplePixels(data, Math.floor(PALETTE_SAMPLE_PIXELS / stills.length)));
    onProgress?.(((i + 1) / stills.length) * 20);
  }
  const palette = quantize(joinPixels(samples), 256);

  // Frames are encoded one by one, so long animations do not fill the memory.
  const gif = GIFEncoder();
  for (const [i, frame] of timeline.entries()) {
    const { data, width, height } = await capture(frame);
    gif.writeFrame(applyPalette(data, palette), width, height, {
      ...(i === 0 ? { palette } : {}),
      delay: frame.delayMs, // Milliseconds; gifenc converts them itself.
    });
    onProgress?.(20 + ((i + 1) / timeline.length) * 80);
  }

  // Finish and download
  gif.finish();
  
  const output = gif.bytes();
  // Create blob from the Uint8Array (copy to ensure clean ArrayBuffer)
  const blob = new Blob([new Uint8Array(output)], { type: 'image/gif' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.download = `${options.filename}.gif`;
  link.href = url;
  link.click();
  
  URL.revokeObjectURL(url);
}

export interface PdfOptions extends ExportOptions {
  /** Colour of the grass: it also fills the space around it, where the goals stand. */
  background?: string;
  /** Number and name of a step, as printed on its page. */
  describeStep?: (index: number) => { counter: string; caption: string };
  /** How many steps share a sheet; one when missing. */
  perPage?: PerPage;
}

/**
 * Export all steps as an A4 PDF, one step per page (lazy loaded jsPDF)
 */
export async function exportPDF(
  captureFrame: () => Promise<string>,
  goToStep: (index: number) => void,
  /** How many steps from the first, or which ones. */
  steps: number | readonly number[],
  options: PdfOptions,
  onProgress?: (percent: number) => void
): Promise<void> {
  const background = options.background ?? '#ffffff';
  const pages: BoardPage[] = [];

  const wanted = typeof steps === 'number' ? Array.from({ length: steps }, (_, i) => i) : steps;
  // Capture all frames
  for (const [done, i] of wanted.entries()) {
    goToStep(i);
    await new Promise((r) => setTimeout(r, 100));

    pages.push({
      picture: await pagePicture(await captureFrame(), background),
      ...(options.describeStep?.(i) ?? { counter: '', caption: '' }),
    });
    onProgress?.((done + 1) / wanted.length * 100);
  }

  if (pages.length === 0) return;

  // Lazy load jsPDF (code splitting)
  const [{ jsPDF }, fonts] = await Promise.all([import('jspdf'), loadPdfFonts()]);
  const perPage = pages.length > 1 ? options.perPage ?? 1 : 1;
  const orientation = perPage > 1 ? sheetLayout(pages[0].picture, perPage).orientation : pageOrientation(pages[0].picture);
  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4', compress: true });
  registerFonts(pdf, fonts);
  const shared = { title: options.filename, mark: markImage(), forPrint: isLightPitch(background) };

  for (let start = 0; start < pages.length; start += perPage) {
    if (start > 0) pdf.addPage('a4', orientation);
    if (perPage > 1) drawBoardSheet(pdf, pages.slice(start, start + perPage), perPage, shared);
    else drawBoardPage(pdf, pages[start], shared);
  }

  pdf.save(`${options.filename}.pdf`);
}

/** The captured board on the colour of its grass, as JPEG to keep the file small. */
async function pagePicture(dataUrl: string, background: string): Promise<CardImage> {
  // A picture that does not load must end with a message, not with silence.
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const picture = new Image();
    const timer = setTimeout(() => reject(new Error('Image load timed out')), 15_000);
    picture.onload = () => { clearTimeout(timer); resolve(picture); };
    picture.onerror = () => { clearTimeout(timer); reject(new Error('Failed to load image')); };
    picture.src = dataUrl;
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return { data: canvas.toDataURL('image/jpeg', 0.92), width: canvas.width, height: canvas.height };
}

/**
 * Export current view as SVG
 * Note: This is a simplified SVG export - elements are embedded as images
 */
export async function exportSVG(
  stage: { toDataURL: (opts: { pixelRatio: number }) => string },
  width: number,
  height: number,
  options: ExportOptions
): Promise<void> {
  const dataUrl = stage.toDataURL({ pixelRatio: options.pixelRatio ?? 2 });
  
  // Create SVG with embedded image
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" 
     xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <title>${options.filename}</title>
  <image x="0" y="0" width="${width}" height="${height}" xlink:href="${dataUrl}"/>
</svg>`;
  
  const blob = new Blob([svg], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${options.filename}.svg`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
