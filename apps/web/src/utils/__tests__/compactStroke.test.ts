import { describe, expect, it } from "vitest";
import { compactStroke } from "../../app/board/compactStroke";

const line = (count: number, step = 2) =>
  Array.from({ length: count }, (_, i) => [i * step, 0]).flat();

describe("compactStroke", () => {
  it("leaves short strokes untouched", () => {
    const points = line(64);
    expect(compactStroke(points, 1)).toBe(points);
  });

  it.each([1999, 2000])(
    "keeps both ends and every other point of a dense straight stroke of %i samples",
    (count) => {
      const points = line(count);
      const saved = compactStroke(points, 1);
      expect(saved).toEqual([
        ...line(Math.ceil(count / 2), 4),
        ...(count % 2 ? [] : points.slice(-2)),
      ]);
      expect(points).toEqual(line(count));
    },
  );

  it("preserves a corner, a reversal and a loop back to the same point", () => {
    for (const end of [
      [130, 2],
      [127, 0],
      [128, 0],
    ]) {
      const points = [...line(65), 130, 0, ...end];
      expect(compactStroke(points, 1).slice(-6)).toEqual(points.slice(-6));
    }
  });

  it("keeps sparse samples and respects screen and board tolerance", () => {
    const points = [...line(65), 130, 0.2, 132, 0];
    expect(compactStroke(points, 1).slice(-4)).toEqual([128, 0, 132, 0]);
    expect(compactStroke(points, 2).slice(-6)).toEqual(points.slice(-6));
    points[131] = 0.3;
    expect(compactStroke(points, 0.5).slice(-6)).toEqual(points.slice(-6));
    expect(compactStroke(line(100, 8), 1)).toEqual(line(100, 8));
  });
});
