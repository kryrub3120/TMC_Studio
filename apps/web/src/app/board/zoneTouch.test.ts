import { describe, expect, it } from 'vitest';
import {
  canStartZoneTouchDrag,
  zoneCornerHitRadius,
  zoneDragPosition,
} from '../../../../../packages/board/src/zoneTouch';

const gate = {
  isLocked: false,
  resizing: false,
  draggingVertex: false,
  alreadyDragging: false,
  touchCount: 1,
  targetDraggable: false,
};

describe('zone touch dragging', () => {
  it('leaves a draggable centre next to the corner resize targets', () => {
    // Default 120×80 zone at the iPad landscape fit zoom (~1.04).
    const radius = zoneCornerHitRadius(120, 80, 1.04);
    expect(radius).toBeLessThanOrEqual(20);
    expect(80 - 2 * radius).toBeGreaterThanOrEqual(40);
  });

  it('keeps the corner target at 26 px on screen and clips it on small zones', () => {
    expect(zoneCornerHitRadius(400, 300, 0.5)).toBe(52);
    expect(zoneCornerHitRadius(40, 40, 1)).toBe(10);
  });

  it('moves in world units at any board zoom', () => {
    const moved = zoneDragPosition(
      { zoneX: 100, zoneY: 50, clientX: 200, clientY: 200 },
      300,
      240,
      { x: 2, y: 2 },
    );
    expect(moved).toEqual({ x: 150, y: 70 });
  });

  it('starts only for one finger on the zone body without locks or handles', () => {
    expect(canStartZoneTouchDrag(gate)).toBe(true);
    expect(canStartZoneTouchDrag({ ...gate, isLocked: true })).toBe(false);
    expect(canStartZoneTouchDrag({ ...gate, resizing: true })).toBe(false);
    expect(canStartZoneTouchDrag({ ...gate, draggingVertex: true })).toBe(false);
    expect(canStartZoneTouchDrag({ ...gate, alreadyDragging: true })).toBe(false);
    expect(canStartZoneTouchDrag({ ...gate, touchCount: 2 })).toBe(false);
    expect(canStartZoneTouchDrag({ ...gate, targetDraggable: true })).toBe(false);
  });
});
