/**
 * Playback Store - transient animation state, kept out of persisted UI settings.
 * Animation progress updates every frame, so it must not trigger localStorage writes.
 */

import { create } from 'zustand';
import type { ShowResume } from '../stage/showIntent';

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
  /** `save`: with the "what to save" strip already open. */
  setShowOpen: (open: boolean, still?: boolean, save?: boolean) => void;
  isSaving: boolean;
  /** Set when the show is opened again after signing in or paying. */
  resume: ShowResume | null;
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
  isSaving: false,
  setShowOpen: (isShowOpen, isStill = false, isSaving = isStill) => set(isShowOpen ? { isShowOpen, isStill, isSaving } : { isShowOpen, isStill, isSaving, resume: null }),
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
