import { describe, expect, it } from 'vitest';
import { validateBoardDocument } from '@tmc/core';
import { parseContentImportPath } from './contentImport';
import { clampTarget, demoBoard, demoPath, frameAt, DEFAULT_TARGET, DEMO_END, DEMO_WORDS, START, VIEW, type DemoNames } from './pitchDemo';
import { share } from '../pages/LandingPage';

const names = Object.fromEntries(DEMO_WORDS.map((word) => [word, word])) as DemoNames;

describe('home page move', () => {
  it('becomes a board the editor accepts, with the ten where the visitor put it', () => {
    const board = demoBoard([450, 300], names);
    expect(validateBoardDocument(board).ok).toBe(true);
    expect(board.steps.map((step) => step.name)).toEqual([...DEMO_WORDS]);
    const ten = (index: number) => board.steps[index].elements.find((element) => element.id === 'h10');
    expect(ten(3)).toMatchObject({ number: 10, team: 'home', position: { x: 450, y: 300 } });
    expect(ten(8)).not.toEqual(ten(0));
  });

  it('starts from the standing places, passes to the target and ends in the goal', () => {
    expect(frameAt(0, DEFAULT_TARGET).players.h10).toEqual(START.h10);
    // The keeper's pass has arrived.
    expect(frameAt(4.4, [500, 250]).players.h10).toEqual([500, 250]);
    const end = frameAt(DEMO_END, DEFAULT_TARGET);
    expect(end.goal).toBe(1);
    expect(end.ball[0]).toBeGreaterThan(1090);
    expect(end.step).toBe(DEMO_WORDS.length - 1);
  });

  it('keeps everyone apart and the ball in sight, wherever the ten drops', () => {
    for (const target of [DEFAULT_TARGET, [400, 200], [560, 200], [560, 580], [400, 580], [560, 420]] as [number, number][]) {
      for (let seconds = 0; seconds <= DEMO_END; seconds += 0.1) {
        const { players, ball, view } = frameAt(seconds, target);
        expect(ball[0]).toBeGreaterThan(view);
        expect(ball[0]).toBeLessThan(view + VIEW.width);
        const places = Object.entries(players);
        places.forEach(([a, [ax, ay]], i) => places.slice(i + 1).forEach(([b, [bx, by]]) => {
          expect(Math.hypot(ax - bx, ay - by), `${a} ${b} at ${seconds.toFixed(1)}, ten at ${target}`).toBeGreaterThan(22);
        }));
      }
    }
  });

  it('is carried by an address that only takes places on the pitch', () => {
    const [path, search] = demoPath(clampTarget([9999, -5]), 'pl').split('?');
    expect(parseContentImportPath(path, `?${search}`)).toEqual({ kind: 'demo', id: '560-200', language: 'pl' });
    expect(parseContentImportPath('/import/demo/1e9-5', '')).toBeNull();
  });

  it('writes a share of a price in the language of the page', () => {
    expect(share('290 PLN', 12, 'pl')).toMatch(/^24\szł$/);
    expect(share('99 PLN', 5, 'pl')).toMatch(/^19,80\szł$/);
    expect(share('$90', 12, 'en')).toBe('$7.50');
  });
});
