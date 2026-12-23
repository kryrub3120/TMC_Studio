/**
 * The show as a file to send to the players. Frames are drawn one after
 * another at exact times, so the video is smooth also on a slow device.
 */

import type { VideoCodec } from 'mediabunny';
import type { ShowRenderer } from './ShowRenderer';

export interface VideoFile {
  blob: Blob;
  extension: 'mp4' | 'webm' | 'gif';
}

interface VideoOptions {
  /** Creates a renderer of its own, so the show on the screen is not disturbed. */
  createRenderer: () => ShowRenderer;
  portrait: boolean;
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
/** Long and short side in drawing units; the video has 1.5 times as many pixels (1080p). */
const LONG = 1280;
const SHORT = 720;
const RATIO = 1.5;

const GIF_FPS = 12;
const GIF_RATIO = 0.6;

function prepare({ createRenderer, portrait }: Pick<VideoOptions, 'createRenderer' | 'portrait'>, ratio: number) {
  const width = portrait ? SHORT : LONG;
  const height = portrait ? LONG : SHORT;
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
    const [width, height] = options.portrait ? [SHORT, LONG] : [LONG, SHORT];
    const size = { width: width * RATIO, height: height * RATIO };
    if (await getFirstEncodableVideoCodec(['avc'], size)) return encode(options, 'avc', 'mp4');
    const open = await getFirstEncodableVideoCodec(['vp9', 'vp8'], size);
    if (open) return encode(options, open, 'webm');
  }
  return encodeGif(options);
}

/** One moment of the show as a picture, in the size of the video. */
export async function exportImage(options: Pick<VideoOptions, 'createRenderer' | 'portrait' | 'flat'> & { ms: number }): Promise<Blob> {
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
  // One palette for the whole GIF, taken from the end, where all is visible.
  const palette = quantize(pixels(to), 256);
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

export function download(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // Safari reads the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
