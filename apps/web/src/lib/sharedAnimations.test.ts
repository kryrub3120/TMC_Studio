import { createDocument } from '@tmc/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Show } from '../stage/ShowRenderer';
import { listSharedAnimations, revokeSharedAnimation, shareAnimation, sharedBoard, sharedShow, type NewShare } from './sharedAnimations';

const cloud = vi.hoisted(() => ({ dev: true, from: vi.fn() }));
vi.mock('./devCloud', () => ({ isDevCloudActive: () => cloud.dev }));
vi.mock('./supabase', () => ({ supabase: { from: cloud.from } }));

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

  it('keeps the own time of a step, in the link and in the board made of it', () => {
    const timed = { ...show, steps: [show.steps[0], { ...show.steps[0], moveSeconds: 3 }] } as Show;
    const copy = sharedShow(timed, false);
    expect(copy.steps.map((step) => step.moveSeconds)).toEqual([undefined, 3]);
    expect(sharedBoard('Kopia', copy)?.steps[1].moveSeconds).toBe(3);
  });

  it('turns a copy into a board, and refuses a broken one', () => {
    const copy = sharedShow(show, false);
    expect(sharedBoard('Kopia', copy)?.steps[0].elements).toHaveLength(1);
    expect(sharedBoard('Kopia', { ...copy, steps: [] })).toBeNull();
    expect(sharedBoard('Kopia', {} as never)).toBeNull();
  });
});

describe('the list of own links', () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    cloud.dev = true;
    stored.clear();
    vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem: (key: string, value: string) => stored.set(key, value) });
  });

  const share = (sourceKey: string): NewShare => ({ sourceKey, projectId: null, title: sourceKey, view: 'flat', preview: null, show: sharedShow(show, false) });

  it('holds working links only', async () => {
    const first = await shareAnimation(share('a'));
    await shareAnimation(share('b'));
    await revokeSharedAnimation(first);
    expect((await listSharedAnimations()).map((link) => link.title)).toEqual(['b']);
  });

  it('asks the server for working links, without the copy or the picture', async () => {
    cloud.dev = false;
    const order = vi.fn().mockResolvedValue({ data: [{ id: 'i', title: 'T', view: '25d', project_id: 'p', created_at: 'c', updated_at: 'u' }], error: null });
    const is = vi.fn(() => ({ order }));
    const select = vi.fn((_columns: string) => ({ is }));
    cloud.from.mockReturnValue({ select });
    expect(await listSharedAnimations()).toEqual([{ id: 'i', title: 'T', view: '25d', projectId: 'p', createdAt: 'c', updatedAt: 'u' }]);
    expect(cloud.from).toHaveBeenCalledWith('shared_animations');
    expect(select.mock.calls[0][0]).not.toMatch(/payload|preview|\*/);
    expect(is).toHaveBeenCalledWith('revoked_at', null);
  });
});
