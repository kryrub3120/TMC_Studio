import { describe, expect, it } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { reorderElements } from '../reorderElements';

const element = (id: string, type: 'zone' | 'player') => ({ id, type }) as BoardElement;
const board = [element('z1', 'zone'), element('p1', 'player'), element('z2', 'zone'), element('p2', 'player'), element('z3', 'zone')];
const order = (ids: string[], direction: Parameters<typeof reorderElements>[2]) =>
  reorderElements(board, new Set(ids), direction).map((e) => e.id);

describe('order of overlapping elements', () => {
  it('moves only among its own kind', () => {
    expect(order(['z1'], 'front')).toEqual(['z2', 'p1', 'z3', 'p2', 'z1']);
    expect(order(['z3'], 'back')).toEqual(['z3', 'p1', 'z1', 'p2', 'z2']);
    expect(order(['z1'], 'forward')).toEqual(['z2', 'p1', 'z1', 'p2', 'z3']);
    expect(order(['p2'], 'backward')).toEqual(['z1', 'p2', 'z2', 'p1', 'z3']);
  });

  it('keeps chosen neighbours in their order', () => {
    expect(order(['z1', 'z2'], 'forward')).toEqual(['z3', 'p1', 'z1', 'p2', 'z2']);
  });

  it('returns the same array when there is nowhere to go', () => {
    expect(reorderElements(board, new Set(['z3']), 'front')).toBe(board);
    expect(reorderElements(board, new Set(), 'back')).toBe(board);
  });
});
