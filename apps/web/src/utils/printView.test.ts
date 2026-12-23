import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_PITCH_SETTINGS } from '@tmc/core';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';
import { shownPitch, togglePrintView } from './printView';

const blue = { ...DEFAULT_PITCH_SETTINGS, theme: 'custom' as const, primaryColor: '#2563eb' };

describe('print view', () => {
  beforeEach(() => {
    useUIStore.setState({ isPrintMode: false });
    useBoardStore.getState().updatePitchSettings(blue);
  });

  it('turns the screen white and leaves the colours of the project', () => {
    expect(togglePrintView()).toBe('on');
    const { pitchSettings } = useBoardStore.getState().document;
    expect(pitchSettings?.primaryColor).toBe('#2563eb');
    expect(shownPitch(pitchSettings, useUIStore.getState().isPrintMode).primaryColor).toBe('#ffffff');

    expect(togglePrintView()).toBe('off');
    expect(shownPitch(useBoardStore.getState().document.pitchSettings, false).primaryColor).toBe('#2563eb');
  });

  it('brings grass back to a project saved white by an older version', () => {
    useBoardStore.getState().updatePitchSettings({ primaryColor: '#ffffff' });
    expect(togglePrintView()).toBe('off');
    expect(useUIStore.getState().isPrintMode).toBe(false);
    expect(useBoardStore.getState().document.pitchSettings?.theme).toBe('grass');
  });
});
