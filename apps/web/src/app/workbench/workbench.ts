/** The view for a tablet and a computer: a menu at the side, with panels beside the pitch. */

import { useSyncExternalStore } from 'react';

/** Below this the pitch has no room beside a menu; phones keep their own layout. */
const QUERY = '(min-width: 768px) and (min-height: 500px)';

const media = () => (typeof window !== 'undefined' ? window.matchMedia?.(QUERY) : undefined);

export const isWorkbench = () => !!media()?.matches;

function subscribe(onChange: () => void) {
  const query = media();
  query?.addEventListener?.('change', onChange);
  return () => query?.removeEventListener?.('change', onChange);
}

export const useWorkbench = () => useSyncExternalStore(subscribe, isWorkbench, () => false);

/** What the menu at the side opens. */
export const WORK_PANELS = ['library', 'add', 'squad', 'exercise', 'plan', 'pitch', 'layers'] as const;
export type WorkPanel = (typeof WORK_PANELS)[number];

const FOCUS_KEY = 'tmc-focus-mode';

/** A tablet starts on the pitch, a computer beside the menu; later each device opens as it was left. */
export function initialFocusMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = localStorage.getItem(FOCUS_KEY);
    if (saved) return saved === 'on';
  } catch {
    // Storage can be blocked; the default below is fine.
  }
  return !!window.matchMedia?.('(pointer: coarse) and (min-width: 700px) and (min-height: 550px)').matches;
}

export function rememberFocusMode(on: boolean): void {
  try {
    localStorage.setItem(FOCUS_KEY, on ? 'on' : 'off');
  } catch {
    // Not remembered, and nothing else depends on it.
  }
}

/** On a wide screen the tools are open at once; an upright tablet needs the room for the pitch. */
export const initialWorkPanel = (): WorkPanel | null =>
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'add' : null;

/** Tools that draw on the pitch, for which Focus opens. */
export const isDrawingTool = (tool: string | null) =>
  !!tool && (/^(arrow|zone)/.test(tool) || tool === 'drawing' || tool === 'highlighter');
