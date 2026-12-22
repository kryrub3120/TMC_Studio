import { describe, expect, it } from 'vitest';
import { trashPlacement } from './trashPlacement';

const view = { left: 0, top: 48, right: 1024, bottom: 740 };
const ball = { left: 490, top: 300, right: 530, bottom: 340 };

describe('touch trash placement', () => {
  it('sits under the element, outside its handles', () => {
    const p = trashPlacement(view, ball, []);
    expect(p.y - ball.bottom).toBeGreaterThanOrEqual(48);
    expect(p.y - ball.bottom).toBeLessThan(80);
    expect(p.x).toBe(510);
  });

  it('uses the tapped part of a wide selection', () => {
    const wide = { ...ball, left: 40, right: 980 };
    const p = trashPlacement(view, wide, [], { x: 875, y: 318 });
    expect(p.x).toBe(875);
    expect(p.y).toBeGreaterThan(wide.bottom);
  });

  it('switches to a side when a toast covers the space below', () => {
    const toast = { left: 300, right: 720, top: 385, bottom: 448 };
    const p = trashPlacement(view, ball, [toast]);
    expect(p.y).toBeLessThan(toast.top - 32);
    expect(Math.abs(p.x - 510)).toBeGreaterThanOrEqual(68);
  });

  it.each([0, 960])('stays on screen at bottom edge x=%d', (left) => {
    const item = { left, right: left + 64, top: 645, bottom: 722 };
    const p = trashPlacement(view, item, []);
    expect(p.y).toBeLessThanOrEqual(view.bottom - 36);
    expect(p.y).toBeGreaterThanOrEqual(item.top);
    expect(left ? p.x < left - 44 : p.x > item.right + 44).toBe(true);
  });

  it('avoids the Focus controls in a zoomed-in full board selection', () => {
    const zoom = { left: 862, right: 1010, top: 670, bottom: 724 };
    const p = trashPlacement(view, view, [zoom], { x: 980, y: 700 });
    expect(p.x < zoom.left - 34 || p.y < zoom.top - 34).toBe(true);
    expect(p.y).toBeGreaterThan(400);
  });

  it('keeps a wide row of buttons on screen and off the element', () => {
    const p = trashPlacement(view, { left: 960, right: 1000, top: 300, bottom: 340 }, [], undefined, 150);
    expect(p.x + 150).toBeLessThanOrEqual(view.right);
    expect(p.y).toBeGreaterThan(340 + 26);
  });
});
