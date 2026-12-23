import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initialFocusMode, isDrawingTool, rememberFocusMode } from './workbench';

function device({ tablet }: { tablet: boolean }) {
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: tablet }) });
}

describe('mode at the start', () => {
  beforeEach(() => vi.unstubAllGlobals());

  it('is Focus on a tablet and the menus on a computer', () => {
    device({ tablet: true });
    expect(initialFocusMode()).toBe(true);
    device({ tablet: false });
    expect(initialFocusMode()).toBe(false);
  });

  it('is the mode the device was left in', () => {
    device({ tablet: true });
    rememberFocusMode(false);
    expect(initialFocusMode()).toBe(false);
    device({ tablet: false });
    rememberFocusMode(true);
    expect(initialFocusMode()).toBe(true);
  });
});

describe('tools that open Focus', () => {
  it('are the ones that draw, not the ones that place', () => {
    for (const tool of ['arrow-pass', 'arrow-dribble', 'zone', 'zone-polygon', 'drawing', 'highlighter']) {
      expect(isDrawingTool(tool), tool).toBe(true);
    }
    for (const tool of [null, 'select', 'text']) expect(isDrawingTool(tool)).toBe(false);
  });
});
