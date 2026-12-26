/**
 * Camera of the 2.5D show: the board is tilted away from the viewer and seen in
 * perspective. Everything is in board pixels and screen (CSS) pixels.
 */

import type { Position } from '@tmc/core';

export interface Frame {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface ScreenPoint extends Position {
  /** Screen pixels per board pixel at this place. */
  scale: number;
}

export interface Camera {
  tilt: number;
  /** The board is seen from behind its left end (portrait screens). */
  turned: boolean;
  /** How much a circle on the ground is flattened. */
  squash: number;
  /** Place on the screen of a point `height` above the ground. */
  project: (x: number, y: number, height?: number) => ScreenPoint;
  /** Board line drawn on a row of the screen; null above the horizon. */
  row: (screenY: number) => { along: number; scale: number } | null;
  /** Screen x of the board's zero, for a row with the given scale. */
  rowStart: (scale: number) => number;
  /** A direction on the board as seen from the camera: right and away. */
  look: (dx: number, dy: number) => { right: number; away: number };
}

export interface CameraOptions {
  frame: Frame;
  width: number;
  height: number;
  tilt: number;
  /** Missing = decided by the shapes of the exercise and the screen. */
  turned?: boolean;
  /** Free room at the edges of the screen. */
  margin?: { top: number; bottom: number; side: number };
}

export const DEFAULT_MARGIN = { top: 20, bottom: 14, side: 12 };
export const MAX_TILT = 0.92;
const MIN_TILT = 0.52;

/** A wide exercise on a tall screen is shown from behind, or it would be tiny. */
export function isTurned(frame: Frame, width: number, height: number): boolean {
  return height > width * 1.1 && frame.x1 - frame.x0 > (frame.y1 - frame.y0) * 1.3;
}

export function createCamera({ frame, width, height, tilt, turned = isTurned(frame, width, height), margin = DEFAULT_MARGIN }: CameraOptions): Camera {
  const cx = (frame.x0 + frame.x1) / 2;
  const cy = (frame.y0 + frame.y1) / 2;
  const across = turned ? frame.y1 - frame.y0 : frame.x1 - frame.x0;
  const depth = turned ? frame.x1 - frame.x0 : frame.y1 - frame.y0;
  const distance = 1.6 * Math.max(across, depth);
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  const zoomAt = (away: number) => distance / Math.max(distance * 0.03, distance + away * sin);
  const near = { zoom: zoomAt(-depth / 2) };
  const far = { zoom: zoomAt(depth / 2) };
  const top = (-depth / 2) * cos * far.zoom;
  const bottom = (depth / 2) * cos * near.zoom;
  const freeHeight = height - margin.top - margin.bottom;
  const k = Math.min((width - 2 * margin.side) / (across * near.zoom), freeHeight / (bottom - top));
  const originX = width / 2;
  const originY = margin.top + (freeHeight - (bottom - top) * k) / 2 - top * k;

  const look = (dx: number, dy: number) => (turned ? { right: dy, away: dx } : { right: dx, away: -dy });
  return {
    tilt,
    turned,
    squash: Math.max(0.42, cos),
    look,
    project: (x, y, lift = 0) => {
      const { right, away } = look(x - cx, y - cy);
      const zoom = zoomAt(away);
      return {
        x: originX + right * zoom * k,
        y: originY - (away * cos + lift * sin) * zoom * k,
        scale: zoom * k,
      };
    },
    row: (screenY) => {
      const b = -(screenY - originY) / k;
      const bottomOfFraction = distance * cos - b * sin;
      if (bottomOfFraction <= 0) return null;
      const away = (b * distance) / bottomOfFraction;
      if (distance + away * sin <= distance * 0.03) return null;
      return { along: turned ? cx + away : cy - away, scale: zoomAt(away) * k };
    },
    rowStart: (scale) => originX - (turned ? cy : cx) * scale,
  };
}

/** The strongest tilt that still fills the screen. */
export function bestTilt(
  frame: Frame,
  width: number,
  height: number,
  turned?: boolean,
  margin = DEFAULT_MARGIN,
  /** How low the camera may stay, and how much of the free height the pitch has to take. */
  { least = MIN_TILT, share = 0.72 } = {},
): number {
  const free = height - (margin.bottom - DEFAULT_MARGIN.bottom);
  for (let tilt = MAX_TILT; tilt > least; tilt -= 0.04) {
    const camera = createCamera({ frame, width, height, tilt, turned, margin });
    const far = camera.project(camera.turned ? frame.x1 : frame.x0, frame.y0);
    const near = camera.project(frame.x0, camera.turned ? frame.y0 : frame.y1);
    if (near.y - far.y >= free * share) return tilt;
  }
  return least;
}
