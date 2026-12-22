type Box = { left: number; top: number; right: number; bottom: number };
type Point = { x: number; y: number };

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

const BUTTON = 26;

/**
 * Centre of the buttons for a selection plus room for the count badge, in viewport pixels.
 * `half` is half of their width; they are 52px high.
 */
export function trashPlacement(view: Box, selection: Box, obstacles: Box[], touch?: Point, half = BUTTON): Point {
  const wider = Math.max(0, half - BUTTON);
  const x = (n: number) => clamp(n, view.left + 36 + wider, view.right - 44 - wider);
  const y = (n: number) => clamp(n, view.top + 38, view.bottom - 36);
  const { left, right, top, bottom } = selection;
  const cx = x((left + right) / 2);
  const cy = y((top + bottom) / 2);
  const anchor = touch ?? { x: cx, y: cy };
  const ax = x(clamp(anchor.x, left, right));
  const ay = y(clamp(anchor.y, top, bottom));
  const direction = ax < (view.left + view.right) / 2 ? 1 : -1;
  const candidates: Point[] = [];
  // Prefer below, offset toward the open side. Keep the hit areas of handles free.
  for (const px of [ax + direction * 38, ax - direction * 38, ax, cx, right, left]) {
    candidates.push({ x: x(px), y: y(bottom + 56) });
  }
  for (const py of [ay + 32, ay, cy, bottom, top]) {
    for (const px of direction === 1 ? [right + 56 + wider, left - 56 - wider] : [left - 56 - wider, right + 56 + wider]) {
      candidates.push({ x: x(px), y: y(py) });
    }
  }
  for (const px of [ax, cx, left, right]) candidates.push({ x: x(px), y: y(top - 56) });
  // An oversized selection can cover the entire screen.
  for (const px of [view.left + 50, view.right - 50]) {
    for (const py of [ay, view.bottom - 110, view.top + 130]) candidates.push({ x: x(px), y: y(py) });
  }
  for (const box of obstacles) {
    candidates.push({ x: ax, y: y(box.top - 48) }, { x: ax, y: y(box.bottom + 48) });
  }
  const near = (p: Point, b: Box, margin: number) =>
    p.x > b.left - margin - wider && p.x < b.right + margin + wider &&
    p.y > b.top - margin && p.y < b.bottom + margin;
  function score(p: Point) {
    const blocked = obstacles.some((box) => near(p, box, 42));
    const distance = Math.hypot(p.x - ax, p.y - ay);
    return (blocked ? 100000 : 0) + (near(p, selection, 48) ? 10000 : 0) +
      (p.y < top ? 150 : p.y < bottom ? 30 : 0) + distance;
  }
  return candidates.reduce((best, p) => score(p) < score(best) ? p : best);
}
