import { Resvg } from '@resvg/resvg-js';
import type { BoardDocument } from '@tmc/core';
import { boardOgSvg, type BoardSvgOptions } from './index.js';

/** Rasterize the same diagram used on the page, centered in a 1200×630 OG canvas. */
export function renderBoardOgPng(board: BoardDocument, options?: BoardSvgOptions): Buffer {
  return new Resvg(boardOgSvg(board, options), { font: { defaultFontFamily: 'sans-serif' } }).render().asPng();
}
