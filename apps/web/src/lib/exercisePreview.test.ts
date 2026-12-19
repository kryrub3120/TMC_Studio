import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { renderBoardSvg } from '@tmc/board-svg';
import type { BoardDocument } from '@tmc/core';
import { fitPreviewToElements } from './exercisePreview';

const sample = (code: string) =>
  JSON.parse(readFileSync(new URL(`../../../../content/samples/boards/${code}.json`, import.meta.url), 'utf8')) as BoardDocument;

describe('fitPreviewToElements', () => {
  it('shows a throw-in on the whole half pitch, like Throwinpedia', () => {
    const board = sample('A-903');
    expect(fitPreviewToElements(board)).toBe(false);
    const svg = renderBoardSvg(board, { stepIndex: 0, fitToElements: fitPreviewToElements(board) });
    const { width, height, padding } = board.pitchConfig;
    expect(svg).toContain(`viewBox="0 0 ${width + 2 * padding} ${height + 2 * padding}"`);
  });

  it('still zooms a rondo on a plain pitch to its players', () => {
    const board = sample('R-901');
    expect(fitPreviewToElements(board)).toBe(true);
    expect(renderBoardSvg(board, { stepIndex: 0, fitToElements: true })).not.toContain('viewBox="0 0 1130 760"');
  });
});
