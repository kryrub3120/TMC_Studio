/** The bright area of a step, in its shapes. */

import { createZone, type Position, type ZoneElement } from '@tmc/core';

/** A box, a circle, a lane across the whole pitch, or corners tapped one by one (flat x, y on the board). */
export type SpotlightShape = 'rect' | 'ellipse' | 'lane' | number[];

export function createSpotlight(
  shape: SpotlightShape,
  place: Position,
  board: { width: number; height: number; padding: number },
  gridSize: number,
): ZoneElement {
  const zone: ZoneElement = {
    ...createZone(place, 'rect', gridSize),
    fillColor: '#ffffff',
    opacity: 0.14,
    borderStyle: 'solid',
    borderColor: '#ffffff',
    spotlight: true,
  };
  if (Array.isArray(shape)) {
    const xs = shape.filter((_, i) => i % 2 === 0);
    const ys = shape.filter((_, i) => i % 2 === 1);
    const position = { x: Math.round(Math.min(...xs)), y: Math.round(Math.min(...ys)) };
    return {
      ...zone,
      shape: 'polygon',
      position,
      width: Math.round(Math.max(...xs)) - position.x,
      height: Math.round(Math.max(...ys)) - position.y,
      points: shape.map((value, i) => Math.round(value - (i % 2 === 0 ? position.x : position.y))),
    };
  }
  const inner = board.height - 2 * board.padding;
  const size = shape === 'lane'
    ? { width: Math.round(board.width * 0.14), height: Math.round(inner) }
    : shape === 'ellipse'
      ? { width: Math.round(board.height * 0.4), height: Math.round(board.height * 0.4) }
      : { width: Math.round(board.width * 0.3), height: Math.round(board.height * 0.36) };
  const keep = (value: number, max: number) => Math.round(Math.max(0, Math.min(max, value)));
  return {
    ...zone,
    ...size,
    shape: shape === 'ellipse' ? 'ellipse' : 'rect',
    position: {
      x: keep(place.x - size.width / 2, board.width - size.width),
      y: shape === 'lane' ? board.padding : keep(place.y - size.height / 2, board.height - size.height),
    },
  };
}

export const middleOf = ({ position, width, height, shape, points }: ZoneElement): Position => {
  if (shape !== 'polygon' || !points?.length) return { x: position.x + width / 2, y: position.y + height / 2 };
  const count = points.length / 2;
  return {
    x: position.x + points.reduce((sum, v, i) => (i % 2 ? sum : sum + v), 0) / count,
    y: position.y + points.reduce((sum, v, i) => (i % 2 ? sum + v : sum), 0) / count,
  };
};
