import type { BoardDocument } from '@tmc/core';
import { pitchColor, renderBoardSvg } from '@tmc/board-svg';

/**
 * Half-pitch and penalty-area boards are already framed by the coach (throw-ins from
 * Throwinpedia, set pieces): cropping them to the players cut off the box and the
 * touchline. Only a full or plain pitch is zoomed to its elements.
 */
export function fitPreviewToElements(board: Pick<BoardDocument, 'pitchSettings'>): boolean {
  const view = board.pitchSettings?.view ?? 'full';
  return view !== 'half' && view !== 'penalty-area';
}

function previewStep(board: BoardDocument): number {
  return board.steps[board.currentStepIndex]?.elements.length
    ? board.currentStepIndex
    : board.steps.findIndex((step) => step.elements.length);
}

/**
 * The picture of a board as a 16:10 SVG image: the current step, or the first one
 * with anything on it. Undefined for an empty board. The width and height are
 * needed by canvas and html2canvas to draw the whole viewBox.
 */
export function boardPreviewImage(board: BoardDocument): string | undefined {
  const stepIndex = previewStep(board);
  if (stepIndex < 0) return;
  const svg = renderBoardSvg(board, { stepIndex, teamColors: 'document', fitToElements: fitPreviewToElements(board) });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg width="1200" height="750" '))}`;
}

/**
 * The same for a PDF, cut to the board's own shape: the current step, or the
 * first one with anything on it. Undefined for an empty board. The width and
 * height are needed by a canvas to draw the whole viewBox; `ratio` is its
 * width over height, kept between a tall and a very wide picture.
 */
export function boardPdfImage(board: BoardDocument, economy = false, mono = false): { src: string; ratio: number } | undefined {
  const stepIndex = previewStep(board);
  if (stepIndex < 0) return;
  const svg = renderBoardSvg(board, { stepIndex, teamColors: 'document', economy, mono, fitToElements: fitPreviewToElements(board) });
  const [, x, y, width, height] = /viewBox="(\S+) (\S+) (\S+) (\S+)"/.exec(svg)!.map(Number);
  const ratio = Math.min(1.75, Math.max(1.2, width / height));
  // Widen the window on the board to the shape of the picture and let its surface cover it.
  const wide = Math.max(width, height * ratio);
  const high = wide / ratio;
  const box = [x - (wide - width) / 2, y - (high - height) / 2, wide, high];
  const surface = economy || mono ? '#ffffff' : pitchColor(board);
  const framed = svg.replace(/viewBox="[^"]*"([^>]*)>/, (_, attributes: string) =>
    `viewBox="${box.join(' ')}"${attributes}><rect x="${box[0]}" y="${box[1]}" width="${wide}" height="${high}" fill="${surface}"/>`);
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(framed.replace('<svg ', `<svg width="1200" height="${Math.round(1200 / ratio)}" `))}`,
    ratio,
  };
}
