import type { BoardElement, PlayerOrientationSettings } from '@tmc/core';
import { finite } from './svg.js';

/** World coordinates, including the space occupied by player arms and vision. */
export function fittedViewBox(
  elements: BoardElement[],
  orientation?: PlayerOrientationSettings,
  /** Other things that must stay in view, as centres with half sizes. */
  boxes: readonly { x: number; y: number; rx: number; ry: number }[] = [],
) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  function include(x: number, y: number, radius = 0) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    left = Math.min(left, x - radius);
    top = Math.min(top, y - radius);
    right = Math.max(right, x + radius);
    bottom = Math.max(bottom, y + radius);
  }

  for (const element of elements) {
    if (element.type === 'arrow') {
      for (const point of [element.startPoint, element.endPoint, element.curveControl]) {
        if (point) include(point.x, point.y);
      }
    } else if (element.type === 'drawing') {
      for (let i = 0; i + 1 < element.points.length; i += 2) {
        include(element.points[i]!, element.points[i + 1]!, finite(element.strokeWidth) / 2);
      }
    } else {
      const { x, y } = element.position;
      include(x, y);
      switch (element.type) {
        case 'zone':
          include(x + element.width, y + element.height);
          break;
        case 'player': {
          const vision = orientation?.enabled && orientation.showVision && element.showVision !== false;
          const arms = orientation?.enabled && orientation.showArms;
          include(x, y, finite(element.radius, 18) * (vision ? 6 : arms ? 2.3 : 1));
          break;
        }
        case 'text':
          include(x + element.content.length * element.fontSize, y + element.fontSize);
          break;
        case 'ball':
          include(x, y, finite(element.radius, 8));
          break;
        case 'equipment':
          include(x, y, 10 * finite(element.scale, 1));
          break;
      }
    }
  }
  for (const { x, y, rx, ry } of boxes) {
    include(x - rx, y - ry);
    include(x + rx, y + ry);
  }
  if (!Number.isFinite(left)) return undefined;
  const margin = 32;
  return [left - margin, top - margin, right - left + 2 * margin, bottom - top + 2 * margin].join(' ');
}
