/**
 * ZoneNode - Konva Zone component with resize handles (rect/ellipse) and
 * polygon vertex editing.
 *
 * - rect/ellipse: 8 handles with a mouse, four larger corners on touch.
 * - polygon: draggable vertex handles; double-click an edge to add a vertex;
 *   right-click a vertex to remove it. The whole shape drags as a group.
 */

import React, { useRef, useCallback, useEffect, useState } from 'react';
import { Group, Rect, Ellipse, Line, Circle } from 'react-konva';
import type Konva from 'konva';
import { cursorGrab, cursorDefault, applyGrabbing, applyGrab } from './cursorUtils';
import type { ZoneElement, Position, PitchConfig } from '@tmc/core';

export interface ZoneNodeProps {
  zone: ZoneElement;
  pitchConfig: PitchConfig;
  isSelected: boolean;
  isLocked?: boolean;
  onSelect: (id: string, addToSelection: boolean) => void;
  onDragEnd: (id: string, position: Position) => void;
  /** Called on mousedown - return true to prevent Konva's default drag (for multi-drag) */
  onDragStart?: (id: string, mouseX: number, mouseY: number) => boolean;
  onResize?: (id: string, position: Position, width: number, height: number) => void;
  /** Replace polygon vertices (flat array relative to zone.position). */
  onUpdatePoints?: (id: string, points: number[]) => void;
}

/** Zone color presets */
export const ZONE_COLOR_PRESETS = [
  { name: 'Green', value: '#22c55e' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Purple', value: '#a855f7' },
  { name: 'Orange', value: '#f97316' },
];

/** Handle positions for 8-point resize */
type HandlePosition = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/** Darken a hex color by percent (for a visible default border over same-hue fill). */
function darkenHex(hex: string, percent = 25): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const num = parseInt(m[1], 16);
  const amt = Math.round(2.55 * percent);
  const r = Math.max(0, (num >> 16) - amt);
  const g = Math.max(0, ((num >> 8) & 0xff) - amt);
  const b = Math.max(0, (num & 0xff) - amt);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** ZoneNode component */
export const ZoneNode: React.FC<ZoneNodeProps> = ({
  zone,
  pitchConfig: _pitchConfig,
  isSelected,
  isLocked = false,
  onSelect,
  onDragEnd,
  onDragStart,
  onResize,
  onUpdatePoints,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const [multiDragActive, setMultiDragActive] = useState(false);

  const isPolygon = zone.shape === 'polygon';

  // Resize state (rect/ellipse)
  const [activeHandle, setActiveHandle] = useState<HandlePosition | null>(null);
  const resizeDataRef = useRef<{
    touchId?: number;
    scale: Position;
    latest?: { x: number; y: number; width: number; height: number };
    startMouseX: number;
    startMouseY: number;
    startZoneX: number;
    startZoneY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  // Preview bounds during resize
  const [previewBounds, setPreviewBounds] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);

  // Polygon vertex-drag preview state
  const [previewPoints, setPreviewPoints] = useState<number[] | null>(null);
  const [draggingVertex, setDraggingVertex] = useState(false);

  // Display values
  const displayX = previewBounds?.x ?? zone.position.x;
  const displayY = previewBounds?.y ?? zone.position.y;
  const displayWidth = previewBounds?.width ?? zone.width;
  const displayHeight = previewBounds?.height ?? zone.height;

  const borderWidth = zone.borderWidth ?? 3;
  const borderDash = zone.borderStyle === 'dashed' ? [borderWidth * 2, borderWidth] : undefined;
  const borderStroke = zone.borderStyle !== 'none' ? (zone.borderColor || darkenHex(zone.fillColor, 30)) : undefined;

  // Current polygon points (preview while dragging a vertex, else committed)
  const points = previewPoints ?? zone.points ?? [];

  // ===== Resize (rect/ellipse) =====
  const calculateBounds = useCallback((handle: HandlePosition, mouseX: number, mouseY: number) => {
    const data = resizeDataRef.current;
    if (!data) return null;

    const dx = (mouseX - data.startMouseX) / data.scale.x;
    const dy = (mouseY - data.startMouseY) / data.scale.y;
    const minSize = 20;

    let x = data.startZoneX;
    let y = data.startZoneY;
    let w = data.startWidth;
    let h = data.startHeight;

    switch (handle) {
      case 'nw':
        w = Math.max(minSize, data.startWidth - dx);
        h = Math.max(minSize, data.startHeight - dy);
        x = data.startZoneX + data.startWidth - w;
        y = data.startZoneY + data.startHeight - h;
        break;
      case 'n':
        h = Math.max(minSize, data.startHeight - dy);
        y = data.startZoneY + data.startHeight - h;
        break;
      case 'ne':
        w = Math.max(minSize, data.startWidth + dx);
        h = Math.max(minSize, data.startHeight - dy);
        y = data.startZoneY + data.startHeight - h;
        break;
      case 'e':
        w = Math.max(minSize, data.startWidth + dx);
        break;
      case 'se':
        w = Math.max(minSize, data.startWidth + dx);
        h = Math.max(minSize, data.startHeight + dy);
        break;
      case 's':
        h = Math.max(minSize, data.startHeight + dy);
        break;
      case 'sw':
        w = Math.max(minSize, data.startWidth - dx);
        h = Math.max(minSize, data.startHeight + dy);
        x = data.startZoneX + data.startWidth - w;
        break;
      case 'w':
        w = Math.max(minSize, data.startWidth - dx);
        x = data.startZoneX + data.startWidth - w;
        break;
    }

    return { x, y, width: w, height: h };
  }, []);

  useEffect(() => {
    const drag = resizeDataRef.current;
    if (!activeHandle || !drag) return;
    const finish = (commit = false) => {
      if (resizeDataRef.current !== drag) return;
      resizeDataRef.current = null;
      setActiveHandle(null);
      setPreviewBounds(null);
      const bounds = drag.latest;
      if (commit && bounds && (bounds.width !== drag.startWidth || bounds.height !== drag.startHeight)) {
        onResize?.(zone.id, { x: bounds.x, y: bounds.y }, bounds.width, bounds.height);
      }
    };
    const cancel = () => finish();
    if (!isSelected || isLocked) return cancel();

    const move = (point: Touch | MouseEvent) => {
      if (resizeDataRef.current !== drag) return;
      const bounds = calculateBounds(activeHandle, point.clientX, point.clientY);
      if (!bounds) return;
      drag.latest = bounds;
      setPreviewBounds(bounds);
    };
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    window.addEventListener('blur', cancel, options);
    if (drag.touchId === undefined) {
      window.addEventListener('mousemove', move, options);
      window.addEventListener('mouseup', () => finish(true), options);
    } else {
      window.addEventListener('touchstart', cancel, options);
      window.addEventListener('touchcancel', cancel, options);
      window.addEventListener('touchmove', (event) => {
        if (event.touches.length !== 1 || event.touches[0].identifier !== drag.touchId) return cancel();
        move(event.touches[0]);
      }, options);
      window.addEventListener('touchend', (event) => {
        finish(event.touches.length === 0 && event.changedTouches[0]?.identifier === drag.touchId);
      }, options);
    }
    return () => listeners.abort();
  }, [activeHandle, calculateBounds, isSelected, isLocked, zone.id, onResize]);

  const handleClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true;
      onSelect(zone.id, e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey);
    },
    [zone.id, onSelect]
  );

  const handleGroupMouseDown = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      if (isLocked || activeHandle || draggingVertex) {
        setMultiDragActive(false);
        return;
      }
      if (!onDragStart) {
        setMultiDragActive(false);
        return;
      }

      const stage = e.target.getStage();
      const rect = stage?.container().getBoundingClientRect();
      if (!rect) {
        setMultiDragActive(false);
        return;
      }

      const shouldMultiDrag = onDragStart(
        zone.id,
        e.evt.clientX - rect.left,
        e.evt.clientY - rect.top
      );
      if (shouldMultiDrag) {
        e.cancelBubble = true;
        setMultiDragActive(true);
        return;
      }
      setMultiDragActive(false);
    },
    [zone.id, isLocked, activeHandle, draggingVertex, onDragStart]
  );

  const handleGroupDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>) => {
      if (multiDragActive || activeHandle || draggingVertex) return;
      applyGrab(groupRef);
      const node = e.target;
      onDragEnd(zone.id, { x: node.x(), y: node.y() });
    },
    [zone.id, onDragEnd, multiDragActive, activeHandle, draggingVertex]
  );

  const handleResizeStart = useCallback(
    (handle: HandlePosition, e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      e.cancelBubble = true;
      if (isLocked || resizeDataRef.current) return;
      const touches = 'touches' in e.evt ? e.evt.touches : undefined;
      if (touches && touches.length !== 1) return;
      const point = 'touches' in e.evt ? e.evt.touches[0] : e.evt;
      resizeDataRef.current = {
        touchId: touches?.[0].identifier,
        scale: e.target.getAbsoluteScale(),
        startMouseX: point.clientX,
        startMouseY: point.clientY,
        startZoneX: zone.position.x,
        startZoneY: zone.position.y,
        startWidth: zone.width,
        startHeight: zone.height,
      };

      setActiveHandle(handle);
    },
    [isLocked, zone.position.x, zone.position.y, zone.width, zone.height]
  );

  // ===== Polygon vertex editing =====
  const handleVertexDragStart = useCallback(() => {
    setDraggingVertex(true);
    setPreviewPoints((zone.points ?? []).slice());
  }, [zone.points]);

  const handleVertexDragMove = useCallback(
    (index: number, e: Konva.KonvaEventObject<DragEvent>) => {
      const node = e.target;
      setPreviewPoints((prev) => {
        const base = (prev ?? zone.points ?? []).slice();
        base[index * 2] = node.x();
        base[index * 2 + 1] = node.y();
        return base;
      });
    },
    [zone.points]
  );

  const handleVertexDragEnd = useCallback(() => {
    if (previewPoints && onUpdatePoints) {
      onUpdatePoints(zone.id, previewPoints);
    }
    setDraggingVertex(false);
    setPreviewPoints(null);
  }, [previewPoints, onUpdatePoints, zone.id]);

  // Remove a vertex on right-click (keep at least a triangle)
  const handleVertexContextMenu = useCallback(
    (index: number, e: Konva.KonvaEventObject<PointerEvent>) => {
      e.cancelBubble = true;
      e.evt.preventDefault();
      const current = zone.points ?? [];
      if (current.length / 2 <= 3) return; // need >=3 vertices
      const next = current.slice();
      next.splice(index * 2, 2);
      onUpdatePoints?.(zone.id, next);
    },
    [zone.points, zone.id, onUpdatePoints]
  );

  // Add a vertex on double-click of an edge (insert at nearest segment)
  const handlePolygonDblClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent>) => {
      e.cancelBubble = true;
      const group = groupRef.current;
      if (!group || !onUpdatePoints) return;
      const local = group.getRelativePointerPosition();
      if (!local) return;
      const pts = zone.points ?? [];
      const count = pts.length / 2;
      if (count < 2) return;

      // Find the segment (i -> i+1, wrapping) whose midpoint/projection is
      // closest to the click, then insert the click point after vertex i.
      let bestIndex = 0;
      let bestDist = Infinity;
      for (let i = 0; i < count; i += 1) {
        const ax = pts[i * 2];
        const ay = pts[i * 2 + 1];
        const j = (i + 1) % count;
        const bx = pts[j * 2];
        const by = pts[j * 2 + 1];
        // Distance from local point to segment a-b
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy || 1;
        let t = ((local.x - ax) * dx + (local.y - ay) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const px = ax + t * dx;
        const py = ay + t * dy;
        const dist = Math.hypot(local.x - px, local.y - py);
        if (dist < bestDist) {
          bestDist = dist;
          bestIndex = i;
        }
      }
      const next = pts.slice();
      next.splice((bestIndex + 1) * 2, 0, local.x, local.y);
      onUpdatePoints(zone.id, next);
    },
    [zone.points, zone.id, onUpdatePoints]
  );

  // Fill props — translucent fill only. The border is rendered as a SEPARATE
  // full-opacity overlay shape so the zone's low fill-opacity doesn't dim the
  // border (otherwise the line is barely visible and width changes look like
  // they do nothing).
  const fillProps = {
    fill: zone.fillColor,
    opacity: zone.opacity,
    strokeEnabled: false,
    strokeWidth: 0,
  };
  // Border overlay props — opaque, on top of the fill, non-interactive.
  const hasBorder = !!borderStroke;
  const borderProps = {
    fillEnabled: false,
    stroke: borderStroke,
    strokeWidth: borderWidth,
    dash: borderDash,
    opacity: 1,
    listening: false as const,
    perfectDrawEnabled: false,
  };

  const touchCorners = isSelected && typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  // Stay within each corner's quadrant so the centre remains draggable.
  const handleRadius = touchCorners ? 9 : 6;
  const cornerHit = touchCorners ? (ctx: Konva.Context, shape: Konva.Shape) => {
    const radius = Math.min(26 / shape.getAbsoluteScale().x, displayWidth * 0.48, displayHeight * 0.48);
    ctx.beginPath();
    ctx.arc(handleRadius, handleRadius, Math.max(handleRadius, radius - 1), 0, Math.PI * 2, false);
    ctx.closePath();
    ctx.fillStrokeShape(shape);
  } : undefined;

  // Resize handle positions (rect/ellipse)
  const handles: Array<{ pos: HandlePosition; x: number; y: number; cursor: string }> = [
    { pos: 'nw', x: 0, y: 0, cursor: 'nwse-resize' },
    { pos: 'n', x: displayWidth / 2, y: 0, cursor: 'ns-resize' },
    { pos: 'ne', x: displayWidth, y: 0, cursor: 'nesw-resize' },
    { pos: 'e', x: displayWidth, y: displayHeight / 2, cursor: 'ew-resize' },
    { pos: 'se', x: displayWidth, y: displayHeight, cursor: 'nwse-resize' },
    { pos: 's', x: displayWidth / 2, y: displayHeight, cursor: 'ns-resize' },
    { pos: 'sw', x: 0, y: displayHeight, cursor: 'nesw-resize' },
    { pos: 'w', x: 0, y: displayHeight / 2, cursor: 'ew-resize' },
  ];

  return (
    <Group id={zone.id}
      ref={groupRef}
      x={displayX}
      y={displayY}
      draggable={!multiDragActive && !activeHandle && !draggingVertex && !isLocked}
      onClick={handleClick}
      onTap={handleClick}
      onMouseDown={handleGroupMouseDown}
      onMouseEnter={isLocked ? cursorDefault : cursorGrab}
      onMouseLeave={cursorDefault}
      onDragStart={() => { if (!multiDragActive && !isLocked) applyGrabbing(groupRef); }}
      onDragEnd={handleGroupDragEnd}
    >
      {/* Zone fill (translucent, interactive) */}
      {isPolygon ? (
        <Line
          points={points}
          closed
          {...fillProps}
          onDblClick={isSelected ? handlePolygonDblClick : undefined}
          onDblTap={isSelected ? handlePolygonDblClick : undefined}
        />
      ) : zone.shape === 'rect' ? (
        <Rect
          width={displayWidth}
          height={displayHeight}
          cornerRadius={6}
          {...fillProps}
        />
      ) : (
        <Ellipse
          x={displayWidth / 2}
          y={displayHeight / 2}
          radiusX={displayWidth / 2}
          radiusY={displayHeight / 2}
          {...fillProps}
        />
      )}

      {/* Zone border (opaque overlay — independent of fill opacity) */}
      {hasBorder && (isPolygon ? (
        <Line points={points} closed {...borderProps} />
      ) : zone.shape === 'rect' ? (
        <Rect width={displayWidth} height={displayHeight} cornerRadius={6} {...borderProps} />
      ) : (
        <Ellipse
          x={displayWidth / 2}
          y={displayHeight / 2}
          radiusX={displayWidth / 2}
          radiusY={displayHeight / 2}
          {...borderProps}
        />
      ))}

      {/* Selection border and handles */}
      {isSelected && (
        <>
          {isPolygon ? (
            <>
              {/* Selection outline */}
              <Line
                points={points}
                closed
                stroke="#3b82f6"
                strokeWidth={2}
                dash={[4, 2]}
                listening={false}
              />
              {/* Vertex handles */}
              {!isLocked && Array.from({ length: points.length / 2 }).map((_, i) => (
                <Circle
                  key={i}
                  x={points[i * 2]}
                  y={points[i * 2 + 1]}
                  radius={6}
                  fill="#fff"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  draggable
                  onDragStart={handleVertexDragStart}
                  onDragMove={(e) => handleVertexDragMove(i, e)}
                  onDragEnd={handleVertexDragEnd}
                  onContextMenu={(e) => handleVertexContextMenu(i, e)}
                  onMouseEnter={(e) => {
                    const c = e.target.getStage()?.container();
                    if (c) c.style.cursor = 'grab';
                  }}
                  onMouseLeave={(e) => {
                    const c = e.target.getStage()?.container();
                    if (c) c.style.cursor = 'default';
                  }}
                />
              ))}
            </>
          ) : zone.shape === 'rect' || touchCorners ? (
            <Rect
              width={displayWidth}
              height={displayHeight}
              stroke="#3b82f6"
              strokeWidth={2}
              dash={[4, 2]}
              cornerRadius={6}
              listening={false}
            />
          ) : (
            <Ellipse
              x={displayWidth / 2}
              y={displayHeight / 2}
              radiusX={displayWidth / 2}
              radiusY={displayHeight / 2}
              stroke="#3b82f6"
              strokeWidth={2}
              dash={[4, 2]}
              listening={false}
            />
          )}

          {/* Resize handles - only for rect/ellipse */}
          {!isLocked && !isPolygon && handles.filter(({ pos }) => !touchCorners || pos.length === 2).map(({ pos, x, y, cursor }) => (
            <Rect
              key={pos}
              x={x - handleRadius}
              y={y - handleRadius}
              width={handleRadius * 2}
              height={handleRadius * 2}
              fill="#fff"
              stroke="#3b82f6"
              strokeWidth={2}
              cornerRadius={touchCorners ? handleRadius : 2}
              hitFunc={cornerHit}
              onTouchStart={(e) => handleResizeStart(pos, e)}
              onMouseDown={(e) => handleResizeStart(pos, e)}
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
        </>
      )}

      {/* Corner markers — visible when showCorners === true, independent of selection */}
      {zone.showCorners === true && !isPolygon && (
        <>
          <Rect x={-3} y={-3} width={6} height={6} fill={borderStroke || zone.fillColor} listening={false} perfectDrawEnabled={false} />
          <Rect x={displayWidth - 3} y={-3} width={6} height={6} fill={borderStroke || zone.fillColor} listening={false} perfectDrawEnabled={false} />
          <Rect x={-3} y={displayHeight - 3} width={6} height={6} fill={borderStroke || zone.fillColor} listening={false} perfectDrawEnabled={false} />
          <Rect x={displayWidth - 3} y={displayHeight - 3} width={6} height={6} fill={borderStroke || zone.fillColor} listening={false} perfectDrawEnabled={false} />
        </>
      )}
      {zone.showCorners === true && isPolygon && (
        <>
          {Array.from({ length: points.length / 2 }).map((_, i) => (
            <Circle
              key={`corner-${i}`}
              x={points[i * 2]}
              y={points[i * 2 + 1]}
              radius={4}
              fill={borderStroke || zone.fillColor}
              listening={false}
              perfectDrawEnabled={false}
            />
          ))}
        </>
      )}
    </Group>
  );
};

export default ZoneNode;
