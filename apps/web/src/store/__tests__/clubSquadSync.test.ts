import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_COACHING_PROFILE,
  type CoachingPositionGroup, type CoachingProfile, type StaffPreset, type SquadPlayer,
} from '@tmc/core';
import type { CloudSquad, SquadFields, SquadRow } from '../../lib/squadData';
import type { Club, SquadInfo } from '../../lib/club';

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
  ...api,
}));
vi.mock('../../lib/club', async (original) => ({
  ...(await original<object>()),
  ...api,
}));

const { useUIStore } = await import('../useUIStore');
const { useAuthStore, applyCloudPreferences } = await import('../useAuthStore');
const { useClubStore } = await import('../useClubStore');
const { SQUAD_STORAGE_KEY, syncSquad } = await import('../squadSync');
const { profileWithSquad } = await import('../../lib/squadData');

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
const remember = (userId: string, squad: CloudSquad) =>
  localStorage.setItem(SQUAD_STORAGE_KEY, JSON.stringify({ userId, squad, shown: [1, 2] }));
const joinClub = () => {
  world.club = { id: 'org-1', name: 'Klub', role: 'member', staffOnly: true, active: true, seats: 10, squadLimit: 3, staffLimit: 10 };
  world.clubRows = [{ id: 'club-1', name: 'Klub Orzeł', organizationId: 'org-1', staff: ['u1'] }];
};
const start = async (prefs: unknown, userId = 'u1') => {
  useAuthStore.setState({
    user: { id: userId, email: `${userId}@example.com`, subscription_tier: 'pro' } as never,
    isPro: true,
  });
  await applyCloudPreferences(prefs, userId);
  await vi.dynamicImportSettled();
  await syncSquad({ userId, pro: true });
};

beforeEach(async () => {
  vi.useFakeTimers();
  await syncSquad(null);
  useAuthStore.setState({ user: null, isPro: false });
  useClubStore.getState().clear();
  useClubStore.setState({ picked: null, lineups: null });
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
  useUIStore.setState({ coachingProfile: settings() });
});

describe('club and private team on one device', () => {
  it('A1: private team in account settings never overwrites the remembered club team', async () => {
    const club = clubSquad();
    world.squads.set(club.id, club);
    joinClub();
    remember('u1', club);
    useUIStore.setState({ coachingProfile: profileWithSquad(settings(), club) });
    const privateTeam = settings({
      teamName: 'Prywatna Drużyna', lineupNames: ['Prywatna A', 'Prywatna B'],
      staff: [staff('st-p', 'Prywatny Trener')],
      positionGroups: [group('g-p', 'Pomocnicy', ['p1'])],
      squad: [player('p1', 'Prywatny Ala')],
      sessionDefaults: { ...defaults, venue: 'Prywatne Boisko', startTime: '20:00', microcycleDay: 'D5' },
    });
    const before = structuredClone(club);

    await start({ themeMode: 'dark', coachingProfile: privateTeam });

    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toEqual(before);
    const profile = useUIStore.getState().coachingProfile;
    expect(profile.teamName).toBe('Klub Orzeł');
    expect(profile.squad?.map((p) => p.name)).toEqual(['Klub Ala', 'Klub Bartek']);
    expect(profile.staff?.map((p) => p.name)).toEqual(['Klubowy Trener']);
    expect(profile.positionGroups?.map((p) => p.label)).toEqual(['Obrońcy']);
    expect(profile.sessionDefaults?.venue).toBe('Klubowa Hala');
    expect(profile.sessionDefaults?.startTime).toBe('18:30');
    expect(profile.sessionDefaults?.microcycleDay).toBe('D3');
    // Other account settings still load as before.
    expect(useUIStore.getState().themeMode).toBe('dark');
  });

  it('A2: an older settings copy does not revert newer changes of the private team', async () => {
    const base: CloudSquad = {
      id: 'private-1', version: 1, name: 'Baza', lineupNames: ['A', 'B'], people: [], groups: [],
      defaults: { venue: '', startTime: '', microcycleDay: '' }, players: [row('a', 'Ala')],
    };
    const newer: CloudSquad = {
      ...base, version: 2, name: 'Nowa nazwa', players: [row('a', 'Ala'), row('b', 'Bea', 1, 1)],
    };
    world.squads.set(base.id, newer);
    world.privateIds.set('u1', base.id);
    remember('u1', base);
    useUIStore.setState({ coachingProfile: profileWithSquad(settings(), base) });
    const older = settings({
      teamName: 'Stara kopia', lineupNames: ['Stara A', 'Stara B'],
      staff: [staff('st-old', 'Stary Trener')], squad: [player('old', 'Stary Zawodnik')],
      sessionDefaults: { ...defaults, venue: 'Stare Boisko' },
    });

    await start({ coachingProfile: older });

    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('private-1')).toMatchObject({ name: 'Nowa nazwa', version: 2 });
    expect(world.squads.get('private-1')?.players.map((p) => p.name)).toEqual(['Ala', 'Bea']);
    expect(useUIStore.getState().coachingProfile.teamName).toBe('Nowa nazwa');
    expect(useUIStore.getState().coachingProfile.squad?.map((p) => p.name)).toEqual(['Ala', 'Bea']);
  });

  it('A2: an older settings copy does not revert newer changes of the club team', async () => {
    const base = clubSquad();
    const newer = { ...base, version: 4, name: 'Klub Nowa', players: [...base.players, row('c3', 'Klub Cezary', 1, 2)] };
    world.squads.set(base.id, newer);
    joinClub();
    remember('u1', base);
    useUIStore.setState({ coachingProfile: profileWithSquad(settings(), base) });
    const older = settings({
      teamName: 'Stara kopia', squad: [player('old', 'Stary Zawodnik')],
      sessionDefaults: { ...defaults, venue: 'Stare Boisko' },
    });

    await start({ coachingProfile: older });

    expect(api.saveSquad).not.toHaveBeenCalled();
    expect(world.squads.get('club-1')).toMatchObject({ name: 'Klub Nowa', version: 4 });
    expect(world.squads.get('club-1')?.players.map((p) => p.name)).toEqual(['Klub Ala', 'Klub Bartek', 'Klub Cezary']);
    expect(useUIStore.getState().coachingProfile.teamName).toBe('Klub Nowa');
  });

  it('A3: an offline change on this device still goes to the cloud', async () => {
    const base = clubSquad();
    world.squads.set(base.id, base);
    joinClub();
    await start({ themeMode: 'light' });
    const shown = useUIStore.getState().coachingProfile;
    // A real edit of the coach, made while offline.
    useUIStore.setState({
      coachingProfile: {
        ...shown,
        teamName: 'Klub Lokalny',
        squad: [...(shown.squad ?? []), player('c3', 'Lokalny Nowy', 'away')],
      },
    });
    const older = settings({ teamName: 'Prywatna Drużyna', squad: [player('p1', 'Prywatny Ala')] });

    await start({ coachingProfile: older });

    expect(api.saveSquad).toHaveBeenCalled();
    const saved = world.squads.get('club-1')!;
    expect(saved.name).toBe('Klub Lokalny');
    expect(saved.players.map((p) => p.name)).toEqual(['Klub Ala', 'Klub Bartek', 'Lokalny Nowy']);
    expect(useUIStore.getState().coachingProfile.squad?.map((p) => p.name)).toEqual(['Klub Ala', 'Klub Bartek', 'Lokalny Nowy']);
  });

  it('A4: first sign-in without a squad row still moves the team from settings', async () => {
    const fromSettings = settings({
      teamName: 'Moja Drużyna', lineupNames: ['Moja A', 'Moja B'],
      staff: [staff('st1', 'Trener')], positionGroups: [group('g1', 'Atak', ['p1'])],
      squad: [player('p1', 'Piotr')],
      sessionDefaults: { ...defaults, venue: 'Orlik', startTime: '17:00', microcycleDay: 'D1' },
    });
    useUIStore.setState({ coachingProfile: settings() });

    await start({ coachingProfile: fromSettings });

    expect(api.createMySquad).toHaveBeenCalledTimes(1);
    expect(api.saveSquad).toHaveBeenCalled();
    const saved = world.squads.get(world.privateIds.get('u1') ?? '')!;
    expect(saved.name).toBe('Moja Drużyna');
    expect(saved.players.map((p) => p.name)).toEqual(['Piotr']);
    expect(saved.people.map((p) => p.name)).toEqual(['Trener']);
    expect(saved.groups.map((p) => p.label)).toEqual(['Atak']);
    expect(saved.defaults).toEqual({ venue: 'Orlik', startTime: '17:00', microcycleDay: 'D1' });
  });

  it('reverse: after leaving a club its team does not become the private team', async () => {
    const club = clubSquad();
    world.squads.set(club.id, club);
    joinClub();
    useUIStore.setState({ coachingProfile: settings() });

    await start({ themeMode: 'light' });
    expect(useUIStore.getState().coachingProfile.teamName).toBe('Klub Orzeł');

    // The coach is removed from the club and has no own row in squads yet.
    world.club = null;
    world.clubRows = [];
    await syncSquad({ userId: 'u1', pro: true });

    expect(api.createMySquad).not.toHaveBeenCalled();
    expect(world.privateIds.has('u1')).toBe(false);
    expect(useUIStore.getState().coachingProfile.squad ?? []).toEqual([]);
    expect(useUIStore.getState().coachingProfile.teamName ?? '').not.toBe('Klub Orzeł');
    expect(useUIStore.getState().coachingProfile.staff ?? []).toEqual([]);
  });

  it('reverse: also with a club squad remembered by an older version of the app', async () => {
    const club = clubSquad();
    joinClub();
    world.club = null;
    world.clubRows = [];
    remember('u1', club);
    useUIStore.setState({ coachingProfile: profileWithSquad(settings({ clubName: 'Mój Klub' }), club) });

    await start({ themeMode: 'light' });

    expect(api.createMySquad).not.toHaveBeenCalled();
    expect(world.privateIds.has('u1')).toBe(false);
    expect(useUIStore.getState().coachingProfile.squad ?? []).toEqual([]);
    expect(useUIStore.getState().coachingProfile.teamName ?? '').not.toBe('Klub Orzeł');
    expect(useUIStore.getState().coachingProfile.clubName).toBe('Mój Klub');
  });
});
