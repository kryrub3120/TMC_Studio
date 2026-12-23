import type { BoardDocument } from '@tmc/core';
import { renderBoardSvg } from '@tmc/board-svg';

/**
 * Half-pitch and penalty-area boards are already framed by the coach (throw-ins from
 * Throwinpedia, set pieces): cropping them to the players cut off the box and the
 * touchline. Only a full or plain pitch is zoomed to its elements.
 */
export function fitPreviewToElements(board: Pick<BoardDocument, 'pitchSettings'>): boolean {
  const view = board.pitchSettings?.view ?? 'full';
  return view !== 'half' && view !== 'penalty-area';
}

/**
 * The picture of a board as a 16:10 SVG image: the current step, or the first one
 * with anything on it. Undefined for an empty board. The width and height are
 * needed by canvas and html2canvas to draw the whole viewBox.
 */
export function boardPreviewImage(board: BoardDocument): string | undefined {
  const stepIndex = board.steps[board.currentStepIndex]?.elements.length
    ? board.currentStepIndex
    : board.steps.findIndex((step) => step.elements.length);
  if (stepIndex < 0) return;
  const svg = renderBoardSvg(board, { stepIndex, teamColors: 'document', fitToElements: fitPreviewToElements(board) });
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace('<svg ', '<svg width="1200" height="750" '))}`;
}
