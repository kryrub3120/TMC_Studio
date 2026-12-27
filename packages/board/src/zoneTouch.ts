import type { Position } from '@tmc/core';
import { alongBoard } from './viewRotation.js';

/** Largest radius of a corner resize touch target, in screen pixels. */
export const ZONE_CORNER_TOUCH_RADIUS = 26;

/** Finger travel (screen px) before a touch becomes a drag; below it stays a tap. */
export const ZONE_TOUCH_DRAG_DISTANCE = 3;

/**
 * Share of the shorter zone side a corner target may cover. The rest of the
 * zone stays a drag area, so a selected zone can still be moved by finger.
 */
export const ZONE_CORNER_SIDE_SHARE = 0.25;

/**
 * Radius (in zone units) of a corner resize handle's touch hit area.
 * It follows the board zoom (constant on screen) and is capped so opposite
 * corners never reach the centre of the zone and do not steal a finger drag.
 */
export function zoneCornerHitRadius(width: number, height: number, scale: number): number {
  const safeScale = Math.max(scale, 0.0001);
  const limit = Math.min(width, height) * ZONE_CORNER_SIDE_SHARE;
  return Math.max(0, Math.min(ZONE_CORNER_TOUCH_RADIUS / safeScale, limit));
}

export interface ZoneDragOrigin {
  zoneX: number;
  zoneY: number;
  clientX: number;
  clientY: number;
}

/** New zone position for a finger moved from the drag origin (world units). */
export function zoneDragPosition(
  origin: ZoneDragOrigin,
  clientX: number,
  clientY: number,
  scale: Position,
  rotation = 0,
): Position {
  const moved = alongBoard(clientX - origin.clientX, clientY - origin.clientY, rotation);
  return {
    x: origin.zoneX + moved.x / (scale.x || 1),
    y: origin.zoneY + moved.y / (scale.y || 1),
  };
}

export interface ZoneTouchDragGate {
  isLocked: boolean;
  resizing: boolean;
  draggingVertex: boolean;
  alreadyDragging: boolean;
  touchCount: number;
  targetDraggable: boolean;
}

/**
 * A single finger on the zone body starts a move. Locks, resize handles,
 * polygon vertices and extra fingers keep their own behaviour.
 */
export function canStartZoneTouchDrag(gate: ZoneTouchDragGate): boolean {
  return (
    !gate.isLocked &&
    !gate.resizing &&
    !gate.draggingVertex &&
    !gate.alreadyDragging &&
    gate.touchCount === 1 &&
    !gate.targetDraggable
  );
}
