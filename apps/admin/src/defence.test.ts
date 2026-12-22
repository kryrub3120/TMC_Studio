import { describe, expect, it } from 'vitest';
import { createDocument } from '@tmc/core';
import { defenceOptions } from './defence';
import { missingFields } from './fields';
import { draftValidationProblem } from './storage';
import { createEmptyDraft, duplicateDraft } from './site';

describe('Defensopedia', () => {
  const draft = {
    ...createEmptyDraft('test', 'defence'),
    title: 'Pressing, "wysoki"', description: 'Odbierz piłkę.',
    players: '8', phase: 'high', goal: 'win_ball', unit: 'team',
    age: 'senior', level: 'advanced', steps: ['Doskok', 'Odbiór'],
    board: createDocument('Pressing'),
  };

  it('keeps the dictionary and diagram when copied', () => {
    expect(Object.keys(defenceOptions.phase)).toHaveLength(10);
    const copy = duplicateDraft(draft, 'new', ' (2)', '');
    expect(copy).toMatchObject({ phase: 'high', unit: 'team', goal: 'win_ball', board: draft.board });
    expect(copy.board).not.toBe(draft.board);
  });

  it('lists what a drill needs before publishing', () => {
    const ball = createDocument('Ball');
    ball.steps[0]!.elements = [{ id: 'b', type: 'ball', position: { x: 1, y: 1 } } as never];
    expect(missingFields({ ...draft, board: ball })).toEqual(['zone', 'coaching', 'mistakes', 'easier', 'harder', 'board']);
    const board = createDocument('Pressing');
    board.steps[0]!.elements.push({ id: 'p', type: 'player', team: 'home', position: { x: 1, y: 1 }, number: 1 } as never);
    const full = { ...draft, zone: '30 × 40 m', coaching: ['a'], mistakes: ['b'], easier: ['c'], harder: ['d'], board };
    expect(missingFields(full)).toEqual([]);
    expect(missingFields({ ...full, players: '31' })).toEqual(['players']);
    expect(missingFields({ ...full, kind: 'rondo' })).toEqual(['format', 'rondoType', 'goal']);
    expect(missingFields({ ...full, kind: 'throwin' })).toEqual(['zone', 'side', 'solutionType', 'goal', 'variants']);
  });

  it('accepts only codes of the draft library', () => {
    const rondo = createEmptyDraft('r', 'rondo');
    expect(draftValidationProblem({ ...rondo, goal: 'possession', rondoType: 'classic', format: '4v2' })).toBeNull();
    expect(draftValidationProblem({ ...rondo, goal: 'win_ball' })).toBe('invalid goal');
    expect(draftValidationProblem({ ...rondo, side: 'left' })).toBe('invalid side');
    expect(draftValidationProblem({ ...createEmptyDraft('t', 'throwin'), zone: 'old free text' })).toBeNull();
  });
});
