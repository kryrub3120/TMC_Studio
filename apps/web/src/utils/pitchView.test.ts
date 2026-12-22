import { describe, expect, it } from 'vitest';
import { createPlayer, getPitchDimensions, type BoardElement, type DrawingElement, type PlayerElement } from '@tmc/core';
import { shiftElement, shiftForView } from './pitchView';

const drawing = (...places: [number, number][]) => [{ elements: places.map(([x, y], i) => createPlayer({ position: { x, y }, team: 'home', number: i + 1 })) }];

describe('shiftForView', () => {
  const full = getPitchDimensions('landscape', 'full');
  const half = getPitchDimensions('landscape', 'half');

  it('keeps the distance from the goal', () => {
    const x = full.padding + full.width - 100;
    const shift = shiftForView(drawing([x, 300]), 'landscape', 'full', 'half')!;
    expect(x + shift.x).toBe(half.padding + half.width - 100);
    expect(shift.y).toBe(0);
  });

  it('brings a rondo from the other half onto the board', () => {
    const shift = shiftForView(drawing([100, 200], [250, 350]), 'landscape', 'full', 'half')!;
    expect(100 + shift.x).toBeGreaterThan(0);
    expect(250 + shift.x).toBeLessThan(half.width + 2 * half.padding);
  });

  it('says when the drawing is too big', () => {
    expect(shiftForView(drawing([60, 60], [1070, 700]), 'landscape', 'full', 'half')).toBeUndefined();
  });

  it('needs nothing on an empty board', () => {
    expect(shiftForView([{ elements: [] }], 'portrait', 'full', 'penalty-area')).toEqual({ x: 0, y: 0 });
  });
});

it('shiftElement takes along runs, arrows and drawn lines', () => {
  const by = { x: 10, y: -5 };
  const player = { ...createPlayer({ position: { x: 20, y: 30 }, team: 'home', number: 1 }), motionPath: [{ x: 3, y: 4 }] };
  expect(shiftElement(player, by) as PlayerElement).toMatchObject({ position: { x: 30, y: 25 }, motionPath: [{ x: 13, y: -1 }] });
  const arrow = { id: 'a', type: 'arrow', startPoint: { x: 0, y: 0 }, endPoint: { x: 9, y: 9 }, curveControl: { x: 5, y: 0 } } as unknown as BoardElement;
  expect(shiftElement(arrow, by)).toMatchObject({ startPoint: { x: 10, y: -5 }, endPoint: { x: 19, y: 4 }, curveControl: { x: 15, y: -5 } });
  const line = { id: 'd', type: 'drawing', points: [0, 0, 1, 1] } as unknown as DrawingElement;
  expect((shiftElement(line, by) as DrawingElement).points).toEqual([10, -5, 11, -4]);
});
