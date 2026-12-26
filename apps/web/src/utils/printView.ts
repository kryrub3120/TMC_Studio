/** The print view: black on white on the screen and in exports, never in the document. */

import { DEFAULT_PITCH_SETTINGS, PITCH_THEMES, type PitchSettings } from '@tmc/core';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';

export const PRINT_COLORS = {
  theme: 'custom',
  primaryColor: '#ffffff',
  stripeColor: '#f5f5f5',
  lineColor: '#000000',
  showStripes: false,
} as const;

/** A white pitch stored in the document, also by older versions of the print view. */
export const isWhitePitch = (settings?: PitchSettings): boolean =>
  settings?.primaryColor.toLowerCase() === '#ffffff';

/** What the board shows. The document keeps its own colours. */
export function shownPitch(settings: PitchSettings | undefined, isPrintMode: boolean): PitchSettings {
  const own = settings ?? DEFAULT_PITCH_SETTINGS;
  return isPrintMode ? { ...own, ...PRINT_COLORS } : own;
}

/** The W key. A project saved white by an older version goes back to grass. */
export function togglePrintView(): 'on' | 'off' {
  const ui = useUIStore.getState();
  if (ui.isPrintMode) {
    ui.togglePrintMode();
    return 'off';
  }
  const { document, updatePitchSettings } = useBoardStore.getState();
  if (isWhitePitch(document.pitchSettings)) {
    const { primaryColor, stripeColor, lineColor, showStripes } = PITCH_THEMES.grass;
    updatePitchSettings({ theme: 'grass', primaryColor, stripeColor, lineColor, showStripes });
    return 'off';
  }
  ui.togglePrintMode();
  return 'on';
}
