/**
 * How the board lies on the screen: moved, zoomed and, on a phone or tablet,
 * turned by a quarter. Only the view turns; places in the project stay as they are.
 *
 * `pan` is always the top left corner of the board as seen.
 */
import type { PitchSettings, Position } from '@tmc/core';

export type Turn = 0 | 90 | -90;

export interface BoardSize { width: number; height: number }

/** The quarter turn that shows a project's pitch upright or lying. */
export function viewTurnFor(pitch: Partial<Pick<PitchSettings, 'orientation' | 'view'>> | undefined, portrait: boolean | null): Turn {
  if (portrait === null || (pitch?.orientation === 'portrait') === portrait) return 0;
  // As when the pitch itself is turned: half boards go the other way, to keep their goal on top.
  const crop = pitch?.view === 'half' || pitch?.view === 'penalty-area';
  return portrait !== crop ? 90 : -90;
}

export function seenSize(size: BoardSize, turn: Turn): BoardSize {
  return turn ? { width: size.height, height: size.width } : size;
}

export function toScreen(point: Position, pan: Position, scale: number, turn: Turn, board: BoardSize): Position {
  const seen = turn === 90 ? { x: board.height - point.y, y: point.x }
    : turn === -90 ? { x: point.y, y: board.width - point.x }
    : point;
  return { x: pan.x + seen.x * scale, y: pan.y + seen.y * scale };
}

export function toBoard(at: Position, pan: Position, scale: number, turn: Turn, board: BoardSize): Position {
  const x = (at.x - pan.x) / scale;
  const y = (at.y - pan.y) / scale;
  return turn === 90 ? { x: y, y: board.height - x }
    : turn === -90 ? { x: board.width - y, y: x }
    : { x, y };
}

/** Position and turn of a Konva layer that shows the board. */
export function layerPlace(pan: Position, scale: number, turn: Turn, board: BoardSize) {
  const origin = toScreen({ x: 0, y: 0 }, pan, scale, turn, board);
  return { ...origin, scaleX: scale, scaleY: scale, rotation: turn, viewPan: { x: pan.x, y: pan.y } };
}
