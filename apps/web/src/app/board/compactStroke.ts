/**
 * Reduce dense samples before storing a finished stroke in history.
 * Skip only non-adjacent samples so every removed point stays between two
 * retained neighbours. Never simplify an already simplified segment.
 */
export function compactStroke(points: number[], scale: number): number[] {
  if (points.length <= 64 * 2 || !Number.isFinite(scale) || scale <= 0)
    return points;

  const result = [points[0], points[1]];
  // Bound the deviation in both board units and screen pixels.
  const tolerance = 0.25 / Math.max(1, scale);
  for (let i = 2; i < points.length; i += 2) {
    if (i + 2 < points.length) {
      const dx = points[i + 2] - points[i - 2];
      const dy = points[i + 3] - points[i - 1];
      const length2 = dx * dx + dy * dy;
      const x = points[i] - points[i - 2];
      const y = points[i + 1] - points[i - 1];
      const projection = x * dx + y * dy;
      const cross = x * dy - y * dx;
      // Preserve turnarounds and sparse samples so Konva's spline still
      // has control points beside corners.
      if (
        projection > 0 &&
        projection < length2 &&
        length2 * scale * scale <= 10 * 10 &&
        cross * cross <= tolerance * tolerance * length2
      ) {
        i += 2;
      }
    }
    result.push(points[i], points[i + 1]);
  }
  return result;
}
