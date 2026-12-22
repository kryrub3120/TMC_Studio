import { describe, expect, it } from 'vitest';
import { createPlayer, type BoardElement, type PlayerElement } from '@tmc/core';
import { changeVision, forgetVision, showsVision, visionForNextStep, withVisionLikeOthers } from '../stepVision';

const player = (id: string, showVision?: boolean): PlayerElement => ({
  ...createPlayer({ position: { x: 0, y: 0 }, team: 'home', number: 1 }), id, ...(showVision === undefined ? {} : { showVision }),
});
const seen = (elements: BoardElement[]) =>
  elements.filter((e) => (e as PlayerElement).showVision !== false).map((e) => e.id);

describe('vision in one step', () => {
  it('the first vision of a chosen player stays in this step and with this player', () => {
    const change = { ids: ['a'], value: true, scope: 'step', wasOn: false } as const;
    expect(seen(changeVision([player('a'), player('b')], true, change))).toEqual(['a']);
    expect(seen(changeVision([player('a'), player('b')], false, change))).toEqual([]);
  });

  it('turning it off here leaves the other steps alone', () => {
    const change = { ids: [], value: false, scope: 'step', wasOn: true } as const;
    expect(seen(changeVision([player('a')], true, change))).toEqual([]);
    expect(seen(changeVision([player('a')], false, change))).toEqual(['a']);
  });

  it('the next step starts without it, unless it is meant for all steps', () => {
    expect(seen([visionForNextStep(player('a', true))])).toEqual([]);
    const [everywhere] = changeVision([player('a', true)], true, { ids: ['a'], value: true, scope: 'all', wasOn: true });
    expect(seen([visionForNextStep(everywhere)])).toEqual(['a']);
  });

  it('old choices do not hide the vision when the board shows it again', () => {
    expect(showsVision([player('a', false)])).toBe(false);
    expect(showsVision(forgetVision([player('a', false)]))).toBe(true);
  });

  it('a player added among hidden ones is hidden too', () => {
    expect(seen([withVisionLikeOthers(player('n'), [player('a', true), player('b', false)])])).toEqual([]);
    expect(seen([withVisionLikeOthers(player('n'), [player('a')])])).toEqual(['n']);
  });
});
