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
describe('review', () => {
  it('R1 typing a name: last text wins', async () => { own(); const c = await newCard();
    for (const t of ['N', 'No', 'Nowa']) { edit(c, { teamName: t }); await vi.advanceTimersByTimeAsync(100); }
    await flush(c); expect(world.squads.get('private-1')!.name).toBe('Nowa'); });
  it('R2 player added and removed before sending stays removed', async () => { own(); const c = await newCard();
    const was = ui(c).getState().coachingProfile.squad!;
    edit(c, { squad: [...was, player('x', 'Pomylka')] }); edit(c, { squad: was });
    await flush(c); expect(world.squads.get('private-1')!.players.map((p) => p.name)).toEqual(['Prywatny Ala']); });
  it('R3 edit while a reload is reading', async () => { own(); const c = await newCard();
    const p = c.sync.syncSquad({ userId: 'u1', pro: true }); edit(c, { teamName: 'W trakcie' }); await p;
    await flush(c); expect(world.squads.get('private-1')!.name).toBe('W trakcie'); });
  it('R4 edit after a failed reload (offline)', async () => { own(); const c = await newCard();
    const read = api.getMySquad.getMockImplementation()!; api.getMySquad.mockRejectedValue(new Error('offline'));
    await c.sync.syncSquad({ userId: 'u1', pro: true }); edit(c, { teamName: 'Offline' }); await vi.advanceTimersByTimeAsync(2000);
    api.getMySquad.mockImplementation(read); await c.sync.syncSquad({ userId: 'u1', pro: true });
    await flush(c); expect(world.squads.get('private-1')!.name).toBe('Offline'); });
  it('R5 stale copy of the same club squad does not remove a player', async () => { const cl = clubSquad(); world.squads.set(cl.id, cl); joinClub();
    const c = await newCard(); const stale = structuredClone(ui(c).getState().coachingProfile);
    edit(c, { squad: [...stale.squad!, player('c9', 'Nowy')] }); await flush(c);
    expect(world.squads.get('club-1')!.players).toHaveLength(3);
    const n = await card(); cards.push(n); n.ui.useUIStore.setState({ coachingProfile: stale }); await start(n);
    expect(world.squads.get('club-1')!.players).toHaveLength(3); });
  it('R6 guest player reaches the account squad', async () => { own(); const c = await newCard();
    c.auth.useAuthStore.setState({ user: null }); await vi.dynamicImportSettled(); await c.sync.syncSquad(null);
    edit(c, { squad: [player('g', 'Gosc')] }); await start(c); await flush(c);
    expect(world.squads.get('private-1')!.players.map((p) => p.name)).toContain('Gosc'); });
});
