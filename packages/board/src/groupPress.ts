import type Konva from 'konva';

/**
 * Where a mouse or a single finger went down, inside the stage: what a group drag starts from.
 * Null for a second finger, which is a zoom.
 */
export function pressPoint(e: Konva.KonvaEventObject<MouseEvent | TouchEvent | PointerEvent>) {
  const event = e.evt as MouseEvent & { touches?: TouchList };
  if (event.touches && event.touches.length !== 1) return null;
  const at = event.touches?.[0] ?? event;
  const box = e.target.getStage()?.container().getBoundingClientRect();
  return box ? { x: at.clientX - box.left, y: at.clientY - box.top } : null;
}
