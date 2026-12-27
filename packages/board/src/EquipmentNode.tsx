/**
 * EquipmentNode - Renders training equipment (goals, cones, mannequins, etc.)
 * Refactored: shapes extracted to equipment/ module
 * Adds corner drag-handles for uniform scale resize (rotation-aware).
 */

import { pressPoint } from './groupPress';
import React from 'react';
import type Konva from 'konva';
import { rotationFromTouch, roundHandleHit, useHandleTouch } from './useHandleTouch';
import { Group, Rect, Circle, Line, Arc } from 'react-konva';
import type { EquipmentElement } from '@tmc/core';
import { EQUIPMENT_RENDERERS, getEquipmentHitBounds } from './equipment';
import { cursorGrab, cursorDefault, applyGrabbing, applyGrab } from './cursorUtils';

export interface EquipmentNodeProps {
  /** How far the board is turned on screen. */
  viewTurn?: number;
  element: EquipmentElement;
  isSelected: boolean;
  isLocked?: boolean;
  isPrintMode?: boolean;
  onSelect: (id: string, addToSelection: boolean) => void;
  onDragEnd: (id: string, x: number, y: number) => void;
  /** Called on mousedown - return true to prevent Konva's default drag (for multi-drag) */
  onDragStart?: (id: string, mouseX: number, mouseY: number) => boolean;
  /** Commit a new absolute scale after drag-resize. */
  onRotate?: (id: string, delta: number) => void;
  onResize?: (id: string, scale: number) => void;
}

const MIN_SCALE = 0.25;
const MAX_SCALE = 3;

/**
 * Sanitize colors for print mode — ALL equipment renders as black on paper
 * to ensure crisp B/W output regardless of equipment type or custom color.
 */
function sanitizeForPrint(color: string, isPrintMode: boolean): string {
  if (!isPrintMode) return color;
  // In print mode, every color becomes black — pure B/W output
  return '#000000';
}

type Corner = 'nw' | 'ne' | 'se' | 'sw';

export const EquipmentNode: React.FC<EquipmentNodeProps> = ({
  element,
  isSelected,
  isLocked = false,
  isPrintMode,
  onSelect,
  onDragEnd,
  onDragStart,
  onRotate,
  onResize,
  viewTurn = 0,
}) => {
  const { id, position, equipmentType, variant, rotation, color, scale } = element;
  const groupRef = React.useRef<any>(null);

  // Live preview scale during a resize drag (null when not resizing).
  const [previewScale, setPreviewScale] = React.useState<number | null>(null);
  const [activeCorner, setActiveCorner] = React.useState<Corner | null>(null);
  const [multiDragActive, setMultiDragActive] = React.useState(false);
  const resizeStart = React.useRef<{ startScale: number; startDist: number } | null>(null);

  const [touchRotation, setTouchRotation] = React.useState<number | null>(null);
  const allowTouch = isSelected && !isLocked && !isPrintMode;
  const touchHandles = allowTouch && typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  const track = useHandleTouch<number>(allowTouch);
  const effScale = previewScale ?? scale;

  // Sanitize white to black in print mode (only for white equipment)
  const effectiveColor = color ? sanitizeForPrint(color, isPrintMode ?? false) : color;

  // Get hit area from centralized function (reflects live preview scale)
  const hitBounds = getEquipmentHitBounds({ ...element, scale: effScale });

  // Get shape renderer from map
  const ShapeComponent = EQUIPMENT_RENDERERS[equipmentType];

  const handleClick = (e: any) => {
    // A right click only opens the wheel; it must not narrow a chosen group to one.
    if (e.evt?.button === 2) return;
    const addToSelection = !!(e.evt?.shiftKey || e.evt?.metaKey || e.evt?.ctrlKey);
    onSelect(id, addToSelection);
  };

  const handleContextMenu = (e: any) => {
    // Prevent native browser context menu
    e.evt.preventDefault();
    // DO NOT set e.cancelBubble - let event reach Stage for global menu handler
  };

  const handleMouseDown = (e: any) => {
    // Block marquee selection on right-click only
    if (e.evt.button === 2) {
      e.cancelBubble = true;
      setMultiDragActive(false);
      return;
    }
    if (isLocked || activeCorner) {
      setMultiDragActive(false);
      return;
    }
    if (!onDragStart) {
      setMultiDragActive(false);
      return;
    }

    const at = pressPoint(e);
    const shouldMultiDrag = !!at && onDragStart(id, at.x, at.y);
    if (shouldMultiDrag) {
      e.cancelBubble = true;
      setMultiDragActive(true);
      return;
    }
    setMultiDragActive(false);
  };

  const handleDragStart = () => {
    if (multiDragActive || isLocked) return;
    applyGrabbing(groupRef);
  };

  const handleDragEnd = (e: any) => {
    if (multiDragActive) return;
    applyGrab(groupRef);
    if (isLocked) return;
    onDragEnd(id, e.target.x(), e.target.y());
  };

  // ─── Resize handles ────────────────────────────────────────────────
  // Uniform scale around the shape's bounding-box centre. Using the bbox
  // centre (rather than the group pivot, which sits at the base for goals /
  // mannequins / poles) keeps every corner symmetric, so dragging a corner
  // outward always grows and inward always shrinks. getRelativePointerPosition
  // returns unrotated local coords, so this works at any rotation.
  // distRef holds the fixed bbox-centre captured at drag start.
  const distRef = React.useRef<{ cx: number; cy: number } | null>(null);

  const localPointer = React.useCallback(() => {
    const group = groupRef.current;
    if (!group) return null;
    return group.getRelativePointerPosition() as { x: number; y: number } | null;
  }, []);

  const handleResizeStart = (corner: Corner) => (e: any) => {
    e.cancelBubble = true;
    if (isLocked) return;
    const group = groupRef.current;
    const stage = group?.getStage?.();
    if (stage) stage.setPointersPositions(e.evt);
    const b = getEquipmentHitBounds({ ...element, scale });
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const p = localPointer();
    if (!p) return;
    const startDist = Math.hypot(p.x - cx, p.y - cy);
    if (startDist < 1) return;
    distRef.current = { cx, cy };
    resizeStart.current = { startScale: scale, startDist };
    setActiveCorner(corner);
    setPreviewScale(scale);
  };

  React.useEffect(() => {
    if (!activeCorner) return;

    const onMove = (ev: MouseEvent) => {
      const group = groupRef.current;
      const stage = group?.getStage?.();
      if (stage) stage.setPointersPositions(ev);
      const data = resizeStart.current;
      const ref = distRef.current;
      const p = localPointer();
      if (!data || !ref || !p) return;
      const dist = Math.hypot(p.x - ref.cx, p.y - ref.cy);
      const ratio = dist / data.startDist;
      const next = Math.max(MIN_SCALE, Math.min(MAX_SCALE, data.startScale * ratio));
      setPreviewScale(next);
    };

    const onUp = () => {
      const finalScale = previewScale;
      setActiveCorner(null);
      resizeStart.current = null;
      distRef.current = null;
      setPreviewScale(null);
      if (finalScale != null && onResize && Math.abs(finalScale - scale) > 0.001) {
        onResize(id, finalScale);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [activeCorner, localPointer, previewScale, onResize, id, scale, element]);

  const resizeTouch = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const group: Konva.Group = groupRef.current;
    if (!group || !onResize || e.evt.touches.length !== 1) return;
    const rect = group.getStage()!.container().getBoundingClientRect();
    const transform = group.getAbsoluteTransform().copy().invert();
    const cx = hitBounds.x + hitBounds.width / 2;
    const cy = hitBounds.y + hitBounds.height / 2;
    const distance = (touch: Touch) => {
      const p = transform.point({ x: touch.clientX - rect.left, y: touch.clientY - rect.top });
      return Math.hypot(p.x - cx, p.y - cy);
    };
    const start = distance(e.evt.touches[0]);
    if (start < 1) return;
    track(e, (point) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale * distance(point) / start)),
      setPreviewScale, (next) => {
        if (Math.abs(next - scale) > 0.001) onResize(id, next);
      });
  };

  const rotateTouch = (e: Konva.KonvaEventObject<TouchEvent>) => {
    if (!groupRef.current || !onRotate || e.evt.touches.length !== 1) return;
    track(e, rotationFromTouch(groupRef.current, e.evt.touches[0], rotation), setTouchRotation,
      (next) => { if (next !== rotation) onRotate(id, next - rotation); });
  };

  // Push handles a few px outside the bbox so they sit clear of the shape.
  const HANDLE_OUT = 5;
  const bx0 = hitBounds.x - HANDLE_OUT;
  const by0 = hitBounds.y - HANDLE_OUT;
  const bx1 = hitBounds.x + hitBounds.width + HANDLE_OUT;
  const by1 = hitBounds.y + hitBounds.height + HANDLE_OUT;
  const corners: Array<{ pos: Corner; x: number; y: number; cursor: string }> = [
    { pos: 'nw', x: bx0, y: by0, cursor: 'nwse-resize' },
    { pos: 'ne', x: bx1, y: by0, cursor: 'nesw-resize' },
    { pos: 'se', x: bx1, y: by1, cursor: 'nwse-resize' },
    { pos: 'sw', x: bx0, y: by1, cursor: 'nesw-resize' },
  ];

  const standing = element.equipmentType === 'cone' || element.equipmentType === 'pole'
    || (element.equipmentType === 'mannequin' && element.variant === 'standard');

  return (
    <Group
      ref={groupRef}
      id={id}
      x={position.x}
      y={position.y}
      rotation={touchRotation ?? rotation}
      draggable={!multiDragActive && !activeCorner && !isLocked && previewScale === null && touchRotation === null}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {/* Hit area (listening=true) - MUST BE FIRST for proper event capture */}
      <Rect
        x={hitBounds.x}
        y={hitBounds.y}
        width={hitBounds.width}
        height={hitBounds.height}
        fill="transparent"
        listening={true}
        onClick={handleClick}
        onTap={handleClick}
        onContextMenu={handleContextMenu}
        onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
        onPointerDown={handleMouseDown}
        onMouseEnter={isLocked ? cursorDefault : cursorGrab}
        onMouseLeave={cursorDefault}
      />

      {/* Selection highlight (listening=false) */}
      {isSelected && (
        <Rect
          x={hitBounds.x}
          y={hitBounds.y}
          width={hitBounds.width}
          height={hitBounds.height}
          stroke="#3b82f6"
          strokeWidth={2}
          dash={[5, 5]}
          opacity={0.6}
          fill="transparent"
          listening={false}
        />
      )}

      {/* Equipment shape (listening=false). Cones, poles and dummies are seen from the side: they keep standing. */}
      <Group listening={false} name={standing ? 'upright' : undefined} rotation={standing ? -viewTurn : 0}>
        {ShapeComponent && <ShapeComponent color={effectiveColor} scale={effScale} variant={variant} />}
      </Group>

      {touchHandles && onRotate && (
        <Group x={(bx0 + bx1) / 2} y={by0 - 38}>
          <Line points={[0, 12, 0, 38]} stroke="white" strokeWidth={2} listening={false} />
          <Circle radius={12} fill="#065f46" stroke="white" strokeWidth={2}
            hitFunc={roundHandleHit} onTouchStart={rotateTouch} />
          <Arc innerRadius={5} outerRadius={7} angle={285} rotation={-60} fill="white" listening={false} />
          <Line points={[-1,-6, 5,-7, 4,-2]} closed fill="white" listening={false} />
        </Group>
      )}

      {/* Resize handles (corner, uniform scale) */}
      {isSelected && !isLocked && onResize &&
        corners.map(({ pos, x, y, cursor }) => (
          <Rect
            key={pos}
            x={x - 8}
            y={y - 8}
            width={16}
            height={16}
            fill="#fff"
            stroke="#3b82f6"
            strokeWidth={2.5}
            cornerRadius={touchHandles ? 8 : 3}
            hitFunc={touchHandles ? (ctx, shape) => {
              const radius = Math.min(22 / shape.getAbsoluteScale().x, (bx1 - bx0) * 0.45, (by1 - by0) * 0.45);
              ctx.beginPath();
              ctx.arc(8, 8, Math.max(8, radius - 1), 0, Math.PI * 2, false);
              ctx.closePath();
              ctx.fillStrokeShape(shape);
            } : undefined}
            onTouchStart={resizeTouch}
            onMouseDown={handleResizeStart(pos)}
            onDblClick={(e) => {
              e.cancelBubble = true;
              // Double-click a handle → reset to default size (scale 1).
              if (onResize && Math.abs(scale - 1) > 0.001) onResize(id, 1);
            }}
            onDblTap={(e) => {
              e.cancelBubble = true;
              if (onResize && Math.abs(scale - 1) > 0.001) onResize(id, 1);
            }}
            onMouseEnter={(e) => {
              const container = e.target.getStage()?.container();
              if (container) container.style.cursor = cursor;
            }}
            onMouseLeave={(e) => {
              const container = e.target.getStage()?.container();
              if (container) container.style.cursor = 'default';
            }}
          />
        ))}
    </Group>
  );
};

export default EquipmentNode;
