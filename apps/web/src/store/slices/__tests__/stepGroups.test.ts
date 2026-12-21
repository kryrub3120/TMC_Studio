import { describe, it, expect, vi } from 'vitest';
import { create } from 'zustand';
import type { BoardElement } from '@tmc/core';
import type { AppState, Group } from '../../types';
import { createHistorySlice } from '../historySlice';
import { createStepsSlice } from '../stepsSlice';

const player: BoardElement = {
  id: 'p1',
  type: 'player',
  position: { x: 100, y: 100 },
  team: 'home',
  number: 1,
  color: '#ef4444',
};

const group: Group = {
  id: 'group-1',
  name: 'Group 1',
  memberIds: ['p1', 'p2'],
  locked: false,
  visible: true,
};

function createStore() {
  const elements = [player, { ...player, id: "p2", number: 2 }];
  return create<AppState>()((...a) => ({
    ...createHistorySlice(...a),
    ...createStepsSlice(...a),
    document: {
      version: '1',
      name: 'test',
      createdAt: '',
      updatedAt: '',
      currentStepIndex: 0,
      steps: [{ id: 'step-1', name: '', elements, duration: 0.8 }],
    },
    elements,
    selectedIds: [],
    groups: [group],
    markDirty: vi.fn(),
  } as unknown as AppState));
}

describe('step groups history', () => {
  it.each(['addStep', 'duplicateStep', 'goToStep', 'removeStep'] as const)('restores a cleared group after %s and supports redo', action => {
    const store = createStore();

    const original = store.getState().elements;
    if (action === 'goToStep' || action === 'removeStep') store.getState().addStep();
    store.getState()[action](0);
    store.setState({ elements: [], groups: [] });
    store.getState().pushHistory();

    store.getState().undo();
    expect(store.getState().groups).toEqual([group]);
    expect(store.getState().elements).toEqual(original);

    store.getState().redo();
    expect(store.getState().groups).toEqual([]);
    expect(store.getState().elements).toEqual([]);
  });
});
