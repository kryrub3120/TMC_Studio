/**
 * Runs that lead into the step being edited, so the coach sees the movement
 * without playing it. Editing aid only: never part of an exported image.
 */

import { Line, Shape } from 'react-konva';
import { isPlayerElement, type BoardElement } from '@tmc/core';
import { hullOf } from '../../../stage/framing';
import { dimAround, dimmings } from '../../../stage/spotlight';
import { runsInto, shorten } from '../../../utils/runTrails';

/** Room left before the element, so the arrow head stays visible. */
const HEAD_GAP: Record<string, number> = { player: 26, ball: 16 };

const MIN_LINE = 14;

export function RunTrails({ previous, current }: { previous: BoardElement[]; current: BoardElement[] }) {
  const runs = runsInto(previous, current).flatMap(({ type, points }) => {
    const gap = HEAD_GAP[type] ?? 0;
    const line = shorten(points, gap);
    // Too short for an arrow: the next to nothing left would be only its head.
    return line && shorten(points, gap + MIN_LINE) ? [{ type, line }] : [];
  });
  if (runs.length === 0) return null;
  return (
    <Shape
      name="run-trails"
      listening={false}
      sceneFunc={(context, shape) => {
        // Exports draw onto a canvas of their own.
        if (context.canvas !== shape.getLayer()?.getCanvas()) return;
        context.setAttr('lineCap', 'round');
        context.setAttr('lineJoin', 'round');
        for (const { type, line } of runs) {
          const color = type === 'ball' ? 'rgba(255,255,255,0.95)' : 'rgba(255,228,92,0.9)';
          context.setAttr('strokeStyle', color);
          context.setAttr('fillStyle', color);
          context.setAttr('lineWidth', 4);
          context.setLineDash(type === 'ball' ? [2, 9] : []);
          context.beginPath();
          line.forEach((p, i) => (i === 0 ? context.moveTo(p.x, p.y) : context.lineTo(p.x, p.y)));
          context.stroke();
          context.setLineDash([]);
          const tip = line[line.length - 1];
          const back = shorten(line, 10)?.at(-1) ?? line[0];
          const angle = Math.atan2(tip.y - back.y, tip.x - back.x);
          context.beginPath();
          context.moveTo(tip.x + Math.cos(angle) * 7, tip.y + Math.sin(angle) * 7);
          for (const side of [-0.6, 0.6]) {
            context.lineTo(tip.x - Math.cos(angle + side) * 12, tip.y - Math.sin(angle + side) * 12);
          }
          context.closePath();
          context.fill();
        }
      }}
    />
  );
}

/** A shape between players, as in the 2.5D show. */
export function TeamOutline({ ids, elements, color, print, shape, onPick }: {
  ids: readonly string[];
  elements: BoardElement[];
  color?: string;
  /** White on paper does not show. */
  print?: boolean;
  /** Which shape of the step this is, for a right click inside it. */
  shape?: number | 'team';
  /** A click on its line, in the pixels of the window. */
  onPick?: (x: number, y: number) => void;
}) {
  const places = elements.filter(isPlayerElement).filter((p) => ids.includes(p.id)).map((p) => p.position);
  if (places.length < 2) return null;
  const points = (places.length === 2 ? places : hullOf(places)).flatMap((p) => [p.x, p.y]);
  return (
    <>
      <Line points={points} closed fill={color ?? '#75efd0'} opacity={0.2} listening={false} />
      <Line name="team-outline" shapeKey={shape} points={points} closed lineJoin="round" strokeWidth={3}
        stroke={print && (!color || color === '#ffffff') ? '#000000' : color ?? '#ffffff'}
        listening={!!onPick} hitStrokeWidth={18} fillEnabled={false}
        onClick={(e) => { if (onPick) { e.cancelBubble = true; onPick(e.evt.clientX, e.evt.clientY); } }}
        onTap={(e) => {
          const touch = (e.evt as unknown as TouchEvent).changedTouches?.[0];
          if (onPick && touch) { e.cancelBubble = true; onPick(touch.clientX, touch.clientY); }
        }} />
    </>
  );
}

/** The space around the pitch gets dark, too, however far the board is zoomed out. */
const BEYOND = 5000;

/** Darkens the board around the bright areas of this step. */
export function Dimmed({ elements, next, progress, width, height }: {
  elements: BoardElement[];
  next: BoardElement[] | null;
  progress: number;
  width: number;
  height: number;
}) {
  const passes = dimmings(elements, next, progress, 1 - Math.min(1, progress / 0.6), Math.max(0, (progress - 0.7) / 0.3));
  if (passes.length === 0) return null;
  return (
    <Shape name="dimmed" listening={false} sceneFunc={(context) => {
      for (const { areas, strength } of passes) dimAround(context._context, areas, { x: -BEYOND, y: -BEYOND, width: width + 2 * BEYOND, height: height + 2 * BEYOND }, strength);
    }} />
  );
}
