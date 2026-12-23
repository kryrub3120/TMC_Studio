/** Bright areas of a step: what they cover, and how the rest gets darker. Same for the board and the show. */

import { isPlayerElement, isTextElement, isZoneElement, type BoardElement, type Position, type ZoneElement } from '@tmc/core';
import { elementMotion, interpolateLook, interpolateZone } from '../hooks/useAnimationInterpolation';

/** How dark the rest of the picture gets. */
export const DIM = 0.6;
/** Room around a player shown in detail, in player radii. */
const DETAIL_REACH = 2.5;
const PLAYER_RADIUS = 18;

const ellipse = (x: number, y: number, rx: number, ry: number): Position[] =>
  Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return { x: x + rx * Math.cos(a), y: y + ry * Math.sin(a) };
  });

/** The edge of a zone as points on the board. */
export function zonePoints({ position: { x, y }, width, height, shape, points }: ZoneElement): Position[] {
  if (shape === 'polygon' && points?.length) {
    return Array.from({ length: Math.floor(points.length / 2) }, (_, i) => ({ x: x + points[i * 2], y: y + points[i * 2 + 1] }));
  }
  if (shape === 'ellipse') return ellipse(x + width / 2, y + height / 2, width / 2, height / 2);
  return [{ x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height }];
}

const isBright = (element: BoardElement): boolean =>
  (isZoneElement(element) && element.spotlight === true && !element.noDim) || (isTextElement(element) && element.bubble === 'detail');

/** The bright area of one element on the way from `elements` to `next`. */
function areaOf(element: BoardElement, elements: readonly BoardElement[], next: readonly BoardElement[] | null, progress: number): Position[] | undefined {
  if (isZoneElement(element)) {
    if (progress === 0) return zonePoints(element);
    return zonePoints({
      ...interpolateLook(element, next, progress),
      ...interpolateZone(next as BoardElement[] | null, element.id, element.position, element.width, element.height, progress),
    });
  }
  const player = isTextElement(element) ? elements.find((e) => e.id === element.anchorId) : undefined;
  if (!player || !isPlayerElement(player)) return undefined;
  const moved = elementMotion(player, elements, next)(progress);
  const reach = (player.radius ?? PLAYER_RADIUS) * DETAIL_REACH;
  return ellipse(player.position.x + moved.x, player.position.y + moved.y, reach, reach);
}

export interface Dimming {
  areas: Position[][];
  /** 0..1 of the full darkness. */
  strength: number;
}

/**
 * What gets dark at one moment. `leaving` and `arriving` say how visible the
 * highlights of the two steps are; one that is in both steps never blinks.
 */
export function dimmings(
  elements: readonly BoardElement[],
  next: readonly BoardElement[] | null,
  progress: number,
  leaving: number,
  arriving: number,
): Dimming[] {
  const now = elements.filter(isBright);
  const then = (next ?? []).filter(isBright);
  if (now.length + then.length === 0) return [];
  const stays = now.some((e) => then.some((other) => other.id === e.id));
  const areas = (list: readonly (Position[] | undefined)[]) => list.filter((area): area is Position[] => !!area);
  return [
    { areas: areas(now.map((e) => areaOf(e, elements, next, progress))), strength: stays ? 1 - progress : leaving },
    {
      areas: areas(then.map((e) => {
        const before = now.find((other) => other.id === e.id);
        return before ? areaOf(before, elements, next, progress) : areaOf(e, next!, null, 0);
      })),
      strength: stays ? progress : arriving,
    },
  ].filter((d) => d.areas.length > 0 && d.strength > 0.01);
}

type Pen = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'beginPath' | 'moveTo' | 'lineTo' | 'closePath' | 'rect' | 'clip' | 'fillRect'>;

/** Darkens `frame` except for the areas. Overlapping areas stay bright together. */
export function dimAround(
  ctx: Pen & { fillStyle: unknown },
  areas: readonly (readonly Position[])[],
  frame: { x: number; y: number; width: number; height: number },
  strength: number,
): void {
  ctx.save();
  for (const area of areas) {
    ctx.beginPath();
    ctx.rect(frame.x, frame.y, frame.width, frame.height);
    area.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip('evenodd');
  }
  ctx.fillStyle = `rgba(3,8,20,${DIM * Math.min(1, strength)})`;
  ctx.fillRect(frame.x, frame.y, frame.width, frame.height);
  ctx.restore();
}
