/**
 * Export utilities for TMC Studio
 * Supports: PNG, JPG, GIF, PDF, SVG
 * 
 * Uses dynamic imports for heavy libraries (gifenc, jspdf)
 * to enable code splitting and reduce initial bundle size
 */

import { isLightPitch } from '@tmc/core';
import type Konva from 'konva';
import { drawMark } from '../stage/drawMark';
import { SITE_URL } from './pdfMark';
import type { GifTimelineFrame } from './gifTimeline';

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
  const layer = stage.findOne('.pitch-background')?.getLayer();
  const scale = layer?.scaleX() || 1;
  return stage.toCanvas({
    x: layer?.x() ?? 0,
    y: layer?.y() ?? 0,
    width: board.width * scale,
    height: board.height * scale,
    pixelRatio: pixelRatio / scale,
  });
}

/** The board as a PNG data URL with the TMC Studio mark, which every plan has. */
export function markedBoard(stage: Konva.Stage, board: BoardSize, pixelRatio: number, pitchColor: string): string {
  const canvas = boardCanvas(stage, board, pixelRatio);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  // Konva leaves its own scale on the context.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // On the grass: the space around it is transparent in a PNG.
  const background = stage.findOne('.pitch-background');
  const grass = background?.getClientRect({ relativeTo: background.getLayer() ?? undefined })
    ?? { x: 0, y: 0, ...board };
  ctx.translate(grass.x * pixelRatio, grass.y * pixelRatio);
  drawMark(ctx, grass.width * pixelRatio, grass.height * pixelRatio, isLightPitch(pitchColor));
  return canvas.toDataURL();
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

/**
 * Export all steps as multi-page PDF (lazy loaded jsPDF)
 */
export async function exportPDF(
  captureFrame: () => Promise<string>,
  goToStep: (index: number) => void,
  totalSteps: number,
  options: ExportOptions,
  onProgress?: (percent: number) => void
): Promise<void> {
  const frames: string[] = [];
  
  // Capture all frames
  for (let i = 0; i < totalSteps; i++) {
    goToStep(i);
    await new Promise((r) => setTimeout(r, 100));
    
    const dataUrl = await captureFrame();
    frames.push(dataUrl);
    onProgress?.((i + 1) / totalSteps * 100);
  }
  
  if (frames.length === 0) return;
  
  // Get dimensions from first frame
  // A picture that does not load must end with a message, not with silence.
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const picture = new Image();
    const timer = setTimeout(() => reject(new Error('Image load timed out')), 15_000);
    picture.onload = () => { clearTimeout(timer); resolve(picture); };
    picture.onerror = () => { clearTimeout(timer); reject(new Error('Failed to load image')); };
    picture.src = frames[0];
  });
  
  const { width, height } = img;
  
  // Lazy load jsPDF (code splitting)
  const { jsPDF } = await import('jspdf');
  
  // Create PDF with landscape/portrait based on dimensions
  const orientation = width > height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [width, height],
  });
  
  // Add each frame as a page
  frames.forEach((dataUrl, index) => {
    if (index > 0) {
      pdf.addPage([width, height], orientation);
    }
    pdf.addImage(dataUrl, 'PNG', 0, 0, width, height);
    // The mark is in the picture, in the lower left corner.
    pdf.link(0, height * 0.9, width * 0.45, height * 0.1, { url: SITE_URL });
  });
  
  pdf.save(`${options.filename}.pdf`);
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
