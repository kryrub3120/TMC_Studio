/**
 * Steps Slice - Animation steps management
 */

import type { StateCreator } from 'zustand';
import { belongsToOneStep, generateId, isDefaultStepName, MIN_MOVE_SECONDS, MAX_MOVE_SECONDS } from '@tmc/core';
import type { BoardElement, PlayerElement, PlayerOutline, Step } from '@tmc/core';
import type { AppState } from '../types';
import { withCurrentStepElements } from './documentSlice';
import { visionForNextStep } from './stepVision';

/** Copy of a step's elements for a new step: nothing has moved into it yet. */
const cloneWithoutMotion = (elements: BoardElement[]): BoardElement[] =>
  structuredClone(elements).map((element) => {
    const { motionPath: _run, turnPath: _turn, gazePath: _looks, ...rest } = element as PlayerElement;
    return rest as BoardElement;
  });

/** Set by the editor. False stops a new step: the plan's limit, wherever the request came from. */
let stepGate: ((count: number) => boolean) | null = null;
export function setStepGate(gate: typeof stepGate): void {
  stepGate = gate;
}

export interface StepsSlice {
  // State
  currentStepIndex: number;
  
  // Actions
  addStep: () => void;
  removeStep: (index: number) => void;
  duplicateStep: (index: number) => void;
  /** Move the step at `from` to position `to`; the coach stays on the step they are editing. */
  moveStep: (from: number, to: number) => void;
  renameStep: (index: number, newName: string) => void;
  /** Own time of the move into a step; undefined goes back to the common time. */
  setStepMoveSeconds: (index: number, seconds: number | undefined) => void;
  /** Players joined by the team shape in the current step; empty = no shape. */
  setStepOutline: (ids: string[]) => void;
  /** Shapes between chosen players in the current step. */
  setStepOutlines: (outlines: PlayerOutline[]) => void;
  goToStep: (index: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  
  // Computed
  getSteps: () => { id: string; name: string; index: number }[];
  getTotalSteps: () => number;
}

export const createStepsSlice: StateCreator<
  AppState,
  [],
  [],
  StepsSlice
> = (set, get) => {
  const keepForUndo = () => get().keepForUndo();

  return {
  currentStepIndex: 0,
  
  addStep: () => {
    const { document, currentStepIndex, elements } = get();
    if (stepGate && !stepGate(document.steps.length)) return;
    
    // Deep clone helper
    const cloneElements = (els: BoardElement[]) => structuredClone(els);
    
    // Deep clone ALL steps
    const updatedSteps = document.steps.map((step) => ({
      ...step,
      elements: cloneElements(step.elements),
    }));
    
    // Save current elements to current step first
    if (updatedSteps[currentStepIndex]) {
      updatedSteps[currentStepIndex] = {
        ...updatedSteps[currentStepIndex],
        elements: cloneElements(elements),
      };
    }
    
    // Create new step with copy of current elements
    const newElements = cloneWithoutMotion(elements.filter((e) => !belongsToOneStep(e))).map(visionForNextStep);
    const newStepIndex = currentStepIndex + 1;
    const newStep: Step = {
      id: `step-${generateId()}`,
      // Empty = automatic name, shown translated ("Krok 3").
      name: '',
      elements: newElements,
      duration: 0.8,
    };
    
    // Insert new step after current
    updatedSteps.splice(newStepIndex, 0, newStep);
    
    const newDoc = {
      ...document,
      steps: updatedSteps,
      updatedAt: new Date().toISOString(),
    };
    
    set({
      document: newDoc,
      currentStepIndex: newStepIndex,
      elements: newElements,
      selectedIds: [],
      history: [{ elements: cloneElements(newElements), selectedIds: [], groups: structuredClone(get().groups) }],
      historyIndex: 0,
    });
    // Step changes skip pushHistory, so schedule the autosave here.
    get().markDirty();
  },
  
  removeStep: (index) => {
    const { document, currentStepIndex, elements } = get();
    if (document.steps.length <= 1 || index < 0 || index >= document.steps.length) return;

    // Keep the live canvas edits of the current step before touching the list.
    const synced = withCurrentStepElements(document.steps, currentStepIndex, elements);
    const updatedSteps = synced.filter((_, i) => i !== index);

    // Deleting another step keeps the coach on the step they are editing.
    const newIndex =
      index === currentStepIndex
        ? Math.min(index, updatedSteps.length - 1)
        : index < currentStepIndex
          ? currentStepIndex - 1
          : currentStepIndex;
    const newElements = updatedSteps[newIndex]?.elements ?? [];

    set({
      document: { ...document, steps: updatedSteps, updatedAt: new Date().toISOString() },
      currentStepIndex: newIndex,
      elements: structuredClone(newElements),
      selectedIds: [],
      history: [{ elements: structuredClone(newElements), selectedIds: [], groups: structuredClone(get().groups) }],
      historyIndex: 0,
    });
    get().markDirty();
  },

  duplicateStep: (index) => {
    const { document, currentStepIndex, elements } = get();
    if (index < 0 || index >= document.steps.length) return;
    if (stepGate && !stepGate(document.steps.length)) return;

    const synced = withCurrentStepElements(document.steps, currentStepIndex, elements);
    const source = synced[index];
    const copy: Step = {
      ...source,
      id: `step-${generateId()}`,
      // Automatic names stay automatic ("Krok 3"); a coach's own name is kept.
      name: isDefaultStepName(source.name) ? '' : source.name,
      elements: cloneWithoutMotion(source.elements),
    };
    const updatedSteps = [...synced];
    updatedSteps.splice(index + 1, 0, copy);

    set({
      document: { ...document, steps: updatedSteps, updatedAt: new Date().toISOString() },
      currentStepIndex: index + 1,
      elements: structuredClone(copy.elements),
      selectedIds: [],
      history: [{ elements: structuredClone(copy.elements), selectedIds: [], groups: structuredClone(get().groups) }],
      historyIndex: 0,
    });
    get().markDirty();
  },

  moveStep: (from, to) => {
    const { document, currentStepIndex, elements } = get();
    const count = document.steps.length;
    if (from === to || from < 0 || to < 0 || from >= count || to >= count) return;

    const updatedSteps = withCurrentStepElements(document.steps, currentStepIndex, elements);
    const currentStepId = updatedSteps[currentStepIndex]?.id;
    const [moved] = updatedSteps.splice(from, 1);
    updatedSteps.splice(to, 0, moved);

    // The canvas keeps showing the same step, now at its new position.
    set({
      document: { ...document, steps: updatedSteps, updatedAt: new Date().toISOString() },
      currentStepIndex: Math.max(0, updatedSteps.findIndex((step) => step.id === currentStepId)),
    });
    get().markDirty();
  },

  renameStep: (index, newName) => {
    if (index < 0 || index >= get().document.steps.length) return;
    const current = index === get().currentStepIndex;
    if (current) keepForUndo();
    const { document } = get();
    
    const updatedSteps = [...document.steps];
    updatedSteps[index] = {
      ...updatedSteps[index],
      name: newName,
    };
    
    const newDoc = {
      ...document,
      steps: updatedSteps,
      updatedAt: new Date().toISOString(),
    };
    
    set({ document: newDoc });
    if (current) get().pushHistory();
    get().markDirty();
  },
  
  setStepMoveSeconds: (index, seconds) => {
    const { document } = get();
    // The first step is the set-up: nothing moves into it.
    if (index <= 0 || index >= document.steps.length) return;
    const steps = document.steps.map((step, i) => {
      if (i !== index) return step;
      const { moveSeconds: _old, ...rest } = step;
      return seconds === undefined ? rest
        : { ...rest, moveSeconds: Math.max(MIN_MOVE_SECONDS, Math.min(MAX_MOVE_SECONDS, seconds)) };
    });
    set({ document: { ...document, steps, updatedAt: new Date().toISOString() } });
    get().markDirty();
  },

  setStepOutline: (ids) => {
    keepForUndo();
    const { document, currentStepIndex } = get();
    set({
      document: {
        ...document,
        steps: document.steps.map((step, i) => {
          if (i !== currentStepIndex) return step;
          const { outline: _old, ...rest } = step;
          return ids.length > 0 ? { ...rest, outline: ids } : rest;
        }),
        updatedAt: new Date().toISOString(),
      },
    });
    get().pushHistory();
  },

  setStepOutlines: (outlines) => {
    keepForUndo();
    const { document, currentStepIndex } = get();
    set({
      document: {
        ...document,
        steps: document.steps.map((step, i) => {
          if (i !== currentStepIndex) return step;
          const { outlines: _old, ...rest } = step;
          return outlines.length > 0 ? { ...rest, outlines } : rest;
        }),
        updatedAt: new Date().toISOString(),
      },
    });
    get().pushHistory();
  },

  goToStep: (index) => {
    const { document, currentStepIndex, elements } = get();
    if (index < 0 || index >= document.steps.length) return;
    if (index === currentStepIndex) return;
    
    // Deep clone helper
    const cloneElements = (els: BoardElement[]) => structuredClone(els);
    
    // Deep clone ALL steps
    const updatedSteps = document.steps.map((step) => ({
      ...step,
      elements: cloneElements(step.elements),
    }));
    
    // Save current elements to current step
    if (updatedSteps[currentStepIndex]) {
      updatedSteps[currentStepIndex] = {
        ...updatedSteps[currentStepIndex],
        elements: cloneElements(elements),
      };
    }
    
    // Load new step elements
    const newElements = cloneElements(updatedSteps[index]?.elements ?? []);
    
    const newDoc = {
      ...document,
      steps: updatedSteps,
    };
    
    set({
      document: newDoc,
      currentStepIndex: index,
      elements: newElements,
      selectedIds: [],
      history: [{ elements: cloneElements(newElements), selectedIds: [], groups: structuredClone(get().groups) }],
      historyIndex: 0,
    });
  },
  
  nextStep: () => {
    const { currentStepIndex, document } = get();
    if (currentStepIndex < document.steps.length - 1) {
      get().goToStep(currentStepIndex + 1);
    }
  },
  
  prevStep: () => {
    const { currentStepIndex } = get();
    if (currentStepIndex > 0) {
      get().goToStep(currentStepIndex - 1);
    }
  },
  
  getSteps: () => {
    const { document } = get();
    return document.steps.map((step, index) => ({
      id: step.id,
      name: step.name ?? `Step ${index + 1}`,
      index,
    }));
  },
  
  getTotalSteps: () => get().document.steps.length,
};
};
