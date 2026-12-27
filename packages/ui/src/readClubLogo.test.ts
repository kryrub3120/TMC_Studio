import { describe, expect, it } from 'vitest';
import { logoProblem, logoSize } from './readClubLogo.js';

describe('club badge', () => {
  it('takes PNG, JPG, WebP and SVG up to 5 MB and names what is wrong', () => {
    expect(logoProblem({ type: 'image/svg+xml', size: 4_000_000 })).toBeUndefined();
    expect(logoProblem({ type: 'image/png', size: 6_000_000 })).toBe('size');
    expect(logoProblem({ type: 'application/pdf', size: 100 })).toBe('type');
  });

  it('keeps the proportions and never enlarges a picture', () => {
    expect(logoSize(2000, 500, false)).toEqual([520, 130]);
    expect(logoSize(100, 120, false)).toEqual([100, 120]);
    expect(logoSize(60, 70, true)).toEqual([147, 172]);
  });
});
