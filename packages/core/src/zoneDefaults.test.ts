import { describe, expect, it } from 'vitest';
import { createPolygonZone, createZone } from './board.js';
import { currentZoneDefaults, DEFAULT_ZONE_DEFAULTS, ZONE_COLOR } from './types.js';

describe('zone colour', () => {
  it('new zones are yellow with a line', () => {
    for (const zone of [createZone({ x: 0, y: 0 }, 'rect'), createZone({ x: 0, y: 0 }, 'ellipse'),
      createPolygonZone([0, 0, 50, 0, 0, 50])]) {
      expect(zone).toMatchObject({ fillColor: ZONE_COLOR, borderColor: ZONE_COLOR, borderStyle: 'solid', opacity: 0.35 });
    }
  });

  it('replaces the stored old default, not a choice of the coach', () => {
    const old = { borderStyle: 'none', borderWidth: 3, showCorners: false, fillColor: '#ef4444', opacity: 0.25 } as const;
    expect(currentZoneDefaults(old)).toBe(DEFAULT_ZONE_DEFAULTS);
    const own = { ...old, fillColor: '#3b82f6' };
    expect(currentZoneDefaults(own)).toBe(own);
  });
});
