import type Konva from 'konva';

/** Whether a point lies inside the polygon given as x, y, x, y, ... */
export function insidePolygon(x: number, y: number, points: readonly number[]): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [points[i], points[i + 1], points[j], points[j + 1]];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/**
 * The shape under a right click: its line, or anywhere inside it. The inside is
 * not a target of its own, so a drag over it still selects players.
 */
export function outlineUnder(target: Konva.Node): number | 'team' | undefined {
  if (target.name() === 'team-outline') return target.getAttr('shapeKey');
  const lines = (target.getStage()?.find('.team-outline') ?? []) as Konva.Line[];
  // The one drawn last lies on top.
  return [...lines].reverse().find((line) => {
    const at = line.getRelativePointerPosition();
    return !!at && insidePolygon(at.x, at.y, line.points());
  })?.getAttr('shapeKey');
}
