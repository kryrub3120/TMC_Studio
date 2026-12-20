import type { BoardDocument } from '@tmc/core';

/**
 * Half-pitch and penalty-area boards are already framed by the coach (throw-ins from
 * Throwinpedia, set pieces): cropping them to the players cut off the box and the
 * touchline. Only a full or plain pitch is zoomed to its elements.
 */
export function fitPreviewToElements(board: Pick<BoardDocument, 'pitchSettings'>): boolean {
  const view = board.pitchSettings?.view ?? 'full';
  return view !== 'half' && view !== 'penalty-area';
}
