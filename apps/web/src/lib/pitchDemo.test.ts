import { describe, expect, it } from 'vitest';
import { validateBoardDocument } from '@tmc/core';
import { parseContentImportPath } from './contentImport';
import { clampTarget, demoBoard, demoPath, frameAt, DEFAULT_TARGET, DEMO_END, START } from './pitchDemo';
import { share } from '../pages/LandingPage';

const names = { name: 'Move', pass: 'Pass', run: 'Run', cross: 'Cross', goal: 'Goal' };

describe('home page move', () => {
  it('becomes a board the editor accepts, with the seven where the visitor put it', () => {
    const board = demoBoard([300, 200], names);
    expect(validateBoardDocument(board).ok).toBe(true);
    expect(board.steps.map((step) => step.name)).toEqual(['Move', 'Pass', 'Run', 'Cross', 'Goal']);
    const seven = (index: number) => board.steps[index].elements.find((element) => element.id === 'h7');
    expect(seven(2)).toMatchObject({ number: 7, team: 'home' });
    expect(seven(4)).not.toEqual(seven(0));
  });

  it('starts from the standing places and ends at the target', () => {
    expect(frameAt(0, DEFAULT_TARGET).players.h7).toEqual(START.h7);
    expect(frameAt(DEMO_END, [100, 100]).players.h7).toEqual([100, 100]);
  });

  it('is carried by an address that only takes places on the pitch', () => {
    const [path, search] = demoPath(clampTarget([9999, -5]), 'pl').split('?');
    expect(parseContentImportPath(path, `?${search}`)).toEqual({ kind: 'demo', id: '650-60', language: 'pl' });
    expect(parseContentImportPath('/import/demo/1e9-5', '')).toBeNull();
  });

  it('writes a share of a price in the language of the page', () => {
    expect(share('290 PLN', 12, 'pl')).toMatch(/^24\szł$/);
    expect(share('99 PLN', 5, 'pl')).toMatch(/^19,80\szł$/);
    expect(share('$90', 12, 'en')).toBe('$7.50');
  });
});
