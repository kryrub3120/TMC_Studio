/**
 * Playback Store - transient animation state, kept out of persisted UI settings.
 * Animation progress updates every frame, so it must not trigger localStorage writes.
 */

import { create } from 'zustand';
import type { SaveFormat, ShowResume } from '../stage/showIntent';

export type ShowStrip = 'save' | 'share';

interface PlaybackState {
  /** Animation progress (0 = at currentStep, 1 = at nextStep) */
  animationProgress: number;
  setAnimationProgress: (progress: number) => void;
  /** An export is showing the frames one by one, so the playback loop must stay off. */
  isExporting: boolean;
  setIsExporting: (exporting: boolean) => void;
  /** The full-screen 2.5D show is open. */
  isShowOpen: boolean;
  /** The show was opened to save a picture of the current step. */
  isStill: boolean;
  /** `strip`: with "what to save" or "share" already open. */
  setShowOpen: (open: boolean, still?: boolean, strip?: ShowStrip | null) => void;
  strip: ShowStrip | null;
  /** On a phone the show keeps the bars of the board; its controls go into this place of the bottom bar. */
  dock: HTMLElement | null;
  setDock: (dock: HTMLElement | null) => void;
  /** Set when the show is opened again after signing in or paying. */
  resume: ShowResume | null;
  /** The file asked for before the editor opened (home page). */
  wanted: SaveFormat | null;
  openSave: (format: SaveFormat) => void;
  setResume: (resume: ShowResume | null) => void;
  /** How many times faster the animation plays, on the board and in the show. */
  speed: number;
  /** The next speed, and after the fastest one the first. */
  nextSpeed: () => void;
}

/** Playing faster is for looking through a long animation; it changes neither the steps nor the files. */
export const SPEEDS = [1, 1.5, 2, 3] as const;

export const usePlaybackStore = create<PlaybackState>()((set, get) => ({
  animationProgress: 0,

  setAnimationProgress: (progress) => {
    const clamped = Math.max(0, Math.min(1, progress));
    if (get().animationProgress === clamped) return;
    set({ animationProgress: clamped });
  },

  isExporting: false,
  setIsExporting: (isExporting) => set({ isExporting }),

  isShowOpen: false,
  isStill: false,
  strip: null,
  setShowOpen: (isShowOpen, isStill = false, strip = isStill ? 'save' : null) => set(isShowOpen ? { isShowOpen, isStill, strip } : { isShowOpen, isStill, strip, resume: null, wanted: null }),
  wanted: null,
  openSave: (wanted) => set({ isShowOpen: true, isStill: false, strip: 'save', resume: null, wanted }),
  dock: null,
  setDock: (dock) => set({ dock }),
  resume: null,
  setResume: (resume) => set({ resume }),

  speed: 1,
  nextSpeed: () => set(({ speed }) => ({ speed: SPEEDS.find((s) => s > speed) ?? SPEEDS[0] })),
}));

/** Calls back with the current progress and then on every change, outside React. */
export function subscribeToProgress(onProgress: (progress: number) => void): () => void {
  onProgress(usePlaybackStore.getState().animationProgress);
  return usePlaybackStore.subscribe((state) => onProgress(state.animationProgress));
}
