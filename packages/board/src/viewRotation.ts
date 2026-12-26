import type Konva from 'konva';

/** How far the whole board is turned on screen (0, 90 or -90 degrees). */
export const viewRotation = (node: Konva.Node | null | undefined): number => node?.getLayer?.()?.rotation() ?? 0;

/** A finger's movement on screen, as a movement on a board turned by `rotation`. */
export function alongBoard(dx: number, dy: number, rotation: number): { x: number; y: number } {
  if (rotation === 90) return { x: dy, y: -dx };
  if (rotation === -90) return { x: -dy, y: dx };
  return { x: dx, y: dy };
}
