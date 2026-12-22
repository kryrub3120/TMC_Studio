import { describe, expect, it } from 'vitest';
import { leftByKeyboard } from './useScreenLock';

describe('what the on-screen keyboard leaves behind', () => {
  const clean = { scrollY: 0, offsetTop: 0, height: 834, fullHeight: 834 };

  it('sees nothing to repair on a clean screen', () => {
    expect(leftByKeyboard(clean)).toEqual({ moved: false, short: false });
  });

  it('sees a page that iPadOS keeps moved although it says it is at the top', () => {
    expect(leftByKeyboard({ ...clean, offsetTop: 24 })).toEqual({ moved: true, short: false });
  });

  it('sees a screen that did not grow back', () => {
    expect(leftByKeyboard({ ...clean, height: 780 })).toEqual({ moved: false, short: true });
  });

  it('measures again after a rotation with the keyboard open', () => {
    expect(leftByKeyboard({ ...clean, height: 1194, fullHeight: undefined }).short).toBe(true);
  });
});
