/**
 * Points on the selected player's run that the coach drags to give it another
 * shape: full ones sit on a bend, hollow ones make a new bend.
 */

import { Circle } from 'react-konva';
import type Konva from 'konva';
import { bendRun, runHandles, type Position } from '@tmc/core';

const RADIUS = 9;
const TOUCH_RADIUS = 22;
/** Nearer than this to the element, a handle would be in the way of dragging it. */
const CLEAR = 34;

type Props = {
  points: Position[];
  /** Screen pixels per board pixel, so handles stay the same size when zoomed. */
  scale: number;
  onPreview: (path: Position[] | undefined) => void;
  onCommit: (path: Position[] | undefined) => void;
};

export function RunHandles({ points, scale, onPreview, onCommit }: Props) {
  const end = points[points.length - 1];
  const release = (e: Konva.KonvaEventObject<Event>) => { e.cancelBubble = true; };
  return (
    <>
      {runHandles(points).map(({ position, between }, index) => {
        if (Math.hypot(position.x - end.x, position.y - end.y) < CLEAR) return null;
        return (
          <Circle
            // Dragging does not change the points, so the handle under the finger stays mounted.
            key={index}
            name="run-handle"
            {...position}
            radius={RADIUS / scale}
            fill={between ? 'rgba(11,20,37,0.75)' : '#ffe45c'}
            stroke={between ? '#ffe45c' : '#0b1425'}
            strokeWidth={2.5 / scale}
            hitFunc={(context, shape) => {
              context.beginPath();
              context.arc(0, 0, TOUCH_RADIUS / scale, 0, Math.PI * 2);
              context.closePath();
              context.fillStrokeShape(shape);
            }}
            draggable
            // The board must not select, pan or drag the player at the same time.
            onMouseDown={release}
            onTouchStart={release}
            onClick={release}
            onTap={release}
            onDragStart={release}
            onDragMove={(e) => {
              e.cancelBubble = true;
              onPreview(bendRun(points, index, e.target.position()));
            }}
            onDragEnd={(e) => {
              e.cancelBubble = true;
              const path = bendRun(points, index, e.target.position());
              onCommit(path);
            }}
          />
        );
      })}
    </>
  );
}
