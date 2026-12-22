/**
 * Playback Store - transient animation state, kept out of persisted UI settings.
 * Animation progress updates every frame, so it must not trigger localStorage writes.
 */

import { create } from 'zustand';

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
  setShowOpen: (open: boolean, still?: boolean) => void;
}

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
  setShowOpen: (isShowOpen, isStill = false) => set({ isShowOpen, isStill }),
}));

/** Calls back with the current progress and then on every change, outside React. */
export function subscribeToProgress(onProgress: (progress: number) => void): () => void {
  onProgress(usePlaybackStore.getState().animationProgress);
  return usePlaybackStore.subscribe((state) => onProgress(state.animationProgress));
}
