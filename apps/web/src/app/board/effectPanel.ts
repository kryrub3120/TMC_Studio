/** Which effect the coach is setting up in Focus: shapes between players, or a text. */

import { create } from 'zustand';
import type { BubbleKind } from '@tmc/core';

export type EffectPanel =
  | { kind: 'outline'; /** Shape whose players are being tapped. */ active: number | null }
  | {
    kind: 'text';
    /** Bubble that waits for its player. */
    bubble: Exclude<BubbleKind, 'note'> | null;
    /** Start typing a note right away: there is no player to speak. */
    write?: boolean;
    /** Words typed before the kind of text was chosen. */
    typed?: string;
  }
  | { kind: 'area'; /** Its corners are being tapped on the pitch. */ drawing?: boolean };

/** A shape between players that was clicked on the pitch, and where on the screen. */
export interface PickedOutline {
  shape: number | 'team' | 'caption';
  x: number;
  y: number;
}

interface EffectPanelState {
  panel: EffectPanel | null;
  open: (panel: EffectPanel | null) => void;
  picked: PickedOutline | null;
  pick: (picked: PickedOutline | null) => void;
  /** The effects are open over the board outside the touch Focus, e.g. on a computer. */
  isBarOpen: boolean;
  toggleBar: () => void;
  /** The choices of the field of view were closed; the view itself stays on the pitch. */
  visionClosed: boolean;
}

export const useEffectPanel = create<EffectPanelState>((set) => ({
  panel: null,
  open: (panel) => set({ panel, picked: null }),
  picked: null,
  pick: (picked) => set({ picked }),
  isBarOpen: false,
  toggleBar: () => set((s) => ({ isBarOpen: !s.isBarOpen, panel: null })),
  visionClosed: false,
}));

export const OUTLINE_COLORS = ['#ffe45c', '#ff7a6b', '#6bb6ff', '#ffffff', '#c79bff'] as const;

/** A colour that is not on the board yet, as long as there is one. */
export const nextOutlineColor = (outlines: readonly { color: string }[]): string =>
  OUTLINE_COLORS.find((color) => outlines.every((o) => o.color !== color)) ?? OUTLINE_COLORS[outlines.length % OUTLINE_COLORS.length];
