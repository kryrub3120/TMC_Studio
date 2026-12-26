import { createDocument } from '@tmc/core';
import { describe, expect, it } from 'vitest';
import type { Show } from '../stage/ShowRenderer';
import { sharedBoard, sharedShow } from './sharedAnimations';

const document = createDocument('Test');
const player = { id: 'p1', type: 'player', team: 'home', number: 7, label: 'Kowalski', showLabel: true, position: { x: 10, y: 20 } };
const show = {
  steps: [{ elements: [player], title: 'Press', secretNotes: 'no' }],
  pitchConfig: document.pitchConfig,
  pitchSettings: document.pitchSettings,
  teamSettings: { home: { name: 'KS Sekret', primaryColor: '#111111' }, away: { name: 'Away', primaryColor: '#222222' } },
  autoFacing: false,
  stepDuration: 1,
  mark: true,
  squad: [{ name: 'Nowak' }],
} as unknown as Show;

describe('sharedShow', () => {
  it('sends only what is seen', () => {
    const sent = JSON.stringify(sharedShow(show, false));
    expect(sent).not.toMatch(/Kowalski|Nowak|Sekret|secretNotes/);
    expect(sent).toContain('#111111');
  });

  it('keeps player names only when asked', () => {
    expect(JSON.stringify(sharedShow(show, true))).toContain('Kowalski');
  });

  it('turns a copy into a board, and refuses a broken one', () => {
    const copy = sharedShow(show, false);
    expect(sharedBoard('Kopia', copy)?.steps[0].elements).toHaveLength(1);
    expect(sharedBoard('Kopia', { ...copy, steps: [] })).toBeNull();
    expect(sharedBoard('Kopia', {} as never)).toBeNull();
  });
});
