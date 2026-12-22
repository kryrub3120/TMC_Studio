/**
 * Shape of a tactical arrow for the 2.5D show, in board pixels. The arrows are
 * wider than on the flat board, so they stay readable in perspective.
 */

import { isLightPitch, isPlayerElement, type ArrowElement, type ArrowHead, type ArrowType, type BoardElement, type Position } from '@tmc/core';

interface Look {
  /** Colour and line width of an arrow the coach has not changed. */
  color: string;
  stroke: number;
  /** The same arrow in 2.5D: brighter, to stand out from the grass. */
  bright: string;
  width: number;
}

const LOOKS: Record<ArrowType, Look> = {
  pass: { color: '#1a1a1a', stroke: 4, bright: '#ffffff', width: 6.5 },
  run: { color: '#f97316', stroke: 3, bright: '#ffb020', width: 6 },
  shoot: { color: '#ef4444', stroke: 5, bright: '#ff4d4d', width: 9 },
  dribble: { color: '#1d4ed8', stroke: 4, bright: '#5cc8ff', width: 6 },
};
const DASH = 24;
const DASH_GAP = 14;
const STEP = 4;
/** A shorter arrow is not cut at the players, or nothing would be left of it. */
const SHORTEST = 26;

export interface ArrowShape {
  color: string;
  /** Closed shapes, all turning the same way, so together they are one area. */
  parts: Position[][];
  badge?: { at: Position; label: string };
}

/** A colour the coach picked stays; the standard one gets its bright version on a dark pitch. */
export function arrowColor({ arrowType, color }: ArrowElement, pitchColor: string): string {
  const look = LOOKS[arrowType];
  if (color && color.toLowerCase() !== look.color) return color;
  return isLightPitch(pitchColor) ? look.color : look.bright;
}

function arrowWidth({ arrowType, strokeWidth }: ArrowElement): number {
  const look = LOOKS[arrowType];
  return Math.max(3.5, look.width + ((strokeWidth ?? look.stroke) - look.stroke) * 1.5);
}

interface Line {
  length: number;
  at: (distance: number) => Position;
}

function lineThrough(points: readonly Position[]): Line {
  const passed = [0];
  for (let i = 1; i < points.length; i += 1) passed.push(passed[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const length = passed[passed.length - 1];
  return {
    length,
    at: (distance) => {
      let i = 1;
      while (i < points.length - 1 && passed[i] < distance) i += 1;
      const share = Math.max(0, Math.min(1, (distance - passed[i - 1]) / (passed[i] - passed[i - 1] || 1)));
      const [a, b] = [points[i - 1], points[i]];
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
    },
  };
}

function centerline({ startPoint: a, endPoint: b, curveControl: c }: ArrowElement): Line {
  if (!c) return lineThrough([a, b]);
  return lineThrough(Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return { x: p * a.x + q * c.x + r * b.x, y: p * a.y + q * c.y + r * b.y };
  }));
}

/** How far from an end of the arrow the player standing there reaches. */
function covered(line: Line, fromEnd: boolean, elements: readonly BoardElement[], playerSize: number): number {
  const end = line.at(fromEnd ? line.length : 0);
  let cut = 0;
  for (const element of elements) {
    if (!isPlayerElement(element)) continue;
    const reach = (element.radius ?? 18) * playerSize + 7;
    const { x, y } = element.position;
    if (Math.hypot(end.x - x, end.y - y) >= reach) continue;
    for (let d = 0; d <= line.length; d += 2) {
      const p = line.at(fromEnd ? line.length - d : d);
      if (Math.hypot(p.x - x, p.y - y) < reach) continue;
      cut = Math.max(cut, d);
      break;
    }
  }
  return cut;
}

/** The same turning direction for every part: overlapping parts then never cancel out. */
function sameWay(points: Position[]): Position[] {
  const area = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
  return area < 0 ? points.reverse() : points;
}

const disc = ({ x, y }: Position, radius: number): Position[] =>
  Array.from({ length: 20 }, (_, i) => ({ x: x + Math.cos((i / 10) * Math.PI) * radius, y: y + Math.sin((i / 10) * Math.PI) * radius }));

export function arrowShape(arrow: ArrowElement, elements: readonly BoardElement[], pitchColor: string, playerSize = 1): ArrowShape | null {
  const whole = centerline(arrow);
  if (whole.length < 1) return null;
  let from = covered(whole, false, elements, playerSize);
  let to = whole.length - covered(whole, true, elements, playerSize);
  if (to - from < SHORTEST) [from, to] = [0, whole.length];
  const length = to - from;
  const at = (d: number) => whole.at(from + d);
  const direction = (d: number): Position => {
    const a = at(Math.max(0, d - 1));
    const b = at(Math.min(length, d + 1));
    const size = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: (b.x - a.x) / size, y: (b.y - a.y) / size };
  };

  const width = arrowWidth(arrow);
  const headLength = Math.min(12 + width * 2, length * 0.45);
  const headHalf = Math.min(6.5 + width * 1.2, headLength * 0.75);
  const startHead = arrow.startHead ?? 'none';
  const endHead = arrow.endHead ?? 'arrow';
  const first = startHead === 'arrow' ? headLength : 0;
  const last = endHead === 'arrow' ? length - headLength : length;

  const wave = Math.max(8, Math.min(13, length * 0.05));
  const turns = Math.max(1.5, Math.round((last - first) / 28) / 2);
  const middle = (d: number): Position => {
    const p = at(d);
    if (arrow.arrowType !== 'dribble') return p;
    const { x, y } = direction(d);
    const calm = Math.max(0, Math.min(1, (d - first) / 20, (last - d) / 25));
    const aside = Math.sin(((d - first) / (last - first || 1)) * Math.PI * 2 * turns) * wave * calm;
    return { x: p.x - y * aside, y: p.y + x * aside };
  };
  const dashed = arrow.arrowType === 'run';
  // The line widens towards the head; dashes and arrows with two heads are even.
  const half = (d: number) => (width / 2) * (dashed || startHead !== 'none' || endHead === 'none' ? 1 : 0.55 + (0.45 * d) / length);
  const ribbon = (a: number, b: number): Position[] => {
    const count = Math.max(1, Math.ceil((b - a) / STEP));
    const left: Position[] = [];
    const right: Position[] = [];
    for (let i = 0; i <= count; i += 1) {
      const d = a + ((b - a) * i) / count;
      const [p, before, after] = [middle(d), middle(Math.max(first, d - 1)), middle(Math.min(last, d + 1))];
      const size = Math.hypot(after.x - before.x, after.y - before.y) || 1;
      const x = (-(after.y - before.y) / size) * half(d);
      const y = ((after.x - before.x) / size) * half(d);
      left.push({ x: p.x + x, y: p.y + y });
      right.push({ x: p.x - x, y: p.y - y });
    }
    return [...left, ...right.reverse()];
  };
  const head = (kind: ArrowHead, tip: number, inward: 1 | -1): Position[] | null => {
    const p = at(tip);
    const way = direction(tip);
    const put = (back: number, side: number) => ({
      x: p.x + way.x * back * inward - way.y * side,
      y: p.y + way.y * back * inward + way.x * side,
    });
    if (kind === 'arrow') return [put(0, 0), put(headLength + 2, headHalf), put(headLength - 4, 0), put(headLength + 2, -headHalf)];
    if (kind === 'bar') return [put(0, headHalf), put(width * 0.8, headHalf), put(width * 0.8, -headHalf), put(0, -headHalf)];
    return kind === 'dot' ? disc(p, width * 1.1) : null;
  };

  const parts: Position[][] = [];
  if (dashed) for (let d = first; d < last - 2; d += DASH + DASH_GAP) parts.push(ribbon(d, Math.min(last, d + DASH)));
  else parts.push(ribbon(first, last));
  const heads = [head(startHead, 0, 1), head(endHead, length, -1)];
  for (const part of heads) if (part) parts.push(part);

  return {
    color: arrowColor(arrow, pitchColor),
    parts: parts.map(sameWay),
    badge: arrow.showNumber && arrow.number !== undefined ? { at: whole.at(whole.length / 2), label: String(arrow.number) } : undefined,
  };
}
