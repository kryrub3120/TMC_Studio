/**
 * useDragTrail - remembers where a dragged element has been.
 *
 * The board only keeps the end of a drag. For animations the way there matters
 * too, so drag events that bubble to the stage are collected in world units.
 * Konva sends the same events for a mouse, a finger and a pencil.
 */

import { useMemo } from 'react';
import type { Position } from '@tmc/core';

/** Points closer than this add nothing but noise. */
const MIN_POINT_DISTANCE = 3;

/** The part of a Konva drag event this needs. */
export interface TrailDragEvent {
  target: { id: () => string; x: () => number; y: () => number };
}

export interface DragTrail {
  start: (event: TrailDragEvent) => void;
  move: (event: TrailDragEvent) => void;
  /** Trail of the drag that just ended; empty if that element was not dragged. */
  take: (id: string) => Position[];
}

export function createDragTrail(): DragTrail {
  // One trail per element: several fingers can drag several players.
  const trails = new Map<string, Position[]>();
  return {
    start: ({ target }) => {
      if (target.id()) trails.set(target.id(), []);
    },
    move: ({ target }) => {
      const points = trails.get(target.id());
      if (!points) return;
      const point = { x: target.x(), y: target.y() };
      const last = points[points.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= MIN_POINT_DISTANCE) points.push(point);
    },
    take: (id) => {
      const points = trails.get(id) ?? [];
      trails.delete(id);
      return points;
    },
  };
}

export function useDragTrail(): DragTrail {
  return useMemo(createDragTrail, []);
}
