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
const editProfile = (c: Card, patch: Partial<CoachingProfile>) =>
  c.ui.useUIStore.setState((s) => ({ coachingProfile: { ...s.coachingProfile, ...patch } }));
const flushCard = async (c: Card) => {
  await vi.advanceTimersByTimeAsync(2000);
  await c.sync.reloadSquad();
};
const usePrivate = () => {
  const own = privateSquad();
  world.squads.set(own.id, own);
  world.privateIds.set('u1', own.id);
  return own;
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

describe('D: private team and club squad across cards', () => {
  it('D1: private team in another card does not overwrite the club squad', async () => {
    const club = clubSquad();
    const own = privateSquad();
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);

    const second = await newCard();
    expect(second.ui.useUIStore.getState().coachingProfile.teamName).toBe('Prywatna Drużyna');

    joinClub();
    const first = await newCard();
    expect(first.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');
    api.saveSquad.mockClear();

    await second.auth.applyCloudPreferences({ themeMode: 'light' }, 'u1');
    await second.sync.syncSquad({ userId: 'u1', pro: true });
    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toEqual(club);
    expect(world.squads.get('private-1')).toEqual(own);

    await first.sync.syncSquad({ userId: 'u1', pro: true });
    await second.sync.syncSquad({ userId: 'u1', pro: true });
    await first.sync.syncSquad({ userId: 'u1', pro: true });
    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toEqual(club);
    expect(world.squads.get('private-1')).toEqual(own);
  });

  it('D2: adding a club player survives three refreshes with one and two cards', async () => {
    const club = clubSquad();
    world.squads.set(club.id, club);
    joinClub();
    const first = await newCard();
    const profile = first.ui.useUIStore.getState().coachingProfile;
    first.ui.useUIStore.setState({
      coachingProfile: { ...profile, squad: [...(profile.squad ?? []), player('c3', 'Klub Cezary', 'away')] },
    });
    await vi.advanceTimersByTimeAsync(900);
    await first.sync.syncSquad({ userId: 'u1', pro: true });
    expect(api.saveSquad).toHaveBeenCalled();
    const added = structuredClone(world.squads.get('club-1')!);
    expect(added.players.map((p) => p.name)).toContain('Klub Cezary');

    for (let i = 0; i < 3; i++) await first.sync.syncSquad({ userId: 'u1', pro: true });
    expect(world.squads.get('club-1')).toEqual(added);
    expect(first.ui.useUIStore.getState().coachingProfile).toMatchObject({
      teamName: 'Klub Orzeł',
      staff: [{ id: 'st-club', name: 'Klubowy Trener', role: 'Trener' }],
      positionGroups: [{ id: 'g-club', label: 'Obrońcy', playerIds: ['c1'] }],
    });
    expect(first.ui.useUIStore.getState().coachingProfile.squad?.map((p) => p.name))
      .toEqual(['Klub Ala', 'Klub Bartek', 'Klub Cezary']);

    const second = await newCard();
    for (let i = 0; i < 3; i++) {
      await second.sync.syncSquad({ userId: 'u1', pro: true });
      await first.sync.syncSquad({ userId: 'u1', pro: true });
    }
    expect(world.squads.get('club-1')?.name).toBe('Klub Orzeł');
    expect(world.squads.get('club-1')?.people).toEqual(club.people);
    expect(world.squads.get('club-1')?.groups).toEqual(club.groups);
    expect(world.squads.get('club-1')?.players.map((p) => p.name))
      .toEqual(['Klub Ala', 'Klub Bartek', 'Klub Cezary']);
  });

  it('D3: a theme change in the other card does not put private data into the club', async () => {
    const club = clubSquad();
    const own = privateSquad();
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);
    const second = await newCard();
    joinClub();
    const first = await newCard();
    api.saveSquad.mockClear();

    second.ui.useUIStore.getState().setThemeMode('light');
    await vi.advanceTimersByTimeAsync(700);
    await first.sync.syncSquad({ userId: 'u1', pro: true });

    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toEqual(club);
    const profile = first.ui.useUIStore.getState().coachingProfile;
    expect(profile.teamName).toBe('Klub Orzeł');
    expect(profile.squad?.map((p) => p.name)).toEqual(['Klub Ala', 'Klub Bartek']);
  });

  it('D4: an offline change survives closing the card and goes only to its own squad', async () => {
    const club = clubSquad();
    const own = privateSquad();
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);
    joinClub();
    const first = await newCard();
    api.saveSquad.mockClear();
    const profile = first.ui.useUIStore.getState().coachingProfile;
    first.ui.useUIStore.setState({
      coachingProfile: { ...profile, squad: [...(profile.squad ?? []), player('c4', 'Offline Nowy', 'away')] },
    });
    const record = JSON.parse(localStorage.getItem('tmc-studio-squad') ?? '{}') as { pending?: Record<string, unknown> };
    expect(record.pending?.['club-1']).toBeTruthy();
    expect(api.saveSquad).not.toHaveBeenCalled();
    await first.sync.syncSquad(null);
    cards.splice(cards.indexOf(first), 1);

    const next = await newCard();
    expect(world.squads.get('club-1')?.players.map((p) => p.name))
      .toEqual(['Klub Ala', 'Klub Bartek', 'Offline Nowy']);
    expect(world.squads.get('private-1')).toEqual(own);
    expect(api.saveSquad.mock.calls.every(([id]) => id === 'club-1')).toBe(true);
    expect(next.ui.useUIStore.getState().coachingProfile.squad?.map((p) => p.name))
      .toEqual(['Klub Ala', 'Klub Bartek', 'Offline Nowy']);
  });

  it('D6: the club team is not saved to account settings and does not become private elsewhere', async () => {
    const club = clubSquad();
    world.squads.set(club.id, club);
    joinClub();
    const first = await newCard();
    const profile = first.ui.useUIStore.getState().coachingProfile;
    first.ui.useUIStore.getState().setCoachingProfile({
      ...profile,
      clubName: 'Mój Klub',
      myKit: { primaryColor: '#112233', secondaryColor: '#ffffff', goalkeeperColor: '#00ff00' },
      captionStyle: { fontFamily: 'Inter', fontSize: 14, weight: 700, color: '#ffffff' } as never,
      logoDataUrl: 'data:image/png;base64,abc',
    });
    await vi.advanceTimersByTimeAsync(700);

    const sent = api.updatePreferences.mock.calls.map(([patch]) => patch).filter((p) => p.coachingProfile).pop();
    expect(sent?.coachingProfile.clubName).toBe('Mój Klub');
    expect(sent?.coachingProfile.myKit).toEqual({ primaryColor: '#112233', secondaryColor: '#ffffff', goalkeeperColor: '#00ff00' });
    expect(sent?.coachingProfile.logoDataUrl).toBe('data:image/png;base64,abc');
    expect(sent?.coachingProfile.captionStyle).toBeTruthy();
    expect(sent?.coachingProfile.squad ?? []).toEqual([]);
    expect(sent?.coachingProfile.staff ?? []).toEqual([]);
    expect(sent?.coachingProfile.positionGroups ?? []).toEqual([]);
    expect(sent?.coachingProfile.teamName ?? '').toBe('');
    expect(sent?.coachingProfile.sessionDefaults?.venue ?? '').toBe('');
    expect(sent?.coachingProfile.sessionDefaults?.startTime ?? '').toBe('');
    expect(sent?.coachingProfile.sessionDefaults?.microcycleDay ?? '').toBe('');

    await first.sync.syncSquad(null);
    cards.splice(cards.indexOf(first), 1);
    localStorage.clear();
    world.club = null;
    world.clubRows = [];
    world.squads.clear();
    world.privateIds.clear();
    api.createMySquad.mockClear();
    const fresh = await card();
    cards.push(fresh);
    await start(fresh, { coachingProfile: sent?.coachingProfile });
    expect(api.createMySquad).not.toHaveBeenCalled();
    expect(fresh.ui.useUIStore.getState().coachingProfile.squad ?? []).toEqual([]);
    expect(fresh.ui.useUIStore.getState().coachingProfile.staff ?? []).toEqual([]);
  });

  it('R7: typing a player, staff and group name keeps the last version', async () => {
    usePrivate();
    const c = await newCard();
    for (const name of ['K', 'Ko', 'Kowalski']) {
      const current = c.ui.useUIStore.getState().coachingProfile;
      editProfile(c, { squad: (current.squad ?? []).map((p) => (p.id === 'p1' ? { ...p, name } : p)) });
      await vi.advanceTimersByTimeAsync(100);
    }
    await flushCard(c);
    expect(world.squads.get('private-1')?.players.find((p) => p.id === 'p1')?.name).toBe('Kowalski');

    for (const name of ['T', 'Tr', 'Trener Główny']) {
      const current = c.ui.useUIStore.getState().coachingProfile;
      editProfile(c, { staff: (current.staff ?? []).map((p) => (p.id === 'st-p' ? { ...p, name } : p)) });
      await vi.advanceTimersByTimeAsync(100);
    }
    await flushCard(c);
    expect(world.squads.get('private-1')?.people.find((p) => p.id === 'st-p')?.name).toBe('Trener Główny');

    for (const label of ['O', 'Ob', 'Obrońcy']) {
      const current = c.ui.useUIStore.getState().coachingProfile;
      editProfile(c, { positionGroups: (current.positionGroups ?? []).map((g) => (g.id === 'g-p' ? { ...g, label } : g)) });
      await vi.advanceTimersByTimeAsync(100);
    }
    await flushCard(c);
    expect(world.squads.get('private-1')?.groups.find((g) => g.id === 'g-p')?.label).toBe('Obrońcy');
  });

  it('R8: an edit made while save_squad is running keeps both changes', async () => {
    usePrivate();
    const c = await newCard();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const save = api.saveSquad.getMockImplementation()!;
    api.saveSquad.mockImplementationOnce(async (...args: Parameters<typeof save>) => {
      await gate;
      return save(...args);
    });
    editProfile(c, { teamName: 'Pierwsza' });
    await vi.advanceTimersByTimeAsync(900);
    editProfile(c, { teamName: 'Druga po zapisie' });
    release();
    await vi.advanceTimersByTimeAsync(2000);
    await flushCard(c);
    expect(world.squads.get('private-1')?.name).toBe('Druga po zapisie');
    expect(world.squads.get('private-1')?.version).toBeGreaterThan(2);
  });

  it('R9: a change reverted on the server does not come back from the other card', async () => {
    usePrivate();
    const first = await newCard();
    editProfile(first, { teamName: 'Zmiana Karty 1' });
    await flushCard(first);
    expect(world.squads.get('private-1')?.name).toBe('Zmiana Karty 1');

    const second = await newCard();
    const reverted = structuredClone(world.squads.get('private-1')!);
    reverted.name = 'Prywatna Drużyna';
    reverted.version += 1;
    world.squads.set('private-1', reverted);

    const profile = second.ui.useUIStore.getState().coachingProfile;
    editProfile(second, { squad: [...(profile.squad ?? []), player('p2', 'Nowy z Karty 2')] });
    await flushCard(second);
    expect(world.squads.get('private-1')?.name).toBe('Prywatna Drużyna');
    expect(world.squads.get('private-1')?.players.map((p) => p.name)).toContain('Nowy z Karty 2');

    await flushCard(first);
    expect(world.squads.get('private-1')?.name).toBe('Prywatna Drużyna');
  });

  it('R10: an offline start keeps the change and sends it only to its own squad later', async () => {
    usePrivate();
    const other: CloudSquad = { ...privateSquad(), id: 'private-2', name: 'Inna drużyna' };
    world.squads.set(other.id, other);
    const first = await newCard();
    await first.sync.syncSquad(null);
    cards.splice(cards.indexOf(first), 1);

    const offlineRead = api.getMySquad.getMockImplementation()!;
    api.getMySquad.mockRejectedValue(new Error('offline'));
    const offline = await card();
    cards.push(offline);
    await start(offline);
    editProfile(offline, { teamName: 'Zmiana Offline' });
    await offline.sync.syncSquad(null);
    cards.splice(cards.indexOf(offline), 1);

    api.getMySquad.mockImplementation(offlineRead);
    api.saveSquad.mockClear();
    const online = await newCard();
    expect(world.squads.get('private-1')?.name).toBe('Zmiana Offline');
    expect(world.squads.get('private-2')).toEqual(other);
    expect(api.saveSquad.mock.calls.every(([id]) => id === 'private-1')).toBe(true);
    expect(online.ui.useUIStore.getState().coachingProfile.teamName).toBe('Zmiana Offline');
  });

  it('R11: the same trainer id in a private and a club team never moves data between them', async () => {
    const club = clubSquad();
    const own = privateSquad();
    own.people = [staff('st-shared', 'Wspólny Trener')];
    club.people = [staff('st-shared', 'Wspólny Trener')];
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);

    const second = await newCard();
    joinClub();
    const first = await newCard();
    api.saveSquad.mockClear();
    for (let i = 0; i < 2; i += 1) {
      await second.sync.syncSquad({ userId: 'u1', pro: true });
      await first.sync.syncSquad({ userId: 'u1', pro: true });
    }
    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toEqual(club);
    expect(world.squads.get('private-1')).toEqual(own);
    expect(first.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');
    expect(second.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');
  });

  it('R12: switching from club A to club B sends the change only to A', async () => {
    const a = clubSquad();
    const b: CloudSquad = {
      ...clubSquad(), id: 'club-2', name: 'Klub Żubr', lineupNames: ['Żubr A', 'Żubr B'],
      people: [staff('st-b', 'Trener B')], groups: [group('g-b', 'Atak', ['b1'])],
      defaults: { venue: 'Hala B', startTime: '19:00', microcycleDay: 'D4' },
      players: [row('b1', 'Żubr Adam', 1, 0)],
    };
    world.squads.set(a.id, a);
    world.squads.set(b.id, b);
    joinClub();
    world.clubRows = [
      { id: 'club-1', name: 'Klub Orzeł', organizationId: 'org-1', staff: ['u1'] },
      { id: 'club-2', name: 'Klub Żubr', organizationId: 'org-1', staff: ['u1'] },
    ];
    const c = await newCard();
    expect(c.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');
    editProfile(c, { teamName: 'Zmiana w klubie A' });
    await c.sync.switchSquad('club-2');
    expect(world.squads.get('club-1')?.name).toBe('Zmiana w klubie A');
    expect(world.squads.get('club-2')).toEqual(b);
    expect(c.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Żubr');
  });

  it('H6: offline start shows the remembered club even when the profile is private, and saves only the club edit', async () => {
    const club = clubSquad();
    const own = privateSquad();
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);
    joinClub();
    const first = await newCard();
    await first.sync.syncSquad(null);
    cards.splice(cards.indexOf(first), 1);

    const c = await card();
    cards.push(c);
    c.ui.useUIStore.setState({ coachingProfile: c.data.profileWithSquad(DEFAULT_COACHING_PROFILE, own) });
    const read = api.getMySquad.getMockImplementation()!;
    api.getMySquad.mockRejectedValue(new Error('offline'));
    await start(c);
    api.getMySquad.mockImplementation(read);
    expect(c.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');

    const profile = c.ui.useUIStore.getState().coachingProfile;
    editProfile(c, { squad: [...(profile.squad ?? []), player('c3', 'Klub Edycja', 'away')] });
    await c.sync.syncSquad(null);
    cards.splice(cards.indexOf(c), 1);

    const online = await newCard();
    expect(world.squads.get('club-1')?.name).toBe('Klub Orzeł');
    expect(world.squads.get('club-1')?.players.map((p) => p.name))
      .toEqual(['Klub Ala', 'Klub Bartek', 'Klub Edycja']);
    expect(world.squads.get('private-1')).toEqual(own);
    expect(online.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');
  });

  it('H7: a closed card keeps its added player when the open card renames the team', async () => {
    usePrivate();
    const a = await newCard();
    const b = await newCard();
    const profileA = a.ui.useUIStore.getState().coachingProfile;
    editProfile(a, { squad: [...(profileA.squad ?? []), player('a', 'Zamknięta Karta')] });
    await a.sync.syncSquad(null);
    cards.splice(cards.indexOf(a), 1);

    editProfile(b, { teamName: 'Nazwa Karty B' });
    await flushCard(b);
    expect(world.squads.get('private-1')?.name).toBe('Nazwa Karty B');
    expect(world.squads.get('private-1')?.players.map((p) => p.name).sort())
      .toEqual(['Prywatny Ala', 'Zamknięta Karta']);
    expect(b.ui.useUIStore.getState().coachingProfile.squad?.map((p) => p.name).sort())
      .toEqual(['Prywatny Ala', 'Zamknięta Karta']);
  });

  it('H8: leaving a club keeps an unsent private change and does not move club data into it', async () => {
    const club = clubSquad();
    const own = privateSquad();
    world.squads.set(club.id, club);
    world.squads.set(own.id, own);
    world.privateIds.set('u1', own.id);

    const c = await newCard();
    expect(c.ui.useUIStore.getState().coachingProfile.teamName).toBe('Prywatna Drużyna');
    const profile = c.ui.useUIStore.getState().coachingProfile;
    editProfile(c, { squad: [...(profile.squad ?? []), player('p9', 'Prywatny Niewysłany')] });

    joinClub();
    await c.sync.syncSquad({ userId: 'u1', pro: true });
    expect(c.ui.useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');

    world.club = null;
    world.clubRows = [];
    await c.sync.reloadSquad();
    expect(world.squads.get('private-1')?.name).toBe('Prywatna Drużyna');
    expect(world.squads.get('private-1')?.players.map((p) => p.name)).toContain('Prywatny Niewysłany');
    expect(world.squads.get('club-1')).toEqual(club);
    expect(JSON.stringify(world.squads.get('private-1'))).not.toContain('Klub');
  });


  it('H9 fix: another tab sending my entry clears it from this tab memory', async () => {
    usePrivate();
    const a = await newCard();
    const b = await newCard();
    const profile = a.ui.useUIStore.getState().coachingProfile;
    editProfile(a, { squad: [...(profile.squad ?? []), player('u1', 'Z Karty A')] });
    await b.sync.reloadSquad();
    expect(world.squads.get('private-1')?.players.map((p) => p.id)).toContain('u1');

    const server = structuredClone(world.squads.get('private-1')!);
    server.version += 1;
    server.players = server.players.filter((p) => p.id !== 'u1');
    world.squads.set('private-1', server);
    await a.sync.reloadSquad();
    expect(world.squads.get('private-1')?.players.map((p) => p.id)).not.toContain('u1');
    expect(a.ui.useUIStore.getState().coachingProfile.squad?.map((p) => p.id)).not.toContain('u1');
  });

  it('H9 fix: a pending rename does not bring back a player deleted on the server', async () => {
    usePrivate();
    const a = await newCard();
    const profile = a.ui.useUIStore.getState().coachingProfile;
    editProfile(a, {
      squad: (profile.squad ?? []).map((p) => p.id === 'p1' ? { ...p, name: 'Zmieniony' } : p),
    });
    const server = structuredClone(world.squads.get('private-1')!);
    server.version += 1;
    server.players = server.players.filter((p) => p.id !== 'p1');
    world.squads.set('private-1', server);
    await flushCard(a);
    expect(world.squads.get('private-1')?.players.map((p) => p.id)).not.toContain('p1');
  });

});
