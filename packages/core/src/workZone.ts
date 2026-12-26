/**
 * The working zone: the pitch and a short run off each line, room for a throw-in
 * or the bench. Nothing may be left further out, so files never have to stretch.
 */

import { isArrowElement, isDrawingElement, isTextElement, isZoneElement, type BoardElement, type PitchConfig, type Position } from './types.js';

/** 2.5 m in board units (10 units = 1 m). */
export const WORK_MARGIN = 25;

/** The element brought inside the zone; the same object when it is there already. */
export function keepInWorkZone<T extends BoardElement>(element: T, pitch: PitchConfig): T {
  const min = pitch.padding - WORK_MARGIN;
  const maxX = pitch.padding + pitch.width + WORK_MARGIN;
  const maxY = pitch.padding + pitch.height + WORK_MARGIN;
  const within = (value: number, high: number) => Math.min(Math.max(value, min), Math.max(min, high));
  const point = (p: Position): Position => {
    const x = within(p.x, maxX);
    const y = within(p.y, maxY);
    return x === p.x && y === p.y ? p : { x, y };
  };
  const item = element as BoardElement;

  if (isArrowElement(item)) {
    const startPoint = point(item.startPoint);
    const endPoint = point(item.endPoint);
    const curveControl = item.curveControl && point(item.curveControl);
    if (startPoint === item.startPoint && endPoint === item.endPoint && curveControl === item.curveControl) return element;
    return { ...element, startPoint, endPoint, ...(curveControl ? { curveControl } : {}) };
  }
  if (isDrawingElement(item)) {
    const points = item.points.map((value, i) => within(value, i % 2 ? maxY : maxX));
    return points.every((value, i) => value === item.points[i]) ? element : { ...element, points };
  }
  if (isZoneElement(item)) {
    // A zone keeps its size and slides in; only one bigger than the whole zone stays at its corner.
    const position = { x: within(item.position.x, maxX - item.width), y: within(item.position.y, maxY - item.height) };
    return position.x === item.position.x && position.y === item.position.y ? element : { ...element, position };
  }
  // A bubble hangs on its player; a free text keeps its letters inside, too.
  const free = isTextElement(item) && !item.bubble;
  const wide = free ? item.boxWidth ?? item.content.length * item.fontSize * 0.62 : 0;
  const tall = free ? item.fontSize : 0;
  const x = within(item.position.x, maxX - wide);
  const y = within(item.position.y, maxY - tall);
  const position = x === item.position.x && y === item.position.y ? item.position : { x, y };
  const path = 'motionPath' in item ? item.motionPath : undefined;
  const motionPath = path?.map(point);
  const bent = motionPath?.some((p, i) => p !== path![i]);
  if (position === item.position && !bent) return element;
  return { ...element, position, ...(bent ? { motionPath } : {}) };
}
