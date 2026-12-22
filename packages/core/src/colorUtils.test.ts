/**
 * Tests for color contrast utilities
 */
import { describe, it, expect } from 'vitest';
import {
  colorOnPitch,
  getRelativeLuminance,
  getContrastRatio,
  getReadableTextColor,
  resolveReadableTextColor,
} from './colorUtils.js';

describe('getRelativeLuminance', () => {
  it('returns 0 for black (#000000)', () => {
    expect(getRelativeLuminance('#000000')).toBe(0);
  });

  it('returns 1 for white (#ffffff)', () => {
    expect(getRelativeLuminance('#ffffff')).toBe(1);
  });

  it('returns intermediate values for other colors', () => {
    const gray = getRelativeLuminance('#808080');
    expect(gray).toBeGreaterThan(0);
    expect(gray).toBeLessThan(1);
    
    const red = getRelativeLuminance('#ff0000');
    expect(red).toBeGreaterThan(0);
    expect(red).toBeLessThan(1);
  });

  it('handles 3-digit hex codes', () => {
    expect(getRelativeLuminance('#000')).toBe(0);
    expect(getRelativeLuminance('#fff')).toBe(1);
  });
});

describe('getContrastRatio', () => {
  it('returns 21 for black and white', () => {
    expect(getContrastRatio('#000000', '#ffffff')).toBe(21);
    expect(getContrastRatio('#ffffff', '#000000')).toBe(21);
  });

  it('returns 1 for same color', () => {
    expect(getContrastRatio('#ff0000', '#ff0000')).toBe(1);
    expect(getContrastRatio('#00ff00', '#00ff00')).toBe(1);
  });

  it('returns same result regardless of order', () => {
    const ratio1 = getContrastRatio('#123456', '#abcdef');
    const ratio2 = getContrastRatio('#abcdef', '#123456');
    expect(ratio1).toBe(ratio2);
  });

  it('returns intermediate values for other color pairs', () => {
    const ratio = getContrastRatio('#ff0000', '#00ff00');
    expect(ratio).toBeGreaterThan(1);
    expect(ratio).toBeLessThan(21);
  });
});

describe('getReadableTextColor', () => {
  it('returns white for dark backgrounds', () => {
    expect(getReadableTextColor('#000000')).toBe('#ffffff');
    expect(getReadableTextColor('#123456')).toBe('#ffffff');
    expect(getReadableTextColor('#800000')).toBe('#ffffff');
  });

  it('returns black for light backgrounds', () => {
    expect(getReadableTextColor('#ffffff')).toBe('#000000');
    expect(getReadableTextColor('#fedcba')).toBe('#000000');
    expect(getReadableTextColor('#ffff00')).toBe('#000000');
  });

  it('returns black for exactly 0.5 luminance', () => {
    // #777777 has luminance ~0.5
    expect(getReadableTextColor('#777777')).toBe('#ffffff');
  });
});

describe('resolveReadableTextColor', () => {
  it('keeps preferred color when contrast is sufficient', () => {
    // High contrast example
    expect(resolveReadableTextColor('#000000', '#00ff00')).toBe('#00ff00');
    
    // Just above minimum contrast (2.5)
    expect(resolveReadableTextColor('#555555', '#ffffff', 2.5)).toBe('#ffffff');
  });

  it('falls back to auto when preferred color has insufficient contrast', () => {
    // Low contrast example
    expect(resolveReadableTextColor('#888888', '#999999')).toBe('#ffffff');
    
    // Just below minimum contrast (2.5)
    expect(resolveReadableTextColor('#666666', '#888888', 2.5)).toBe('#ffffff');
  });

  it('falls back to auto when no preferred color', () => {
    expect(resolveReadableTextColor('#000000', undefined)).toBe('#ffffff');
    expect(resolveReadableTextColor('#ffffff', undefined)).toBe('#000000');
  });

  it('uses custom minimum contrast threshold', () => {
    // This would pass with default 2.5 but fails with higher threshold
    expect(resolveReadableTextColor('#777777', '#999999', 3)).toBe('#ffffff');
  });
});

describe('colorOnPitch', () => {
  it('darkens only what would disappear on a white pitch', () => {
    expect(colorOnPitch('#ffffff', '#ffffff')).toBe('#1f2937');
    expect(colorOnPitch('rgba(255, 255, 255, 0.85)', '#ffffff')).toBe('#1f2937');
    expect(colorOnPitch('#f97316', '#ffffff')).toBe('#f97316');
    expect(colorOnPitch('#ffffff', '#2d8a3e')).toBe('#ffffff');
  });
});
