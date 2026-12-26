import { describe, expect, it } from 'vitest';
import { isGhostTap } from './ghostTap';

const first = { time: 1000, x: 100, y: 700, button: 'phone-add' };

describe('isGhostTap', () => {
  it('ignores a quick second tap that lands on a new button', () => {
    expect(isGhostTap(first, { time: 1200, x: 104, y: 702, button: 'phone-add-ball' })).toBe(true);
  });
  it('lets the same button be tapped twice', () => {
    expect(isGhostTap(first, { ...first, time: 1100 })).toBe(false);
  });
  it('lets a later or a distant tap through', () => {
    expect(isGhostTap(first, { time: 1400, x: 100, y: 700, button: 'phone-add-ball' })).toBe(false);
    expect(isGhostTap(first, { time: 1100, x: 160, y: 700, button: 'phone-add-ball' })).toBe(false);
  });
});
