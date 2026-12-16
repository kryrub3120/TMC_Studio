import { Resvg } from '@resvg/resvg-js';
import type { BoardDocument } from '@tmc/core';
import { renderBoardSvg, type BoardSvgOptions } from './index.js';

/** Rasterize the same diagram used on the page, centered in a 1200×630 OG canvas. */
export function renderBoardOgPng(board: BoardDocument, options?: BoardSvgOptions): Buffer {
  const svg = renderBoardSvg(board, options).replace('<svg ', '<svg x="0" y="0" width="1200" height="630" ');
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#2d8a3e"/>${svg}</svg>`;
  return new Resvg(canvas, { font: { defaultFontFamily: 'sans-serif' } }).render().asPng();
}
