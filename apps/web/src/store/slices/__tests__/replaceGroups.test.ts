import { describe, it, expect, vi } from 'vitest';
import { create } from 'zustand';
import type { BoardDocument, BoardElement } from '@tmc/core';
import type { AppState, Group } from '../../types';
import { createDocumentSlice } from '../documentSlice';
import { createElementsSlice } from '../elementsSlice';
import { createHistorySlice } from '../historySlice';
import { createGroupsSlice } from '../groupsSlice';
import { createStepsSlice } from '../stepsSlice';

const player = (id: string, team: 'home' | 'away'): BoardElement => ({
  id,
  type: 'player',
  position: { x: 100, y: 100 },
  team,
  number: 1,
  color: '#ef4444',
});

const home1 = player('h1', 'home');
const home2 = player('h2', 'home');
const away1 = player('a1', 'away');
const away2 = player('a2', 'away');
const ball: BoardElement = { id: 'ball', type: 'ball', position: { x: 10, y: 10 } };

const group = (id: string, memberIds: string[]): Group => ({
  id,
  name: id,
  memberIds,
  locked: false,
  visible: true,
});

const mixed = group('mixed', ['h1', 'a1', 'ball']);
const emptied = group('emptied', ['h2']);
const foreign = group('foreign', ['a1', 'a2']);

function createStore() {
  const elements = [home1, home2, away1, away2, ball];
  const document = {
    version: '1',
    name: 'test',
    createdAt: '',
    updatedAt: '',
    currentStepIndex: 0,
    steps: [{ id: 'step-1', name: '', elements, duration: 0.8 }],
    lineupPresets: [
      {
        name: 'Home XI',
        team: 'home',
        players: [{ ...home1, id: 'preset-home' }],
        updatedAt: '',
        shortcut: 1,
      },
    ],
  } as unknown as BoardDocument;

  return create<AppState>()((...a) => ({
    ...createDocumentSlice(...a),
    ...createElementsSlice(...a),
    ...createHistorySlice(...a),
    ...createGroupsSlice(...a),
    ...createStepsSlice(...a),
    isElementLocked: () => false,
    document,
    elements,
    selectedIds: [],
    groups: [mixed, emptied, foreign],
    currentStepIndex: 0,
    markDirty: vi.fn(),
  } as unknown as AppState));
}

const actions = [
  ['applyFormation', (state: AppState) => state.applyFormation('4-3-3', 'home')],
  ['applyLineupPreset', (state: AppState) => expect(state.applyLineupPreset(0)).toBe(true)],
] as const;

describe.each(actions)('%s replaces home players', (_, apply) => {
  it('removes replaced players from groups, keeps others and drops empty groups', () => {
    const store = createStore();
    store.getState().pushHistory();
    apply(store.getState());

    const state = store.getState();
    expect(state.groups).toEqual([
      { ...mixed, memberIds: ['a1', 'ball'] },
      foreign,
    ]);
    expect(state.groups.some((g) => g.id === 'emptied')).toBe(false);
    expect(state.elements.some((el) => el.id === 'h1' || el.id === 'h2')).toBe(false);
    expect(state.elements.some((el) => el.id === 'a1')).toBe(true);
    state.undo();
    expect(store.getState().groups).toEqual([mixed, emptied, foreign]);
    state.redo();
    expect(store.getState().groups).toEqual(state.groups);
  });
});

it('keeps groups when the second step moves existing players into formation', () => {
  const store = createStore();
  store.getState().addStep();
  store.getState().applyFormation('4-3-3', 'home');
  expect(store.getState().groups).toEqual([mixed, emptied, foreign]);
  const ids = store.getState().elements.map(el => el.id);
  expect(ids).toEqual(expect.arrayContaining(['h1', 'h2']));
});
