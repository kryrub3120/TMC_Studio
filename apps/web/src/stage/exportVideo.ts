/**
 * The show as a file to send to the players. Frames are drawn one after
 * another at exact times, so the video is smooth also on a slow device.
 */

import type { VideoCodec } from 'mediabunny';
import type { PitchConfig } from '@tmc/core';
import { wholeFrame } from './framing';
import type { ShowRenderer } from './ShowRenderer';

export interface VideoFile {
  blob: Blob;
  extension: 'mp4' | 'webm' | 'gif';
}

interface VideoOptions {
  /** Creates a renderer of its own, so the show on the screen is not disturbed. */
  createRenderer: () => ShowRenderer;
  shape: Shape;
  /** Seen from straight above instead of in 2.5D. */
  flat: boolean;
  /** A GIF on purpose, not only where no video can be made. */
  gif?: boolean;
  /** Only this part of the animation, in milliseconds. */
  range?: { from: number; to: number };
  onProgress: (share: number) => void;
  signal: AbortSignal;
}

const FPS = 30;
export type Shape = 'wide' | 'square' | 'tall';

/** The file in drawing units; a video or picture has 1.5 times as many pixels (1080p). */
export const FRAMES: Record<Shape, { width: number; height: number }> = {
  wide: { width: 1280, height: 720 },
  square: { width: 720, height: 720 },
  tall: { width: 720, height: 1280 },
};
const RATIO = 1.5;

const GIF_FPS = 12;
/** The short side of a GIF is 540 pixels. */
const GIF_RATIO = 0.75;
/** Moments of the animation whose colours make up the palette of a GIF. */
const PALETTE_SAMPLES = 5;

/** The shape in which the visible pitch is the biggest. The window plays no part. */
export function shapeOf(pitch: PitchConfig): Shape {
  const { x0, y0, x1, y1 } = wholeFrame([], pitch);
  const across = x1 - x0;
  const down = y1 - y0;
  let best: Shape = 'wide';
  let most = 0;
  for (const shape of ['wide', 'square', 'tall'] as const) {
    const { width, height } = FRAMES[shape];
    // The band under the pitch is higher on a tall file: the mark has a line of its own.
    const band = Math.min(width, height) * (shape === 'tall' ? 0.158 : 0.094);
    const scale = Math.min((width - 20) / across, (height - 10 - band) / down);
    const share = (scale * scale * across * down) / (width * height);
    if (share > most) { most = share; best = shape; }
  }
  return best;
}

function prepare({ createRenderer, shape }: Pick<VideoOptions, 'createRenderer' | 'shape'>, ratio: number) {
  const { width, height } = FRAMES[shape];
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d', { willReadFrequently: ratio === GIF_RATIO });
  if (!ctx) throw new Error('No canvas for the video');
  const renderer = createRenderer();
  renderer.resize(width, height, ratio);
  return { canvas, ctx, renderer };
}

/** The browser stays responsive between frames. */
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** MP4 plays everywhere, so it comes first; WebM and then GIF are for browsers without it. */
export async function exportVideo(options: VideoOptions): Promise<VideoFile> {
  if (!options.gif && typeof VideoEncoder === 'function') {
    const { getFirstEncodableVideoCodec } = await import('mediabunny');
    const { width, height } = FRAMES[options.shape];
    const size = { width: width * RATIO, height: height * RATIO };
    if (await getFirstEncodableVideoCodec(['avc'], size)) return encode(options, 'avc', 'mp4');
    const open = await getFirstEncodableVideoCodec(['vp9', 'vp8'], size);
    if (open) return encode(options, open, 'webm');
  }
  return encodeGif(options);
}

/** One moment of the show as a picture, in the size of the video. */
export async function exportImage(options: Pick<VideoOptions, 'createRenderer' | 'shape' | 'flat'> & { ms: number }): Promise<Blob> {
  const { canvas, ctx, renderer } = prepare(options, RATIO);
  renderer.draw(ctx, options.ms, { flat: options.flat });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Empty picture');
  return blob;
}

async function encode(options: VideoOptions, codec: VideoCodec, extension: 'mp4' | 'webm'): Promise<VideoFile> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, WebMOutputFormat } = await import('mediabunny');
  const { canvas, ctx, renderer } = prepare(options, RATIO);
  const source = new CanvasSource(canvas, { codec, quality: new Quality('high'), keyFrameInterval: 2 });
  const target = new BufferTarget();
  const output = new Output({
    format: extension === 'mp4' ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(),
    target,
  });
  output.addVideoTrack(source, { frameRate: FPS });
  try {
    await output.start();
    const { from, to } = options.range ?? { from: 0, to: renderer.timeline.duration };
    const frames = Math.ceil(((to - from) / 1000) * FPS);
    for (let i = 0; i < frames; i += 1) {
      options.signal.throwIfAborted();
      renderer.draw(ctx, from + (i / FPS) * 1000, { flat: options.flat });
      await source.add(i / FPS, 1 / FPS);
      options.onProgress((i + 1) / frames);
      if (i % 4 === 0) await pause();
    }
    await output.finalize();
  } catch (error) {
    if (output.state !== 'finalized') await output.cancel().catch(() => undefined);
    throw error;
  }
  if (!target.buffer) throw new Error('Empty video');
  return { blob: new Blob([target.buffer], { type: `video/${extension}` }), extension };
}

async function encodeGif(options: VideoOptions): Promise<VideoFile> {
  const { GIFEncoder, applyPalette, quantize } = await import('gifenc');
  const { canvas, ctx, renderer } = prepare(options, GIF_RATIO);
  const { from, to } = options.range ?? { from: 0, to: renderer.timeline.duration };
  const pixels = (ms: number) => {
    renderer.draw(ctx, ms, { flat: options.flat });
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  };
  // One palette for the whole GIF, taken from moments all along it: a caption or
  // a zone of one step would otherwise come out in the colours of another.
  const size = canvas.width * canvas.height * 4;
  const samples = new Uint8ClampedArray(size * PALETTE_SAMPLES);
  for (let i = 0; i < PALETTE_SAMPLES; i += 1) {
    samples.set(pixels(from + ((to - from) * (i + 1)) / PALETTE_SAMPLES), i * size);
    await pause();
  }
  const palette = quantize(samples, 256);
  const gif = GIFEncoder();
  const frames = Math.ceil(((to - from) / 1000) * GIF_FPS);
  for (let i = 0; i < frames; i += 1) {
    options.signal.throwIfAborted();
    gif.writeFrame(applyPalette(pixels(from + (i / GIF_FPS) * 1000), palette), canvas.width, canvas.height, {
      ...(i === 0 ? { palette } : {}),
      delay: 1000 / GIF_FPS,
    });
    options.onProgress((i + 1) / frames);
    await pause();
  }
  gif.finish();
  return { blob: new Blob([new Uint8Array(gif.bytes())], { type: 'image/gif' }), extension: 'gif' };
}

/** A name that every system accepts. */
export function videoFileName(name: string, extension: string): string {
  const safe = name.replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80).trim();
  return `${safe || 'TMC Studio'}.${extension}`;
}

/** The system share sheet (WhatsApp, AirDrop, saving to Photos) can take these files. */
export function canShare(...files: File[]): boolean {
  return typeof navigator.canShare === 'function' && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files });
}

/** An iPhone or iPad (also an iPad that calls itself a Mac). */
function isAppleTouch(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/**
 * Saving (not sharing) goes through the share sheet only where Photos is behind it. On Android
 * the sheet usually has no way to keep a film, so the file is downloaded there.
 */
export function canSaveToPhotos(...files: File[]): boolean {
  return isAppleTouch() && canShare(...files);
}

/** Several files as one, so the computer is not asked to save them one by one. Films and pictures are packed already. */
export async function zipFiles(files: File[], name: string): Promise<File> {
  const { zipSync } = await import('fflate');
  const entries = await Promise.all(files.map(async (file) => [file.name, new Uint8Array(await file.arrayBuffer())] as const));
  const packed = zipSync(Object.fromEntries(entries), { level: 0 });
  return new File([new Uint8Array(packed)], videoFileName(name, 'zip'), { type: 'application/zip' });
}

export function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // Safari reads the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
