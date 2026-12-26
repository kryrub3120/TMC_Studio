import { describe, expect, it } from 'vitest';
import { markSize } from '../stage/drawMark';
import { markStrip } from './exportUtils';

const file = { width: 2300, height: 1560 };

describe('the strip under the pitch of a board file', () => {
  it('uses the space below a lying pitch and adds what the mark still needs', () => {
    const grass = { x: 100, y: 100, width: 2100, height: 1360 };
    const strip = markStrip(grass, file);
    // The figure is 5.2% of the shorter side.
    expect(strip.size * 1.32).toBeCloseTo(file.height * 0.052);
    expect(strip.upright).toBe(false);
    expect(strip.middle - strip.size * 0.66).toBeGreaterThan(grass.y + grass.height);
    expect(strip.height).toBeGreaterThanOrEqual(file.height);
  });

  it('starts under the lower goal of an upright pitch', () => {
    const upright = { width: 1560, height: 2300 };
    const strip = markStrip({ x: 100, y: 100, width: 1360, height: 2100 }, upright);
    expect(strip.upright).toBe(true);
    expect(strip.middle - markSize(1560, 2300)).toBeGreaterThan(upright.height);
  });
});
