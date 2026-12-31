import { describe, expect, it } from 'vitest';
import { validateBoardDocument } from '@tmc/core';
import { parseContentImportPath } from './contentImport';
import { clampTarget, demoBoard, demoPath, frameAt, DEFAULT_TARGET, DEMO_END, DEMO_WORDS, START, VIEW, type DemoNames } from './pitchDemo';
import { share } from '../pages/LandingPage';

const names = Object.fromEntries(DEMO_WORDS.map((word) => [word, word])) as DemoNames;

describe('home page move', () => {
  it('becomes a board the editor accepts, with the seven where the visitor put it', () => {
    const board = demoBoard([600, 200], names);
    expect(validateBoardDocument(board).ok).toBe(true);
    expect(board.steps.map((step) => step.name)).toEqual([...DEMO_WORDS]);
    const seven = (index: number) => board.steps[index].elements.find((element) => element.id === 'h7');
    expect(seven(5)).toMatchObject({ number: 7, team: 'home', position: { x: 600, y: 200 } });
    expect(seven(8)).not.toEqual(seven(0));
  });

  it('starts from the standing places, passes to the target and ends in the goal', () => {
    expect(frameAt(0, DEFAULT_TARGET).players.h7).toEqual(START.h7);
    // The through ball has arrived.
    expect(frameAt(7.1, [500, 120]).players.h7).toEqual([500, 120]);
    const end = frameAt(DEMO_END, DEFAULT_TARGET);
    expect(end.goal).toBe(1);
    expect(end.ball[0]).toBeGreaterThan(1090);
    expect(end.step).toBe(DEMO_WORDS.length - 1);
  });

  it('keeps everyone apart and the ball in sight, wherever the seven runs', () => {
    for (const target of [DEFAULT_TARGET, [420, 90], [780, 90], [780, 670], [420, 670]] as [number, number][]) {
      for (let seconds = 0; seconds <= DEMO_END; seconds += 0.1) {
        const { players, ball, view } = frameAt(seconds, target);
        expect(ball[0]).toBeGreaterThan(view);
        expect(ball[0]).toBeLessThan(view + VIEW.width);
        if (target !== DEFAULT_TARGET) continue;
        const places = Object.entries(players);
        places.forEach(([a, [ax, ay]], i) => places.slice(i + 1).forEach(([b, [bx, by]]) => {
          expect(Math.hypot(ax - bx, ay - by), `${a} ${b} at ${seconds.toFixed(1)}`).toBeGreaterThan(22);
        }));
      }
    }
  });

  it('is carried by an address that only takes places on the pitch', () => {
    const [path, search] = demoPath(clampTarget([9999, -5]), 'pl').split('?');
    expect(parseContentImportPath(path, `?${search}`)).toEqual({ kind: 'demo', id: '780-90', language: 'pl' });
    expect(parseContentImportPath('/import/demo/1e9-5', '')).toBeNull();
  });

  it('writes a share of a price in the language of the page', () => {
    expect(share('290 PLN', 12, 'pl')).toMatch(/^24\szł$/);
    expect(share('99 PLN', 5, 'pl')).toMatch(/^19,80\szł$/);
    expect(share('$90', 12, 'en')).toBe('$7.50');
  });
});
