/** The picture of the show as the kind of file the coach asked for. */

import type { SaveFormat } from './showIntent';

export async function asPicture(format: SaveFormat, png: Blob): Promise<{ blob: Blob; extension: 'png' | 'jpg' | 'svg' }> {
  if (format !== 'jpg' && format !== 'svg') return { blob: png, extension: 'png' };
  const bitmap = await createImageBitmap(png);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  if (format === 'jpg') {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) throw new Error('Empty picture');
    return { blob, extension: 'jpg' };
  }
  const { width, height } = canvas;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <image width="${width}" height="${height}" xlink:href="${canvas.toDataURL()}"/>
</svg>`;
  return { blob: new Blob([svg], { type: 'image/svg+xml' }), extension: 'svg' };
}
