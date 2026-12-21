import { hasPosition, isBallElement, isPlayerElement, type BoardElement, type Position } from '@tmc/core';

const MIN_RUN = 12;
/** The runs that lead from the previous step into this one. */
export function runsInto(previous: readonly BoardElement[], current: readonly BoardElement[]) {
  return current.flatMap((element) => {
    if (!isPlayerElement(element) && !(isBallElement(element) && element.variant !== 'cluster')) return [];
    const before = previous.find((e) => e.id === element.id);
    if (!before || !hasPosition(before)) return [];
    const points: Position[] = [before.position, ...(element.motionPath ?? []), element.position];
    const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
    return length < MIN_RUN ? [] : [{ id: element.id, type: element.type, points }];
  });
}

/** The line without its last `gap` pixels; null when nothing is left. */
export function shorten(points: readonly Position[], gap: number): Position[] | null {
  const line = [...points];
  let left = gap;
  while (line.length > 1) {
    const end = line[line.length - 1];
    const from = line[line.length - 2];
    const length = Math.hypot(end.x - from.x, end.y - from.y);
    if (length > left) {
      const t = 1 - left / length;
      line[line.length - 1] = { x: from.x + (end.x - from.x) * t, y: from.y + (end.y - from.y) * t };
      return line;
    }
    left -= length;
    line.pop();
  }
  return null;
}
