import { beforeEach, describe, expect, it } from 'vitest';
import { useViewTurnStore } from './useViewTurnStore';

const view = () => { const s = useViewTurnStore.getState(); return s.manual ?? s.screenPortrait; };
const act = () => useViewTurnStore.getState();

describe('the rotation padlock', () => {
  beforeEach(() => useViewTurnStore.setState({ locked: false, manual: null, screenPortrait: true, touch: true }));

  it('open: a turn by hand lasts until the device is turned', () => {
    act().rotate();
    expect(view()).toBe(false);
    act().screenTurned(false);
    act().screenTurned(true);
    expect(view()).toBe(true);
  });

  it('closed: the device changes nothing, the button still turns, opening fits the screen', () => {
    act().toggleLock();
    act().screenTurned(false);
    expect(view()).toBe(true);
    act().rotate();
    expect(view()).toBe(false);
    act().screenTurned(true);
    expect(view()).toBe(false);
    act().toggleLock();
    expect(view()).toBe(true);
  });

  it('keeps only a closed padlock on the device', () => {
    const saved = () => useViewTurnStore.persist.getOptions().partialize!(act());
    act().rotate();
    expect(saved()).toEqual({ locked: false, manual: null });
    act().toggleLock();
    expect(saved()).toEqual({ locked: true, manual: false });
  });
});
