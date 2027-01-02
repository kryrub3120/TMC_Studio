/**
 * Text node component for the tactical board
 * Performance optimized with React.memo
 */

import { pressPoint } from './groupPress';
import React, { useRef, useState, useEffect, memo } from 'react';
import { Group, Text, Rect, Shape } from 'react-konva';
import type Konva from 'konva';
import { cursorGrab, cursorDefault, applyGrabbing, applyGrab } from './cursorUtils';
import type { TextElement, Position, PitchConfig, CaptionStyle } from '@tmc/core';
import { bubblePointer, clampToBounds, snapToGrid, textFontStack, textLook } from '@tmc/core';
import { useBoardFont } from './boardFont.js';
import { drawPointer } from './drawPointer.js';

export interface TextNodeProps {
  /** How far the board is turned on screen; the words stay upright. */
  viewTurn?: number;
  text: TextElement;
  pitchConfig: PitchConfig;
  isSelected: boolean;
  isLocked?: boolean;
  onSelect: (id: string, addToSelection: boolean) => void;
  onDragEnd: (id: string, position: Position) => void;
  /** Called on mousedown - return true to prevent Konva's default drag (for multi-drag) */
  onDragStart?: (id: string, mouseX: number, mouseY: number) => boolean;
  onDoubleClick?: (id: string) => void;
  /** Called after a Transformer handle drag — commits a new manual chip width
   *  (word-wrap reflow) instead of a raw visual scale. */
  onResize?: (id: string, boxWidth: number, position?: Position) => void;
  /** Allows parent overlays to get out of the way while width handles are active. */
  onResizeStateChange?: (id: string, isResizing: boolean) => void;
  /** Reports the actual rendered chip box size (including padding) whenever
   *  it changes — lets callers (e.g. a floating toolbar) position themselves
   *  precisely against the real chip instead of guessing/duplicating this
   *  component's width logic. */
  onMeasure?: (id: string, box: { width: number; height: number }) => void;
  /** Print mode flag for render-time color sanitization */
  isPrintMode?: boolean;
  /** What the coach chose for the project's words: colour, plate and size. */
  captionStyle?: CaptionStyle;
  snapEnabled?: boolean;
  /** Centre and radius of the player this bubble belongs to. */
  anchor?: { x: number; y: number; radius: number };
}

const SELECTION_PADDING = 6;
const LINE_HEIGHT = 1.2;
const CHIP_PAD_X = 12;
const CHIP_PAD_Y = 6;
const BAR_WIDTH = 6;
const MIN_BOX_WIDTH = 30;
type TextResizePreview = {
  boxWidth: number;
  position: Position;
};

/** Draggable text element */
const TextNodeComponent: React.FC<TextNodeProps> = ({
  viewTurn = 0,
  text,
  pitchConfig,
  isSelected,
  isLocked = false,
  onSelect,
  onDragEnd,
  onDragStart,
  onDoubleClick,
  onResize,
  onResizeStateChange,
  onMeasure,
  isPrintMode,
  captionStyle,
  snapEnabled = true,
  anchor,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const measureRef = useRef<Konva.Text>(null);
  const resizeStartWidthRef = useRef(MIN_BOX_WIDTH);
  const resizePreviewRef = useRef<TextResizePreview | null>(null);
  const resizeFrameRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  /** Where the finger holds a bubble, so its pointer follows while it is dragged. */
  const [held, setHeld] = useState<Position | null>(null);
  const [multiDragActive, setMultiDragActive] = useState(false);
  const [textSize, setTextSize] = useState({ width: 50, height: 20 });
  const [resizePreview, setResizePreview] = useState<TextResizePreview | null>(null);

  const look = textLook(text, { print: isPrintMode, style: captionStyle });
  const hasChip = !!look.fill;
  const boardFont = useBoardFont();
  const family = text.fontFamily && text.fontFamily !== 'Inter' ? textFontStack(text.fontFamily) : boardFont;
  const { fontSize } = look;
  const barWidth = look.bar ? BAR_WIDTH : 0;

  // Build font style string
  const fontStyle = `${text.italic ? 'italic ' : ''}${text.bold && !text.bubble ? '700' : '600'}`;

  // Manual width override (drag-to-stretch via the Transformer). A local
  // resize preview takes precedence during handle drags so the text reflows
  // live without committing every pointer move to the app store/history.
  const manualBoxWidth = typeof text.boxWidth === 'number' ? text.boxWidth : null;
  const constrainedBoxWidth = resizePreview?.boxWidth ?? manualBoxWidth;
  const hasConstrainedWidth = typeof constrainedBoxWidth === 'number';
  const boxWidthProps = hasConstrainedWidth
    ? { width: constrainedBoxWidth, wrap: 'word' as const }
    : {};

  // Measure text dimensions via a hidden, non-listening Text node. Decoupled
  // from the visible <Text> below on purpose — the visible node needs an
  // explicit `width` for `align` (and now for manual-width word-wrap) to take
  // effect, and reading .width() off a width-constrained node would just echo
  // that fixed width back. Mirroring the same width/wrap props here means:
  // - auto mode: natural (unconstrained) size, exactly like before.
  // - manual width mode: width stays pinned to the manual value (expected —
  //   that IS the box width now), while height correctly reflects the
  //   word-wrapped line count at that width.
  useEffect(() => {
    if (measureRef.current) {
      setTextSize({
        width: measureRef.current.width(),
        height: measureRef.current.height(),
      });
    }
  }, [text.content, fontSize, family, fontStyle, constrainedBoxWidth]);

  useEffect(() => {
    return () => {
      if (resizeFrameRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(resizeFrameRef.current);
      }
    };
  }, []);

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    // A right click only opens the wheel; it must not narrow a chosen group to one.
    if ((e.evt as MouseEvent | undefined)?.button === 2) return;
    const addToSelection = e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey;
    onSelect(text.id, addToSelection);
  };

  const handleDblClick = () => {
    if (isLocked) return;
    onDoubleClick?.(text.id);
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<any>) => {
    if (isLocked) {
      setMultiDragActive(false);
      return;
    }
    // Check if multi-drag should handle this
    const at = onDragStart && pressPoint(e);
    if (at && onDragStart(text.id, at.x, at.y)) {
      e.cancelBubble = true;
      setMultiDragActive(true);
      return;
    }
    setMultiDragActive(false);
  };

  const handleDragStart = () => {
    if (multiDragActive) return;
    setIsDragging(true);
    if (groupRef.current) {
      groupRef.current.moveToTop();
    }
    applyGrabbing(groupRef);
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    setIsDragging(false);
    setHeld(null);
    applyGrab(groupRef);
    const node = e.target;
    const rawPosition: Position = { x: node.x(), y: node.y() };

    // Snap to grid and clamp to bounds
    const target = snapEnabled ? snapToGrid(rawPosition, pitchConfig.gridSize) : rawPosition;
    const clamped = clampToBounds(target, pitchConfig);

    // Update node position to snapped location
    node.x(clamped.x);
    node.y(clamped.y);

    onDragEnd(text.id, clamped);
  };

  const queueResizePreview = (preview: TextResizePreview) => {
    resizePreviewRef.current = preview;
    if (typeof window === 'undefined') {
      setResizePreview(preview);
      return;
    }
    if (resizeFrameRef.current !== null) return;
    resizeFrameRef.current = window.requestAnimationFrame(() => {
      resizeFrameRef.current = null;
      if (resizePreviewRef.current) {
        setResizePreview(resizePreviewRef.current);
      }
    });
  };

  // Konva's Transformer tries to scale the whole Group. Instead, convert every
  // scale tick into a real text-box width, reset scale back to 1, and reflow
  // the Text node live. This keeps glyphs readable throughout the drag.
  const handleTransformStart = () => {
    const node = groupRef.current;
    const startPosition = node ? { x: node.x(), y: node.y() } : text.position;
    resizeStartWidthRef.current = boxWidth;
    queueResizePreview({ boxWidth, position: startPosition });
    onResizeStateChange?.(text.id, true);
  };

  const handleTransform = (e: Konva.KonvaEventObject<Event>) => {
    const node = e.target;
    const scaleX = node.scaleX();
    const nextWidth = Math.max(MIN_BOX_WIDTH, Math.round(resizeStartWidthRef.current * Math.abs(scaleX)));
    const nextPreview = {
      boxWidth: nextWidth,
      position: { x: node.x(), y: node.y() },
    };

    node.scaleX(1);
    node.scaleY(1);
    resizeStartWidthRef.current = nextWidth;
    queueResizePreview(nextPreview);
  };

  const handleTransformEnd = (e: Konva.KonvaEventObject<Event>) => {
    const node = e.target;
    const scaleX = node.scaleX();
    if (scaleX !== 1) {
      const nextWidth = Math.max(MIN_BOX_WIDTH, Math.round(resizeStartWidthRef.current * Math.abs(scaleX)));
      resizeStartWidthRef.current = nextWidth;
      resizePreviewRef.current = {
        boxWidth: nextWidth,
        position: { x: node.x(), y: node.y() },
      };
    }
    node.scaleX(1);
    node.scaleY(1);
    if (resizeFrameRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(resizeFrameRef.current);
      resizeFrameRef.current = null;
    }

    const finalPreview = resizePreviewRef.current;
    if (onResize && finalPreview) {
      onResize(text.id, finalPreview.boxWidth, finalPreview.position);
    }
    setResizePreview(null);
    resizePreviewRef.current = null;
    onResizeStateChange?.(text.id, false);
  };

  const showShadow = !isDragging && !isPrintMode && !text.bubble && !hasChip;
  const textAlign = text.textAlign ?? 'left';
  // Auto-fit width normally hugs the content exactly, which makes center/
  // right/justify invisible on single-line text (there's no slack to align
  // within). Give it a little breathing room in that specific case so
  // choosing an alignment is visibly true even before manually stretching
  // the chip. Multiline content already has real width variance across
  // lines and doesn't need this — alignment is naturally visible there.
  const isSingleLine = !text.content.includes('\n');
  const autoAlignPadding = !text.bubble && !hasConstrainedWidth && textAlign !== 'left' && isSingleLine ? 32 : 0;
  const boxWidth = hasConstrainedWidth ? constrainedBoxWidth : textSize.width + autoAlignPadding;
  const chipWidth = boxWidth + CHIP_PAD_X * 2 + barWidth;
  const chipHeight = textSize.height + CHIP_PAD_Y * 2;

  // Report the real, final chip box (after auto-fit/manual-width/alignment
  // padding are all applied) so callers can position floating UI (e.g. the
  // format toolbar) against the actual chip instead of duplicating/guessing
  // this sizing logic elsewhere — that guesswork is what made the toolbar
  // drift off/overlap for longer or differently-aligned text before.
  useEffect(() => {
    onMeasure?.(text.id, { width: chipWidth, height: chipHeight });
  }, [text.id, chipWidth, chipHeight, onMeasure]);

  const place = held ?? resizePreview?.position ?? text.position;
  const box = { x: -CHIP_PAD_X - barWidth, y: -CHIP_PAD_Y, width: chipWidth, height: chipHeight };
  // Turned back about its own middle; the player a bubble points at is found from there.
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const fromMiddle = anchor ? { x: anchor.x - place.x - middle.x, y: anchor.y - place.y - middle.y } : middle;
  const turned = viewTurn === 90 ? { x: -fromMiddle.y, y: fromMiddle.x }
    : viewTurn === -90 ? { x: fromMiddle.y, y: -fromMiddle.x } : fromMiddle;
  const pointer = text.bubble && anchor && hasChip
    ? bubblePointer(text.bubble, box, { x: middle.x + turned.x, y: middle.y + turned.y },
      anchor.radius * (text.bubble === 'detail' ? 1.55 : 1.2))
    : null;

  return (
    <Group id={text.id}
      ref={groupRef}
      x={resizePreview?.position.x ?? text.position.x}
      y={resizePreview?.position.y ?? text.position.y}
      draggable={!multiDragActive && !isLocked}
      onClick={handleClick}
      onTap={handleClick}
      onDblClick={handleDblClick}
      onDblTap={handleDblClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleMouseDown}
      onMouseEnter={isLocked ? cursorDefault : cursorGrab}
      onMouseLeave={cursorDefault}
      onDragStart={handleDragStart}
      onDragMove={anchor ? (e) => setHeld({ x: e.target.x(), y: e.target.y() }) : undefined}
      onDragEnd={handleDragEnd}
      onTransformStart={handleTransformStart}
      onTransform={handleTransform}
      onTransformEnd={handleTransformEnd}
    >
      <Group name="upright" x={middle.x} y={middle.y} offsetX={middle.x} offsetY={middle.y} rotation={-viewTurn}>
      {pointer && (
        <Shape
          listening={false}
          // Its own place on the board must not widen the selection of the text.
          getSelfRect={() => ({ x: 0, y: 0, width: 0, height: 0 })}
          sceneFunc={(context) => drawPointer(context._context, pointer, look)}
        />
      )}

      {/* Background, and the marker of the coach on its left. */}
      {hasChip && (
        <Rect
          x={box.x}
          y={box.y}
          width={chipWidth}
          height={chipHeight}
          fill={look.fill}
          stroke={look.borderWidth ? look.border : undefined}
          strokeWidth={look.borderWidth}
          cornerRadius={Math.min(look.radius, chipHeight / 2)}
          perfectDrawEnabled={false}
        />
      )}
      {look.bar && (
        <Rect x={box.x} y={box.y} width={barWidth} height={chipHeight} fill={look.bar}
          cornerRadius={[look.radius, 0, 0, look.radius]} perfectDrawEnabled={false} />
      )}
      {look.barLine && (
        <Rect x={box.x + barWidth - 1.5} y={box.y} width={1.5} height={chipHeight} fill={look.barLine} perfectDrawEnabled={false} />
      )}

      {/* Selection indicator */}
      {isSelected && (
        <Rect
          x={box.x - SELECTION_PADDING / 2}
          y={box.y - SELECTION_PADDING / 2}
          width={chipWidth + SELECTION_PADDING}
          height={chipHeight + SELECTION_PADDING}
          stroke="#3b82f6"
          strokeWidth={2}
          dash={[4, 4]}
          cornerRadius={4}
          fill="transparent"
          perfectDrawEnabled={false}
        />
      )}

      {/* Hidden measurement node — mirrors the visible node's width/wrap so
          height always reflects the real (possibly word-wrapped) layout. */}
      <Text
        ref={measureRef}
        x={0}
        y={0}
        text={text.content}
        fontSize={fontSize}
        fontFamily={family}
        fontStyle={fontStyle}
        lineHeight={LINE_HEIGHT}
        {...boxWidthProps}
        visible={false}
        listening={false}
        perfectDrawEnabled={false}
      />

      {/* Visible text content. `width` is required for `align` and reflow. */}
      <Text
        x={0}
        y={0}
        width={boxWidth}
        wrap={hasConstrainedWidth ? 'word' : 'none'}
        align={textAlign}
        text={text.content}
        fontSize={fontSize}
        fontFamily={family}
        fontStyle={fontStyle}
        lineHeight={LINE_HEIGHT}
        fill={look.ink}
        shadowColor={showShadow ? 'rgba(0,0,0,0.5)' : undefined}
        shadowBlur={showShadow ? 2 : 0}
        shadowOffset={showShadow ? { x: 1, y: 1 } : undefined}
        shadowEnabled={showShadow}
        perfectDrawEnabled={false}
      />
      </Group>
    </Group>
  );
};

/** Memoized TextNode - only re-renders when props actually change */
export const TextNode = memo(TextNodeComponent, (prevProps, nextProps) => {
  return (
    prevProps.viewTurn === nextProps.viewTurn &&
    prevProps.text.id === nextProps.text.id &&
    prevProps.text.position.x === nextProps.text.position.x &&
    prevProps.text.position.y === nextProps.text.position.y &&
    prevProps.text.content === nextProps.text.content &&
    prevProps.captionStyle === nextProps.captionStyle &&
    prevProps.text.look === nextProps.text.look &&
    prevProps.text.fontSize === nextProps.text.fontSize &&
    prevProps.text.fontFamily === nextProps.text.fontFamily &&
    prevProps.text.color === nextProps.text.color &&
    prevProps.text.bold === nextProps.text.bold &&
    prevProps.text.italic === nextProps.text.italic &&
    prevProps.text.backgroundColor === nextProps.text.backgroundColor &&
    prevProps.text.borderColor === nextProps.text.borderColor &&
    prevProps.text.borderWidth === nextProps.text.borderWidth &&
    prevProps.text.textAlign === nextProps.text.textAlign &&
    prevProps.text.boxWidth === nextProps.text.boxWidth &&
    prevProps.isPrintMode === nextProps.isPrintMode && // Print mode affects rendering
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isLocked === nextProps.isLocked &&
    prevProps.snapEnabled === nextProps.snapEnabled &&
    prevProps.text.bubble === nextProps.text.bubble &&
    prevProps.anchor?.x === nextProps.anchor?.x &&
    prevProps.anchor?.y === nextProps.anchor?.y &&
    prevProps.anchor?.radius === nextProps.anchor?.radius
  );
});

export default TextNode;
