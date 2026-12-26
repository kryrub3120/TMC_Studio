import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUIStore } from './useUIStore';

const shown = () => useUIStore.getState().activeToast;

describe('small messages', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useUIStore.getState().clearToast();
  });
  afterEach(() => vi.useRealTimers());

  it('keeps a message for four seconds', () => {
    useUIStore.getState().showToast('Saved');
    vi.advanceTimersByTime(3999);
    expect(shown()).toMatchObject({ message: 'Saved', kind: 'done' });
    vi.advanceTimersByTime(1);
    expect(shown()).toBeNull();
  });

  it('keeps an error until it is closed, also past the timer of the message before it', () => {
    useUIStore.getState().showToast('Saving');
    useUIStore.getState().showError('Not saved');
    vi.advanceTimersByTime(60_000);
    expect(shown()).toMatchObject({ message: 'Not saved', kind: 'error' });
    useUIStore.getState().clearToast();
    expect(shown()).toBeNull();
  });

  it('lets a result replace an error, but not a hint about the view', () => {
    useUIStore.getState().showError('Not saved');
    useUIStore.getState().showToast('Zoom 120%', 800, 'info');
    expect(shown()?.message).toBe('Not saved');
    useUIStore.getState().showToast('Saved');
    expect(shown()?.message).toBe('Saved');
  });
});
