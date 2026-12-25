import { describe, expect, it } from 'vitest';
import { belongsToOneStep, bubblePointer, bubbleText, carryBubbles, createBubble, freeTextPlace } from './bubble.js';
import { createPlayer, createText, createZone } from './board.js';
import type { BoardElement, PlayerElement } from './types.js';

const board = { width: 1130, height: 760 };
const player = (x: number, y: number): PlayerElement =>
  ({ ...createPlayer({ position: { x: 0, y: 0 }, team: 'home', number: 6 }), id: 'p', position: { x, y } });

describe('bubbles', () => {
  it.each([[60, 40], [1100, 40], [1100, 740], [565, 380]])('stay on the board for a player at %i, %i', (x, y) => {
    for (const kind of ['speech', 'thought', 'detail', 'note'] as const) {
      const { position, boxWidth } = createBubble(kind, 'Pozycja ciała boczna, patrz na piłkę', { x, y }, board, 'p');
      expect(position.x).toBeGreaterThanOrEqual(0);
      expect(position.x + boxWidth!).toBeLessThanOrEqual(board.width);
      expect(position.y).toBeGreaterThanOrEqual(0);
      expect(position.y).toBeLessThanOrEqual(board.height - 40);
    }
  });

  it('go along with their player, once', () => {
    const bubble = { ...createBubble('speech', 'Gram', { x: 300, y: 300 }, board, 'p') };
    const note = createText({ x: 10, y: 10 }, 'Zostaje');
    const before: BoardElement[] = [player(300, 300), bubble, note];
    const [, carried, still] = carryBubbles(before, [player(340, 280), bubble, note]);
    expect(carried).toMatchObject({ position: { x: bubble.position.x + 40, y: bubble.position.y - 20 } });
    expect(still).toBe(note);
    // Dragged together with the player: already in place.
    const moved = { ...bubble, position: { x: 1, y: 2 } };
    expect(carryBubbles(before, [player(340, 280), moved, note])[1]).toBe(moved);
  });

  it('point at the player without touching the number', () => {
    const box = { x: 100, y: 0, width: 120, height: 40 };
    const at = { x: 60, y: 120 };
    const line = bubblePointer('detail', box, at, 25);
    if (line?.shape !== 'line') throw new Error('no line');
    expect(Math.hypot(line.to.x - at.x, line.to.y - at.y)).toBeCloseTo(25);
    expect(line.from.y).toBeCloseTo(40);
    expect(bubblePointer('thought', box, at, 25)).toMatchObject({ shape: 'dots' });
    expect(bubblePointer('note', box, at, 25)).toBeNull();
    expect(bubblePointer('speech', box, { x: 160, y: 20 }, 25)).toBeNull();
  });

  it('long texts break into lines, short ones fit their words', () => {
    expect(bubbleText('Gram')).toEqual({ content: 'Gram', boxWidth: undefined });
    expect(bubbleText('x'.repeat(40)).boxWidth).toBeGreaterThan(100);
  });

  it('belong to one step like bright areas; ordinary texts and zones do not', () => {
    const zone = createZone({ x: 0, y: 0 });
    expect([
      createBubble('note', 'a', { x: 5, y: 5 }, board), { ...zone, spotlight: true }, zone, createText({ x: 0, y: 0 }),
    ].map(belongsToOneStep)).toEqual([true, true, false, false]);
  });
});

describe('new texts do not stand on each other', () => {
  const room = (text: { position: { x: number; y: number }; content: string; boxWidth?: number; fontSize: number }) => ({
    x: text.position.x,
    y: text.position.y,
    width: text.boxWidth ?? text.content.length * text.fontSize * 0.62,
    height: text.fontSize * 1.2 * Math.max(1, Math.ceil(text.content.length / 20)),
  });
  const apart = (texts: Parameters<typeof room>[0][]) => {
    for (const [i, a] of texts.map(room).entries()) {
      for (const b of texts.slice(i + 1).map(room)) {
        const overlap = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlap).toBe(false);
      }
    }
  };
  const add = (all: ReturnType<typeof createBubble>[], kind: Parameters<typeof createBubble>[0], place: { x: number; y: number }, anchor?: string) =>
    all.push(createBubble(kind, 'Patrz na piłkę', place, board, anchor, all));

  it.each([[565, 380], [60, 40], [1100, 740]])('several notes and bubbles at %i, %i', (x, y) => {
    const all: ReturnType<typeof createBubble>[] = [];
    for (let i = 0; i < 4; i += 1) add(all, 'note', { x, y });
    for (const kind of ['speech', 'thought', 'detail'] as const) add(all, kind, { x, y }, 'p');
    apart(all);
    for (const text of all) {
      expect(text.position.x).toBeGreaterThanOrEqual(0);
      expect(room(text).x + room(text).width).toBeLessThanOrEqual(board.width);
      expect(room(text).y + room(text).height).toBeLessThanOrEqual(board.height);
    }
  });

  it('leaves a text with free room where it was asked for', () => {
    const first = createBubble('note', 'Raz', { x: 200, y: 200 }, board);
    const alone = createBubble('note', 'Dwa', { x: 700, y: 500 }, board);
    expect(createBubble('note', 'Dwa', { x: 700, y: 500 }, board, undefined, [first]).position).toEqual(alone.position);
  });

  it('moves a second plain text off the first one', () => {
    const first = createText({ x: 300, y: 300 });
    const second = createText({ x: 300, y: 300 });
    apart([first, { ...second, position: freeTextPlace(second, [first], board) }]);
  });
});
