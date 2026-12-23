import { describe, expect, it } from 'vitest';
import { labelOffset, placeLabels, type LabelBody } from './labelPlacement';

const player = (id: string, x: number, y: number, named = true): LabelBody =>
  ({ id, x, y, rx: 18, ry: 18, label: named ? { width: 60, height: 18 } : undefined });

describe('names of players', () => {
  it('stand under the player when there is room', () => {
    expect(placeLabels([player('a', 100, 100), player('b', 300, 100)], 3)).toEqual(new Map([['a', 'below'], ['b', 'below']]));
  });

  it('move aside when another player stands where the name would be', () => {
    const sides = placeLabels([player('11', 100, 100), player('17', 100, 138, false)], 3);
    expect(sides.get('11')).toBe('right');
  });

  it('take the other side when a neighbour is there too', () => {
    const sides = placeLabels([player('a', 100, 100), player('b', 100, 138, false), player('c', 150, 100, false)], 3);
    expect(sides.get('a')).toBe('left');
  });

  it('do not lie on one another', () => {
    const sides = placeLabels([player('a', 100, 100), player('b', 140, 100)], 3);
    expect([...sides.values()].filter((side) => side === 'below')).toHaveLength(1);
  });

  it('are placed beside the box of the player', () => {
    expect(labelOffset('right', { rx: 18, ry: 18 }, { width: 60, height: 18 }, 3)).toEqual({ x: 51, y: 0 });
    expect(labelOffset('above', { rx: 18, ry: 18 }, { width: 60, height: 18 }, 3)).toEqual({ x: 0, y: -30 });
  });
});
