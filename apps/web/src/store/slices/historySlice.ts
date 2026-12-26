/**
 * History Slice - Undo/Redo management with explicit continuous mode
 */

import type { StateCreator } from 'zustand';
import { DEFAULT_PITCH_SETTINGS, getPitchDimensions, keepInWorkZone, type BoardElement, type Step } from '@tmc/core';
import type { AppState, HistoryEntry } from '../types';

const MAX_HISTORY = 50;

export const stepExtras = (step: Step | undefined): HistoryEntry['step'] =>
  step && structuredClone({ name: step.name, outline: step.outline, outlines: step.outlines, titleLook: step.titleLook });

/** An undone or redone entry puts its caption and shapes back on the current step. */
function withExtras(state: AppState, entry: HistoryEntry) {
  const extras = entry.step;
  const look = 'captionStyle' in entry ? { captionStyle: entry.captionStyle } : {};
  if (!extras) return 'captionStyle' in entry ? { document: { ...state.document, ...look } } : {};
  const steps = state.document.steps.map((step, i) => {
    if (i !== state.currentStepIndex) return step;
    const { outline: _outline, outlines: _outlines, titleLook: _titleLook, ...rest } = step;
    return {
      ...rest,
      name: extras.name,
      ...(extras.outline ? { outline: extras.outline } : {}),
      ...(extras.outlines ? { outlines: extras.outlines } : {}),
      ...(extras.titleLook ? { titleLook: extras.titleLook } : {}),
    };
  });
  return { document: { ...state.document, ...look, steps, updatedAt: new Date().toISOString() } };
}

/**
 * What this edit moved or added may not stay outside the working zone. Elements
 * the edit did not touch stay where an older board has them.
 */
function heldInZone(state: AppState): BoardElement[] {
  const last = state.history[state.historyIndex];
  if (!last) return state.elements;
  const { orientation = 'landscape', view = 'full' } = state.document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;
  const pitch = getPitchDimensions(orientation, view);
  const before = new Map(last.elements.map((element) => [element.id, JSON.stringify(element)]));
  let held = false;
  const elements = state.elements.map((element) => {
    if (before.get(element.id) === JSON.stringify(element)) return element;
    const inside = keepInWorkZone(element, pitch);
    held ||= inside !== element;
    return inside;
  });
  return held ? elements : state.elements;
}

export interface HistorySlice {
  // State
  history: HistoryEntry[];
  historyIndex: number;
  isContinuous: boolean; // ⚠️ EXPLICIT FLAG - blocks history during drag/resize/draw
  
  // Actions
  beginContinuous: () => void; // Call on pointerDown (drag start)
  endContinuous: (label: string) => void; // Call on pointerUp (drag end) - commits history
  
  pushHistory: () => void; // For atomic operations (add, delete)
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
  /** Writes captions, their look and the shapes as they are into the entry that Undo will return to. */
  keepForUndo: () => void;
  
  // Computed
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const createHistorySlice: StateCreator<
  AppState,
  [],
  [],
  HistorySlice
> = (set, get) => ({
  history: [],
  historyIndex: -1,
  isContinuous: false,
  
  // ⚠️ Call on pointerDown (drag/resize/draw start)
  beginContinuous: () => {
    set({ isContinuous: true });
  },
  
  // ⚠️ Call on pointerUp (drag/resize/draw end) - commits history
  endContinuous: (_label: string) => {
    const { isContinuous } = get();
    if (!isContinuous) return;
    
    set({ isContinuous: false });
    get().pushHistory();
  },
  
  keepForUndo: () => {
    if (get().historyIndex < 0) get().pushHistory();
    const { history, historyIndex, currentStepIndex, document } = get();
    const entry = history[historyIndex];
    if (!entry) return;
    const extras = { step: stepExtras(document.steps[currentStepIndex]), captionStyle: structuredClone(document.captionStyle) };
    set({ history: history.map((e, i) => (i === historyIndex ? { ...e, ...extras } : e)) });
  },

  pushHistory: () => {
    // ⚠️ Block during continuous operations
    if (get().isContinuous) return;
    
    const held = heldInZone(get());
    if (held !== get().elements) set({ elements: held });
    
    set((state) => {
      // Truncate future history
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      
      // Add current state
      newHistory.push({
        elements: structuredClone(state.elements),
        selectedIds: [...state.selectedIds],
        groups: structuredClone(state.groups),
        step: stepExtras(state.document.steps[state.currentStepIndex]),
        captionStyle: structuredClone(state.document.captionStyle),
      });
      
      // Limit size
      if (newHistory.length > MAX_HISTORY) {
        newHistory.shift();
      }
      
      // ALSO: Sync current elements to document.steps to keep in sync
      const updatedSteps = [...state.document.steps];
      if (updatedSteps[state.currentStepIndex]) {
        updatedSteps[state.currentStepIndex] = {
          ...updatedSteps[state.currentStepIndex],
          elements: structuredClone(state.elements),
        };
      }
      
      return {
        history: newHistory,
        historyIndex: newHistory.length - 1,
        document: {
          ...state.document,
          steps: updatedSteps,
        },
      };
    });
    
    // Mark as dirty and schedule autosave after every history change
    get().markDirty();
  },
  
  undo: () => {
    const { historyIndex, history } = get();
    if (historyIndex <= 0) return;
    
    const newIndex = historyIndex - 1;
    const entry = history[newIndex];
    
    set({
      elements: structuredClone(entry.elements),
      selectedIds: [...entry.selectedIds],
      groups: structuredClone(entry.groups ?? []),
      historyIndex: newIndex,
      ...withExtras(get(), entry),
    });
    get().markDirty();
  },
  
  redo: () => {
    const { historyIndex, history } = get();
    if (historyIndex >= history.length - 1) return;
    
    const newIndex = historyIndex + 1;
    const entry = history[newIndex];
    
    set({
      elements: structuredClone(entry.elements),
      selectedIds: [...entry.selectedIds],
      groups: structuredClone(entry.groups ?? []),
      historyIndex: newIndex,
      ...withExtras(get(), entry),
    });
    get().markDirty();
  },
  
  clearHistory: () => {
    set({ history: [], historyIndex: -1 });
  },
  
  canUndo: () => get().historyIndex > 0,
  canRedo: () => get().historyIndex < get().history.length - 1,
});
