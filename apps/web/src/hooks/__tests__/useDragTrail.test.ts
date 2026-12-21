import { describe, expect, it } from 'vitest';
import { createDragTrail } from '../useDragTrail';

const at = (id: string, x: number, y: number) => ({ target: { id: () => id, x: () => x, y: () => y } });

describe('createDragTrail', () => {
  it('collects the way of each dragged element separately', () => {
    const trail = createDragTrail();
    trail.start(at('a', 0, 0));
    trail.start(at('b', 100, 0));
    trail.move(at('a', 10, 0));
    trail.move(at('b', 100, 10));
    trail.move(at('a', 11, 0)); // Too close to add anything.
    trail.move(at('a', 20, 5));
    expect(trail.take('a')).toEqual([{ x: 10, y: 0 }, { x: 20, y: 5 }]);
    expect(trail.take('b')).toEqual([{ x: 100, y: 10 }]);
  });

  it('starts from nothing on the next drag and gives a trail only once', () => {
    const trail = createDragTrail();
    trail.start(at('a', 0, 0));
    trail.move(at('a', 50, 0));
    trail.start(at('a', 0, 0));
    trail.move(at('a', 0, 50));
    expect(trail.take('a')).toEqual([{ x: 0, y: 50 }]);
    expect(trail.take('a')).toEqual([]);
  });

  it('ignores moves of nodes that are not elements', () => {
    const trail = createDragTrail();
    trail.start(at('', 0, 0));
    trail.move(at('', 50, 0));
    expect(trail.take('')).toEqual([]);
  });
});
