import { beforeEach, describe, expect, it } from 'vitest';
import { createPlayer, type BoardElement, type TextElement } from '@tmc/core';
import { nextOutlineColor, OUTLINE_COLORS } from '../../../app/board/effectPanel';
import { playerAt, teamOf } from '../../../app/board/pickPlayer';
import { useBoardStore } from '../../index';

const player = (id: string, x: number, more = {}) =>
  ({ ...createPlayer({ position: { x: 0, y: 0 }, team: 'home', number: 6 }), id, position: { x, y: 300 }, ...more }) as BoardElement;
const store = () => useBoardStore.getState();
const text = () => store().elements.find((e): e is TextElement => e.type === 'text')!;

describe('effects of one step', () => {
  beforeEach(() => {
    store().newDocument(true);
    store().addElement(player('a', 300));
    store().addElement(player('b', 500));
  });

  it('bright areas, bubbles and outlines stay in their step', () => {
    store().addSpotlight({ x: 400, y: 300 });
    store().addBubble('speech', 'Gram', { x: 300, y: 300 }, 'a');
    store().setStepOutlines([{ players: ['a', 'b'], color: '#ffe45c' }]);
    store().addStep();
    expect(store().elements.map((e) => e.id)).toEqual(['a', 'b']);
    expect(store().document.steps[1].outlines).toBeUndefined();
    store().goToStep(0);
    expect(store().elements).toHaveLength(4);
    expect(store().document.steps[0].outlines).toEqual([{ players: ['a', 'b'], color: '#ffe45c' }]);
    store().removeSpotlights();
    expect(store().elements).toHaveLength(3);
  });

  it('a bubble follows its player and leaves with them', () => {
    store().addBubble('thought', 'Gdzie piłka?', { x: 300, y: 300 }, 'a');
    const { x } = text().position;
    store().commitElementDrag('a', { x: 400, y: 300 });
    expect(text().position.x).toBe(x + 100);
    store().selectElement('a', false);
    store().deleteSelected();
    expect(store().elements.map((e) => e.id)).toEqual(['b']);
    store().undo();
    expect(store().elements).toHaveLength(3);
  });

  it('changes the words of a bubble together with its width', () => {
    store().addBubble('note', 'Krótko', { x: 300, y: 300 });
    store().updateBubble(text().id, 'Teraz dużo dłuższy tekst na dwie linie');
    expect(text()).toMatchObject({ content: 'Teraz dużo dłuższy tekst na dwie linie', boxWidth: expect.any(Number) });
  });
});

describe('choosing players', () => {
  it('takes the nearest player under a finger', () => {
    const team = [player('a', 300), player('b', 340), player('gk', 40, { isGoalkeeper: true })];
    expect(playerAt(team, { x: 325, y: 300 }, 1)?.id).toBe('b');
    expect(playerAt(team, { x: 420, y: 300 }, 1)).toBeUndefined();
    expect(playerAt(team, { x: 400, y: 300 }, 0.4)?.id).toBe('b');
    expect(teamOf(team)).toEqual(['a', 'b']);
  });

  it('gives each new outline another colour', () => {
    expect(nextOutlineColor([])).toBe(OUTLINE_COLORS[0]);
    expect(nextOutlineColor([{ color: OUTLINE_COLORS[1] }, { color: OUTLINE_COLORS[0] }])).toBe(OUTLINE_COLORS[2]);
  });
});
