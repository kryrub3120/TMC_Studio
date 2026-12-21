import { describe, expect, it } from 'vitest';
import { armShape } from './playerArms';

describe('armShape', () => {
  it('mirrors the arms and reaches in front of the player, outside the body', () => {
    const right = armShape(20, 1);
    const left = armShape(20, -1);
    expect(left.hand).toEqual({ x: right.hand.x, y: -right.hand.y });
    expect(right.hand.x).toBeGreaterThan(0);
    expect(Math.hypot(right.hand.x, right.hand.y)).toBeGreaterThan(20);
    expect(right.outline.length % 2).toBe(0);
    expect(right.outline.every(Number.isFinite)).toBe(true);
  });
});
