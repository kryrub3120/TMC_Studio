/**
 * Ball node component for the tactical board
 * Classic football on a real sphere (see core/ballArt), rolling during playback.
 * Supports two variants:
 *  - 'single'  : one ball
 *  - 'cluster' : a pile of balls that moves as one element
 * Performance optimized with React.memo
 */

import React, { useRef, useState, memo } from 'react';
import { Group, Circle, Ellipse, Shape } from 'react-konva';
import type Konva from 'konva';
import { cursorGrab, cursorDefault, applyGrabbing, applyGrab } from './cursorUtils';
import type { BallElement, Position, PitchConfig } from '@tmc/core';
import { snapToGrid, clampToBounds } from '@tmc/core';
import { drawBall } from './drawBall.js';

export interface BallNodeProps {
  ball: BallElement;
  pitchConfig: PitchConfig;
  isSelected: boolean;
  isLocked?: boolean;
  onSelect: (id: string, addToSelection: boolean) => void;
  onDragEnd: (id: string, position: Position) => void;
  /** Called on mousedown - return true to prevent Konva's default drag (for multi-drag) */
  onDragStart?: (id: string, mouseX: number, mouseY: number) => boolean;
  snapEnabled?: boolean;
}

const BALL_RADIUS = 11;

/** The patches already give contrast, so the chosen line makes a rim of half its width. */
export const ballRimWidth = (ball: Pick<BallElement, 'strokeWidth'>): number => (ball.strokeWidth ?? 2) / 2;

/** Name of the node that draws a ball; its `spin` attribute (BallSpin) rolls the ball. */
export const BALL_ART_NODE = 'ball-art';

/** Single ball graphics (centered at 0,0), reused by cluster. */
const BallGraphic: React.FC<{
  fillColor: string;
  strokeColor: string;
  rimColor?: string;
  rimWidth: number;
  withShadow: boolean;
}> = ({ fillColor, strokeColor, rimColor = strokeColor, rimWidth, withShadow }) => (
  <>
    {/* Drop shadow */}
    {withShadow && (
      <Ellipse
        x={1}
        y={2.5}
        radiusX={BALL_RADIUS - 0.5}
        radiusY={BALL_RADIUS - 1.5}
        fill="rgba(0,0,0,0.18)"
        listening={false}
        perfectDrawEnabled={false}
      />
    )}

    {/* Takes the clicks; the drawing covers it */}
    <Circle radius={BALL_RADIUS} fill={fillColor} perfectDrawEnabled={false} />

    <Shape
      name={BALL_ART_NODE}
      listening={false}
      perfectDrawEnabled={false}
      sceneFunc={(context, shape) => {
        drawBall(context._context, 0, 0, BALL_RADIUS, {
          fill: fillColor,
          ink: strokeColor,
          rim: rimColor,
          rimWidth,
          spin: shape.getAttr('spin'),
        });
      }}
    />
  </>
);

/** Professional vector ball component */
const BallNodeComponent: React.FC<BallNodeProps> = ({
  ball,
  pitchConfig,
  isSelected,
  isLocked = false,
  onSelect,
  onDragEnd,
  onDragStart,
  snapEnabled = true,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [multiDragActive, setMultiDragActive] = useState(false);

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    // A right click only opens the wheel; it must not narrow a chosen group to one.
    if (e.evt?.button === 2) return;
    const addToSelection = e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey;
    onSelect(ball.id, addToSelection);
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (isLocked) {
      setMultiDragActive(false);
      return;
    }
    if (onDragStart) {
      const stage = e.target.getStage();
      const rect = stage?.container().getBoundingClientRect();
      if (rect) {
        const shouldMultiDrag = onDragStart(
          ball.id,
          e.evt.clientX - rect.left,
          e.evt.clientY - rect.top
        );
        if (shouldMultiDrag) {
          e.cancelBubble = true;
          setMultiDragActive(true);
          return;
        }
      }
    }
    setMultiDragActive(false);
  };

  const handleDragStartKonva = () => {
    if (multiDragActive) return;
    setIsDragging(true);
    if (groupRef.current) {
      groupRef.current.moveToTop();
    }
    applyGrabbing(groupRef);
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    setIsDragging(false);
    applyGrab(groupRef);
    const node = e.target;
    const rawPosition: Position = { x: node.x(), y: node.y() };

    // Snap to grid and clamp to bounds
    const target = snapEnabled ? snapToGrid(rawPosition, pitchConfig.gridSize) : rawPosition;
    const clamped = clampToBounds(target, pitchConfig);

    node.x(clamped.x);
    node.y(clamped.y);

    onDragEnd(ball.id, clamped);
  };

  // Resolve visual properties from ball element with fallbacks
  const fillColor = ball.color || '#ffffff';
  const strokeColor = ball.strokeColor || '#1a1a1a';
  const rimWidth = ballRimWidth(ball);
  const isCluster = ball.variant === 'cluster';
  const visualScale = Math.max(0.45, Math.min(3, (ball.radius ?? BALL_RADIUS) / BALL_RADIUS));

  // Cluster layout: 5 balls in a tidy pile (offsets in px)
  const clusterOffsets = [
    { x: -10, y: 4, s: 0.92 },
    { x: 10, y: 5, s: 0.92 },
    { x: -4, y: -8, s: 0.96 },
    { x: 7, y: -6, s: 0.96 },
    { x: 0, y: 0, s: 1.04 },
  ];

  const selectionRadius = (isCluster ? BALL_RADIUS + 16 : BALL_RADIUS + 5) * visualScale;

  return (
    <Group
      ref={groupRef}
      id={ball.id}
      x={ball.position.x}
      y={ball.position.y}
      draggable={!multiDragActive && !isLocked}
      onClick={handleClick}
      onMouseEnter={isLocked ? cursorDefault : cursorGrab}
      onMouseLeave={cursorDefault}
      onTap={handleClick}
      onMouseDown={handleMouseDown}
      onDragStart={handleDragStartKonva}
      onDragEnd={handleDragEnd}
    >
      {/* Selection ring */}
      {isSelected && (
        <Circle
          x={0}
          y={0}
          radius={selectionRadius}
          stroke="#ffd60a"
          strokeWidth={2}
          dash={[4, 2]}
          fill="transparent"
          perfectDrawEnabled={false}
        />
      )}

      {/* Invisible hit area so the whole cluster is grabbable */}
      {isCluster && (
        <Circle x={0} y={0} radius={selectionRadius} fill="rgba(0,0,0,0.001)" />
      )}

      <Group scaleX={visualScale} scaleY={visualScale}>
        {isCluster ? (
          clusterOffsets.map((o, i) => (
            <Group key={i} x={o.x} y={o.y} scaleX={o.s} scaleY={o.s}>
              <BallGraphic
                fillColor={fillColor}
                strokeColor={strokeColor}
                rimWidth={rimWidth}
                withShadow={!isDragging}
              />
            </Group>
          ))
        ) : (
          <BallGraphic
            fillColor={fillColor}
            strokeColor={strokeColor}
            rimColor={isSelected ? '#ffd60a' : undefined}
            rimWidth={isSelected ? 2.5 : rimWidth}
            withShadow={!isDragging}
          />
        )}
      </Group>
    </Group>
  );
};

/** Memoized BallNode - only re-renders when props actually change */
export const BallNode = memo(BallNodeComponent, (prevProps, nextProps) => {
  return (
    prevProps.ball.id === nextProps.ball.id &&
    prevProps.ball.position.x === nextProps.ball.position.x &&
    prevProps.ball.position.y === nextProps.ball.position.y &&
    prevProps.ball.color === nextProps.ball.color &&
    prevProps.ball.strokeColor === nextProps.ball.strokeColor &&
    prevProps.ball.strokeWidth === nextProps.ball.strokeWidth &&
    prevProps.ball.radius === nextProps.ball.radius &&
    prevProps.ball.variant === nextProps.ball.variant &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.snapEnabled === nextProps.snapEnabled
  );
});

export default BallNode;
