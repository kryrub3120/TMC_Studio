import { describe, expect, it } from 'vitest';
import { insidePolygon } from './outlineHit';

describe('insidePolygon', () => {
  const square = [0, 0, 10, 0, 10, 10, 0, 10];

  it('finds a point inside and not one outside', () => {
    expect(insidePolygon(5, 5, square)).toBe(true);
    expect(insidePolygon(15, 5, square)).toBe(false);
    expect(insidePolygon(5, -1, square)).toBe(false);
  });
});
