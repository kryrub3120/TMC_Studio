/**
 * Tests for usePlaybackStore (AN-1): animation progress updates must not write to localStorage.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlaybackStore } from '../usePlaybackStore';

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

describe('usePlaybackStore', () => {
  const originalLocalStorage = globalThis.localStorage;
  let setItemSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Node test env has no Storage; provide one so the prototype spy observes every write.
    vi.stubGlobal('Storage', MemoryStorage);
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      writable: true,
      configurable: true,
    });
    setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    usePlaybackStore.getState().setAnimationProgress(0);
    setItemSpy.mockClear();
  });

  afterEach(() => {
    setItemSpy.mockRestore();
    vi.unstubAllGlobals();
    Object.defineProperty(globalThis, 'localStorage', {
      value: originalLocalStorage,
      writable: true,
      configurable: true,
    });
  });

  it('does not persist animation progress to localStorage', () => {
    for (let i = 1; i <= 50; i++) {
      usePlaybackStore.getState().setAnimationProgress(i / 50);
    }

    expect(usePlaybackStore.getState().animationProgress).toBe(1);
    expect(setItemSpy).toHaveBeenCalledTimes(0);
  });

  it('clamps progress to the 0-1 range', () => {
    usePlaybackStore.getState().setAnimationProgress(-0.5);
    expect(usePlaybackStore.getState().animationProgress).toBe(0);

    usePlaybackStore.getState().setAnimationProgress(1.5);
    expect(usePlaybackStore.getState().animationProgress).toBe(1);

    usePlaybackStore.getState().setAnimationProgress(0.25);
    expect(usePlaybackStore.getState().animationProgress).toBe(0.25);
  });

  it('does not notify subscribers when the clamped value is unchanged', () => {
    usePlaybackStore.getState().setAnimationProgress(0.5);
    const listener = vi.fn();
    const unsubscribe = usePlaybackStore.subscribe(listener);

    usePlaybackStore.getState().setAnimationProgress(0.5);
    usePlaybackStore.getState().setAnimationProgress(2);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(usePlaybackStore.getState().animationProgress).toBe(1);
    unsubscribe();
  });
});
