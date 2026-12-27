/** What other people do with the open club project. */
import { create } from 'zustand';

interface LiveState {
  /** The project somebody else draws in; I only watch it. */
  watching: { projectId: string; userId: string | null } | null;
  watch: (projectId: string, userId?: string | null) => void;
  draw: () => void;
}

export const useLiveStore = create<LiveState>((set) => ({
  watching: null,
  watch: (projectId, userId = null) => set((state) => ({
    watching: { projectId, userId: userId ?? (state.watching?.projectId === projectId ? state.watching.userId : null) },
  })),
  draw: () => set({ watching: null }),
}));
