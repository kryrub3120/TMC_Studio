/**
 * Which way up the pitch is shown on this phone or tablet, in 2D and 2.5D.
 * It follows the screen; the round button turns it by hand and the padlock holds it,
 * like the rotation lock of a phone. Kept on the device only, never in a project.
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Position } from '@tmc/core';
import { toBoard, toScreen, viewTurnFor, type BoardSize, type Turn } from '../utils/boardView';
import { useBoardStore } from './index';

interface ViewTurnState {
  locked: boolean;
  /** Set by hand (or held by the padlock); null follows the screen. */
  manual: boolean | null;
  screenPortrait: boolean;
  /** Only phones and tablets turn the view. */
  touch: boolean;
  /** Size of the board in its own units, for the places that convert screen points. */
  board: BoardSize;
  rotate: () => void;
  toggleLock: () => void;
  screenTurned: (portrait: boolean) => void;
}

const media = (query: string) => typeof window !== 'undefined' && window.matchMedia?.(query).matches === true;

export const useViewTurnStore = create<ViewTurnState>()(persist((set) => ({
  locked: false,
  manual: null,
  screenPortrait: media('(orientation: portrait)'),
  touch: media('(pointer: coarse)'),
  board: { width: 0, height: 0 },
  rotate: () => set((s) => ({ manual: !(s.manual ?? s.screenPortrait) })),
  toggleLock: () => set((s) => (s.locked
    ? { locked: false, manual: null }
    : { locked: true, manual: s.manual ?? s.screenPortrait })),
  screenTurned: (portrait) => set((s) => (s.screenPortrait === portrait
    ? s
    : { screenPortrait: portrait, manual: s.locked ? s.manual : null })),
}), {
  name: 'tmc-view-turn',
  // A turn by hand with the padlock open does not outlive the visit.
  partialize: (s) => ({ locked: s.locked, manual: s.locked ? s.manual : null }),
}));

/** Upright or lying on this device; null on a computer, which shows the project as it is. */
export const usePortraitView = () => useViewTurnStore((s) => (s.touch ? s.manual ?? s.screenPortrait : null));

/** The quarter turn of the board on screen now. */
export function useViewTurn(): Turn {
  const portrait = usePortraitView();
  const orientation = useBoardStore((s) => s.document.pitchSettings?.orientation);
  const view = useBoardStore((s) => s.document.pitchSettings?.view);
  return viewTurnFor({ orientation, view }, portrait);
}

/** Converts between points of the board and points of its place on screen. */
export function useBoardPoints(pan: Position, scale: number) {
  const turn = useViewTurn();
  const board = useViewTurnStore((s) => s.board);
  return {
    screen: (point: Position) => toScreen(point, pan, scale, turn, board),
    board: (at: Position) => toBoard(at, pan, scale, turn, board),
  };
}

/** Watches the screen; an on-screen keyboard shrinking the window is not a turn of the device. */
export function useScreenTurn() {
  useEffect(() => {
    const query = window.matchMedia?.('(orientation: portrait)');
    if (!query) return;
    const changed = () => {
      if (document.activeElement?.matches('input, textarea, [contenteditable="true"]')) return;
      useViewTurnStore.getState().screenTurned(query.matches);
    };
    changed();
    query.addEventListener('change', changed);
    window.addEventListener('focusout', changed);
    return () => {
      query.removeEventListener('change', changed);
      window.removeEventListener('focusout', changed);
    };
  }, []);
}
