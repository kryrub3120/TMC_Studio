import { describe, expect, it } from 'vitest';
import { createDocument, type BoardDocument, type BoardElement } from '@tmc/core';
import { libraryCode, NO_OPTIONS, sessionCopy, type SessionSource } from './sharedSessions';

const player = { id: 'p1', type: 'player', team: 'home', number: 7, label: 'Kowalski', showLabel: true, position: { x: 100, y: 100 } } as unknown as BoardElement;
const board = (): BoardDocument => {
  const document = createDocument('Rondo');
  document.steps[0].elements = [player];
  return document;
};
const source = (): SessionSource => ({
  date: '2027-01-04', time: '18:00', venue: 'Boisko 2', stepDuration: 1000,
  items: [
    { name: 'Own', minutes: 20, note: 'Tight space', projectId: 'a', board: board() },
    { name: 'R-001 Rondo', minutes: 10, projectId: 'content:R-001', board: board(), code: 'R-001' },
  ],
});
const pages = { 'R-001': { url: 'https://rondopedia.com/pl/ronda/x', site: 'Rondopedia' } };

describe('the public copy of a session', () => {
  it('carries no names, notes, time or place unless chosen', () => {
    const copy = sessionCopy(source(), NO_OPTIONS, pages);
    const text = JSON.stringify(copy);
    for (const secret of ['Kowalski', 'Tight space', '18:00', 'Boisko 2']) expect(text).not.toContain(secret);
    expect(copy.minutes).toBe(30);
    expect(copy.items[0].show?.steps[0].elements).toHaveLength(1);
  });

  it('adds what is turned on', () => {
    const copy = sessionCopy(source(), { place: true, notes: true, names: true }, pages);
    expect(copy).toMatchObject({ time: '18:00', place: 'Boisko 2' });
    expect(copy.items[0].note).toBe('Tight space');
    expect(JSON.stringify(copy.items[0].show)).toContain('Kowalski');
  });

  it('gives a library drill a button and never its drawing, also when its page is unknown', () => {
    expect(sessionCopy(source(), NO_OPTIONS, pages).items[1]).toEqual({
      name: 'R-001 Rondo', minutes: 10, library: { code: 'R-001', ...pages['R-001'] },
    });
    expect(sessionCopy(source(), NO_OPTIONS, { 'R-001': null }).items[1].show).toBeUndefined();
    const own = board();
    own.exerciseDetails = { sourceDrillCode: 'T-002' } as BoardDocument['exerciseDetails'];
    expect(libraryCode('a', board(), own)).toBe('T-002');
    expect(libraryCode('content:block-2', board())).toBeUndefined();
    expect(libraryCode('content:D-003')).toBe('D-003');
  });

  it('notices a change, and only a change', () => {
    const first = sessionCopy(source(), NO_OPTIONS, pages);
    expect(sessionCopy(source(), NO_OPTIONS, pages).stamp).toBe(first.stamp);
    const changed = source();
    changed.items[0].minutes = 25;
    expect(sessionCopy(changed, NO_OPTIONS, pages).stamp).not.toBe(first.stamp);
  });
});
