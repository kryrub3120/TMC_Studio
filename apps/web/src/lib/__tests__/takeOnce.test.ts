import { describe, expect, it } from 'vitest';
import { takeOnce } from '../takeOnce';

describe('takeOnce', () => {
  it('acts on an imported drill once when the effect re-runs with the same seed', () => {
    const seen = { current: null as object | null };
    const seed = { name: 'A-001 G1' };
    expect(takeOnce(seen, seed)).toBe(true);
    // The store update from creating the project re-renders before the seed is cleared.
    expect(takeOnce(seen, seed)).toBe(false);
    expect(takeOnce(seen, null)).toBe(false);
  });

  it('acts on the next import', () => {
    const seen = { current: null as object | null };
    expect(takeOnce(seen, { name: 'R-001' })).toBe(true);
    expect(takeOnce(seen, { name: 'A-001' })).toBe(true);
  });
});
