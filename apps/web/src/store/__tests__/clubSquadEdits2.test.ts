import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_COACHING_PROFILE,
  type CoachingPositionGroup, type CoachingProfile, type StaffPreset, type SquadPlayer,
} from '@tmc/core';
import type { CloudSquad, SquadFields, SquadRow } from '../../lib/squadData';
import type { Club, SquadInfo } from '../../lib/club';

// Each tab loads the whole app again, which is slow on the CI machine.
vi.setConfig({ testTimeout: 30_000 });

const api = vi.hoisted(() => ({
  getMySquad: vi.fn(),
  createMySquad: vi.fn(),
  saveSquad: vi.fn(),
  getPreferences: vi.fn(),
  updatePreferences: vi.fn(),
  getMyClub: vi.fn(),
  getSquads: vi.fn(),
  getClubPeople: vi.fn(),
  getProposals: vi.fn(),
}));

vi.mock('../../lib/supabase', async (original) => ({
  ...(await original<object>()),
  isSupabaseEnabled: () => true,
  ...api,
}));
vi.mock('../../lib/club', async (original) => ({
  ...(await original<object>()),
  ...api,
}));

type Card = {
  ui: typeof import('../useUIStore');
  auth: typeof import('../useAuthStore');
  club: typeof import('../useClubStore');
  sync: typeof import('../squadSync');
  data: typeof import('../../lib/squadData');
};

async function card(): Promise<Card> {
  vi.resetModules();
  const [ui, auth, club, sync, data] = await Promise.all([
    import('../useUIStore'),
    import('../useAuthStore'),
    import('../useClubStore'),
    import('../squadSync'),
    import('../../lib/squadData'),
  ]);
  return { ui, auth, club, sync, data };
}

const cards: Card[] = [];

const world = {
  squads: new Map<string, CloudSquad>(),
  privateIds: new Map<string, string>(),
  club: null as Club | null,
  clubRows: [] as SquadInfo[],
  nextId: 1,
};

const player = (id: string, name: string, team: SquadPlayer['team'] = 'home'): SquadPlayer => ({ id, name, number: 7, team });
const row = (id: string, name: string, lineup = 1, position = 0): SquadRow =>
  ({ id, lineup, position, number: 7, name, goalkeeper: false });
const staff = (id: string, name: string): StaffPreset => ({ id, name, role: 'Trener' });
const group = (id: string, label: string, playerIds: string[]): CoachingPositionGroup => ({ id, label, playerIds });
const defaults = { dateOffsetDays: 1, nameTemplate: '', venue: '', startTime: '', microcycleDay: '' };
const settings = (patch: Partial<CoachingProfile> = {}): CoachingProfile => ({
  ...DEFAULT_COACHING_PROFILE,
  staff: [],
  squad: [],
  positionGroups: [],
  sessionDefaults: { ...defaults },
  ...patch,
});
const clubSquad = (): CloudSquad => ({
  id: 'club-1', version: 3, name: 'Klub Orzeł', lineupNames: ['Orzeł A', 'Orzeł B'],
  people: [staff('st-club', 'Klubowy Trener')],
  groups: [group('g-club', 'Obrońcy', ['c1'])],
  defaults: { venue: 'Klubowa Hala', startTime: '18:30', microcycleDay: 'D3' },
  players: [row('c1', 'Klub Ala', 1, 0), row('c2', 'Klub Bartek', 1, 1)],
});
const privateSquad = (): CloudSquad => ({
  id: 'private-1', version: 2, name: 'Prywatna Drużyna', lineupNames: ['Prywatna A', 'Prywatna B'],
  people: [staff('st-p', 'Prywatny Trener')],
  groups: [group('g-p', 'Pomocnicy', ['p1'])],
  defaults: { venue: 'Prywatne Boisko', startTime: '20:00', microcycleDay: 'D5' },
  players: [row('p1', 'Prywatny Ala', 1, 0)],
});
const joinClub = () => {
  world.club = { id: 'org-1', name: 'Klub', role: 'member', staffOnly: true, active: true, seats: 10, squadLimit: 3, staffLimit: 10 };
  world.clubRows = [{ id: 'club-1', name: 'Klub Orzeł', organizationId: 'org-1', staff: ['u1'] }];
};

const start = async (c: Card, prefs: unknown = {}, userId = 'u1') => {
  c.auth.useAuthStore.setState({
    user: { id: userId, email: `${userId}@example.com`, subscription_tier: 'pro' } as never,
    isPro: true,
  });
  await c.auth.applyCloudPreferences(prefs, userId);
  await vi.dynamicImportSettled();
  await c.sync.syncSquad({ userId, pro: true });
};

const newCard = async (prefs: unknown = {}) => {
  const c = await card();
  cards.push(c);
  await start(c, prefs);
  return c;
};

beforeEach(async () => {
  vi.useFakeTimers();
  for (const c of cards.splice(0)) await c.sync.syncSquad(null);
  localStorage.clear();
  world.squads.clear();
  world.privateIds.clear();
  world.club = null;
  world.clubRows = [];
  world.nextId = 1;
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getMySquad.mockImplementation(async (userId: string, squadId?: string) => {
    const id = squadId ?? world.privateIds.get(userId);
    const squad = id ? world.squads.get(id) : undefined;
    return squad ? structuredClone(squad) : null;
  });
  api.createMySquad.mockImplementation(async (userId: string, fields: SquadFields) => {
    const id = `private-${userId}-${world.nextId++}`;
    const created: CloudSquad = { ...structuredClone(fields), id, version: 1, players: [] };
    world.squads.set(id, created);
    world.privateIds.set(userId, id);
    return structuredClone(created);
  });
  api.saveSquad.mockImplementation(async (id: string, version: number, fields: SquadFields, players: SquadRow[]) => {
    const previous = world.squads.get(id);
    if (!previous || previous.version !== version) return null;
    const next: CloudSquad = {
      ...structuredClone(previous), ...structuredClone(fields), players: structuredClone(players), version: version + 1,
    };
    world.squads.set(id, next);
    return next.version;
  });
  api.getPreferences.mockResolvedValue({});
  api.updatePreferences.mockResolvedValue(undefined);
  api.getMyClub.mockImplementation(async () => world.club);
  api.getSquads.mockImplementation(async () => world.clubRows);
  api.getClubPeople.mockResolvedValue({});
  api.getProposals.mockResolvedValue([]);
});

afterEach(async () => {
  for (const c of cards.splice(0)) await c.sync.syncSquad(null);
});

const ui = (c: Card) => c.ui.useUIStore;
const edit = (c: Card, patch: Partial<CoachingProfile>) => ui(c).setState((s) => ({ coachingProfile: { ...s.coachingProfile, ...patch } }));
const own = () => { const p = privateSquad(); world.squads.set(p.id, p); world.privateIds.set('u1', p.id); return p; };
const flush = async (c: Card) => { await vi.advanceTimersByTimeAsync(2000); await c.sync.reloadSquad(); };
const names2 = (id: string) => world.squads.get(id)!.players.map((p) => p.name).sort();
describe('review 2', () => {
  it('H1 edit right after start, private profile left by another tab, club record', async () => { own(); const priv = await newCard();
    const stale = structuredClone(ui(priv).getState().coachingProfile);
    const cl = clubSquad(); world.squads.set(cl.id, cl); joinClub(); await newCard();
    const c = await card(); cards.push(c); ui(c).setState({ coachingProfile: stale });
    const p = c.sync.syncSquad({ userId: 'u1', pro: true });
    edit(c, { sessionDefaults: { ...ui(c).getState().coachingProfile.sessionDefaults!, venue: 'Nowe' } }); await p; await flush(c);
    const s = JSON.stringify(world.squads.get('club-1')); expect(s).not.toContain('Prywat'); expect(names2('club-1')).toEqual(['Klub Ala', 'Klub Bartek']); });
  it('H2 edit while settings and team are read again (tab focus)', async () => { own(); const c = await newCard();
    await c.auth.applyCloudPreferences({ coachingProfile: settings({ clubName: 'K' }) }, 'u1');
    const p = c.sync.syncSquad({ userId: 'u1', pro: true }); edit(c, { teamName: 'W trakcie' }); await p; await flush(c);
    expect(world.squads.get('private-1')!.name).toBe('W trakcie'); });
  it('H3 two tabs add a player each, then the first edits again', async () => { own(); const a = await newCard(); const b = await newCard();
    edit(b, { squad: [...ui(b).getState().coachingProfile.squad!, player('b', 'Z karty B')] });
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Z karty A')] });
    await vi.advanceTimersByTimeAsync(2000); await a.sync.syncSquad({ userId: 'u1', pro: true }).then(() => {});
    expect(names2('private-1')).toEqual(['Prywatny Ala', 'Z karty A', 'Z karty B']); });
  it('H4 same, without a reload between the two edits of the first tab', async () => { own(); const a = await newCard(); const b = await newCard();
    edit(b, { squad: [...ui(b).getState().coachingProfile.squad!, player('b', 'Z karty B')] });
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Z karty A')] });
    await vi.advanceTimersByTimeAsync(2000); edit(a, { teamName: 'Druga zmiana' }); await vi.advanceTimersByTimeAsync(2000);
    expect(names2('private-1')).toEqual(['Prywatny Ala', 'Z karty A', 'Z karty B']); });
  it('H5 edit during a save that meets another coach\'s change', async () => { own(); const a = await newCard();
    const s = world.squads.get('private-1')!; world.squads.set('private-1', { ...s, version: 9, players: [...s.players, row('t', 'Trenera 2', 1, 5)] });
    const save = api.saveSquad.getMockImplementation()!; let first = true;
    api.saveSquad.mockImplementation(async (...x: unknown[]) => { if (first) { first = false; edit(a, { teamName: 'Nowsza' }); } return save(...x as []); });
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Moj')] });
    await vi.advanceTimersByTimeAsync(3000); await flush(a);
    expect(names2('private-1')).toEqual(['Moj', 'Prywatny Ala', 'Trenera 2']); expect(world.squads.get('private-1')!.name).toBe('Nowsza'); });
});
describe('review 3', () => {
  it('I1 a save that failed during a reload does not later drop the other coach\'s player', async () => { own(); const a = await newCard();
    const save = api.saveSquad.getMockImplementation()!;
    api.saveSquad.mockRejectedValue(new Error('offline'));
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Moj')] });
    await vi.advanceTimersByTimeAsync(300);
    const s = world.squads.get('private-1')!; world.squads.set('private-1', { ...s, version: 9, players: [...s.players, row('t', 'Trenera 2', 1, 5)] });
    await a.sync.reloadSquad();
    api.saveSquad.mockImplementation(save); await vi.advanceTimersByTimeAsync(3000); await flush(a);
    expect(world.squads.get('private-1')!.players.map((p) => p.name).sort()).toEqual(['Moj', 'Prywatny Ala', 'Trenera 2']); });
  it('I2 a player added and removed again while the first save is on its way stays removed', async () => { own(); const a = await newCard();
    const before = ui(a).getState().coachingProfile.squad!;
    const save = api.saveSquad.getMockImplementation()!;
    api.saveSquad.mockImplementationOnce(async (...args: unknown[]) => { edit(a, { squad: before }); return save(...args); });
    edit(a, { squad: [...before, player('a', 'Pomylka')] });
    await flush(a); await flush(a);
    expect(names2('private-1')).toEqual(['Prywatny Ala']); });
  it('I3 a player one tab could not send yet, removed in the other tab, stays removed', async () => { own(); const b = await newCard(); const a = await newCard();
    const save = api.saveSquad.getMockImplementation()!;
    api.saveSquad.mockRejectedValue(new Error('offline'));
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Z karty A')] });
    await vi.advanceTimersByTimeAsync(1000); await b.sync.reloadSquad();
    expect(ui(b).getState().coachingProfile.squad!.map((p) => p.id)).toContain('a');
    edit(b, { squad: ui(b).getState().coachingProfile.squad!.filter((p) => p.id !== 'a') });
    api.saveSquad.mockImplementation(save);
    await flush(b); await flush(a); await flush(b);
    expect(names2('private-1')).toEqual(['Prywatny Ala']); });
  it('I4 a player the other tab has sent for this one can be removed here', async () => { own(); const a = await newCard(); const b = await newCard();
    const save = api.saveSquad.getMockImplementation()!;
    api.saveSquad.mockRejectedValue(new Error('offline'));
    edit(a, { squad: [...ui(a).getState().coachingProfile.squad!, player('a', 'Z karty A')] });
    await vi.advanceTimersByTimeAsync(1000);
    api.saveSquad.mockImplementation(save); await b.sync.reloadSquad();
    expect(names2('private-1')).toEqual(['Prywatny Ala', 'Z karty A']);
    edit(a, { squad: ui(a).getState().coachingProfile.squad!.filter((p) => p.id !== 'a') });
    await flush(a);
    expect(names2('private-1')).toEqual(['Prywatny Ala']); });
});
