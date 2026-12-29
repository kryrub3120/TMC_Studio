import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  isSupabaseEnabled: () => true,
  ...api,
}));
vi.mock('../../lib/club', async (original) => ({
  ...(await original<object>()),
  ...api,
}));
vi.mock('../../lib/logger', () => ({
  logger: { warn: () => {}, error: () => {}, debug: () => {}, info: () => {} },
}));

type Card = {
  ui: typeof import('../useUIStore');
  auth: typeof import('../useAuthStore');
  club: typeof import('../useClubStore');
  sync: typeof import('../squadSync');
};

async function card(): Promise<Card> {
  vi.resetModules();
  const [ui, auth, club, sync] = await Promise.all([
    import('../useUIStore'),
    import('../useAuthStore'),
    import('../useClubStore'),
    import('../squadSync'),
  ]);
  return { ui, auth, club, sync };
}

const cards: Card[] = [];
const world = {
  squads: new Map<string, CloudSquad>(),
  privateIds: new Map<string, string>(),
  club: null as Club | null,
  clubRows: [] as SquadInfo[],
  nextId: 1,
  offline: false,
  savesFail: false,
  duringSave: null as (() => void) | null,
};

const player = (id: string, name: string, team: SquadPlayer['team'] = 'home'): SquadPlayer => ({ id, name, number: 7, team });
const row = (id: string, name: string, lineup = 1, position = 0): SquadRow =>
  ({ id, lineup, position, number: 7, name, goalkeeper: false });
const staff = (id: string, name: string): StaffPreset => ({ id, name, role: 'Trener' });
const group = (id: string, label: string, playerIds: string[]): CoachingPositionGroup => ({ id, label, playerIds });
const defaults = { dateOffsetDays: 1, nameTemplate: '', venue: '', startTime: '', microcycleDay: '' };
const profile = (patch: Partial<CoachingProfile> = {}): CoachingProfile => ({
  ...DEFAULT_COACHING_PROFILE, staff: [], squad: [], positionGroups: [], sessionDefaults: { ...defaults }, ...patch,
});
const clubSquad = (): CloudSquad => ({
  id: 'club-1', version: 3, name: 'Klub Orzeł', lineupNames: ['Orzeł A', 'Orzeł B'],
  people: [staff('st-shared', 'Klubowy Trener')],
  groups: [group('g-club', 'Obrońcy', ['c1'])],
  defaults: { venue: 'Klubowa Hala', startTime: '18:30', microcycleDay: 'D3' },
  players: [row('c1', 'Klub Ala', 1, 0), row('c2', 'Klub Bartek', 1, 1)],
});
const privateSquad = (): CloudSquad => ({
  id: 'private-1', version: 2, name: 'Prywatna Drużyna', lineupNames: ['Prywatna A', 'Prywatna B'],
  people: [staff('st-shared', 'Prywatny Trener')],
  groups: [group('g-private', 'Pomocnicy', ['p1'])],
  defaults: { venue: 'Prywatne Boisko', startTime: '20:00', microcycleDay: 'D5' },
  players: [row('p1', 'Prywatny Ala', 1, 0)],
});
const joinClub = () => {
  world.club = { id: 'org-1', name: 'Klub', role: 'member', staffOnly: true, active: true, seats: 10, squadLimit: 3, staffLimit: 10 };
  world.clubRows = [{ id: 'club-1', name: 'Klub Orzeł', organizationId: 'org-1', staff: ['u1'] }];
};

const start = async (c: Card) => {
  c.auth.useAuthStore.setState({
    user: { id: 'u1', email: 'u1@example.com', subscription_tier: 'pro' } as never,
    isPro: true,
  });
  await c.auth.applyCloudPreferences({ themeMode: 'light' }, 'u1');
  await vi.dynamicImportSettled();
  await c.sync.syncSquad({ userId: 'u1', pro: true });
};
const newCard = async () => {
  const c = await card();
  cards.push(c);
  await start(c);
  return c;
};
const edit = (c: Card, patch: Partial<CoachingProfile>) =>
  c.ui.useUIStore.setState((s) => ({ coachingProfile: { ...s.coachingProfile, ...patch } }));

const PRNG = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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
  world.offline = false;
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getMySquad.mockImplementation(async (userId: string, squadId?: string) => {
    if (world.offline) throw new Error('offline');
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
    if (world.offline) throw new Error('offline');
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

describe('H9 random', () => {
  // In parts: one run of all 300 seeds takes up to half a minute on the CI machine.
  it.each([1, 76, 151, 226])('two cards and another coach keep both teams clean and consistent, 75 seeds from %i', async (first) => {
    for (let seed = first; seed < first + 75; seed++) {
      const rnd = PRNG(seed);
      const steps: string[] = [];
      try {
        // Fresh world for this seed.
        for (const c of cards.splice(0)) await c.sync.syncSquad(null);
        localStorage.clear();
        world.squads.clear();
        world.privateIds.clear();
        world.club = null;
        world.clubRows = [];
        world.offline = false;
        world.savesFail = false;
        world.duringSave = null;
        Object.values(api).forEach((mock) => mock.mockReset());
        api.getMySquad.mockImplementation(async (userId: string, squadId?: string) => {
          if (world.offline) throw new Error('offline');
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
          if (world.offline || world.savesFail) throw new Error('offline');
          const during = world.duringSave;
          world.duringSave = null;
          during?.();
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

        const club = clubSquad();
        const own = privateSquad();
        world.squads.set(club.id, club);
        world.squads.set(own.id, own);
        world.privateIds.set('u1', own.id);
        const inClub = seed % 2 === 0;
        if (inClub) joinClub();
        const active = inClub ? club.id : own.id;
        const other = inClub ? own.id : club.id;
        const otherBefore = structuredClone(structuredClone(world.squads.get(other)!));

        const a = await newCard();
        const b = await newCard();
        const added = new Set<string>();
        const deleted = new Set<string>();
        const editedAfterDelete = new Set<string>();

        const cardProfile = (c: Card) => c.ui.useUIStore.getState().coachingProfile;
        const choosePlayer = (c: Card) => {
          const sq = cardProfile(c).squad ?? [];
          return sq.length ? sq[Math.floor(rnd() * sq.length)]! : null;
        };
        const mutateServer = (fn: (squad: CloudSquad) => void) => {
          const current = world.squads.get(active);
          if (!current) return;
          const next = structuredClone(current);
          fn(next);
          next.version += 1;
          world.squads.set(active, next);
        };

        for (let step = 0; step < 24; step++) {
          const op = Math.floor(rnd() * 12);
          const target = rnd() < 0.5 ? a : b;
          if (op === 0 || op === 1) {
            const id = `u-${seed}-${step}`;
            const sq = cardProfile(target).squad ?? [];
            edit(target, { squad: [...sq, player(id, `Gracz ${step}`)] });
            added.add(id);
            steps.push(`add ${id} @${target === a ? 'A' : 'B'}`);
          } else if (op === 2) {
            const victim = choosePlayer(target);
            if (victim) {
              edit(target, { squad: (cardProfile(target).squad ?? []).filter((p) => p.id !== victim.id) });
              deleted.add(victim.id);
              steps.push(`remove ${victim.id} @${target === a ? 'A' : 'B'}`);
            }
          } else if (op === 3) {
            const victim = choosePlayer(target);
            if (victim) {
              edit(target, {
                squad: (cardProfile(target).squad ?? []).map((p) => p.id === victim.id ? { ...p, name: `${p.name}x` } : p),
              });
              if (deleted.has(victim.id)) editedAfterDelete.add(victim.id);
              steps.push(`rename ${victim.id} @${target === a ? 'A' : 'B'}`);
            }
          } else if (op === 4) {
            edit(target, { teamName: `Nazwa ${seed}-${step}` });
            steps.push(`teamName ${seed}-${step} @${target === a ? 'A' : 'B'}`);
          } else if (op === 5) {
            await target.sync.reloadSquad();
            steps.push(`refresh @${target === a ? 'A' : 'B'}`);
          } else if (op === 6) {
            await target.auth.applyCloudPreferences({ coachingProfile: profile({ clubName: `Klub ${step}` }) }, 'u1');
            await vi.dynamicImportSettled();
            steps.push(`settings @${target === a ? 'A' : 'B'}`);
          } else if (op === 7) {
            world.offline = !world.offline;
            steps.push(world.offline ? 'offline' : 'online');
          } else if (op === 10) {
            // Reading works, saving does not.
            world.savesFail = !world.savesFail;
            steps.push(world.savesFail ? 'saves fail' : 'saves work');
          } else if (op === 11) {
            const id = `s-${seed}-${step}`;
            const where = target === a ? 'A' : 'B';
            world.duringSave = () => {
              edit(target, { squad: [...(cardProfile(target).squad ?? []), player(id, `W trakcie ${step}`)] });
              added.add(id);
              steps.push(`add ${id} during a save @${where}`);
            };
          } else if (op === 8) {
            // Another coach changes the active squad on the server.
            if (rnd() < 0.5) {
              const id = `t-${seed}-${step}`;
              mutateServer((sq) => {
                sq.players.push({ id, lineup: 1, position: sq.players.length, number: 7, name: `Trener2 ${step}`, goalkeeper: false });
              });
              added.add(id);
              steps.push(`coach add ${id}`);
            } else {
              const current = world.squads.get(active);
              const victim = current?.players[Math.floor(rnd() * current.players.length)];
              if (victim) {
                mutateServer((sq) => { sq.players = sq.players.filter((p) => p.id !== victim.id); });
                deleted.add(victim.id);
                steps.push(`coach remove ${victim.id}`);
              }
            }
          } else {
            const victim = choosePlayer(target);
            if (victim) {
              edit(target, { squad: (cardProfile(target).squad ?? []).map((p) => p.id === victim.id ? { ...p, name: `${p.name}y` } : p) });
              if (deleted.has(victim.id)) editedAfterDelete.add(victim.id);
              steps.push(`rename2 ${victim.id} @${target === a ? 'A' : 'B'}`);
            }
          }
          if (rnd() < 0.35) {
            await vi.advanceTimersByTimeAsync(1000);
          }
        }

        world.offline = false;
        world.savesFail = false;
        world.duringSave = null;
        for (let i = 0; i < 3; i++) {
          await vi.advanceTimersByTimeAsync(3000);
          await a.sync.reloadSquad();
          await b.sync.reloadSquad();
          await vi.advanceTimersByTimeAsync(3000);
        }

        const server = world.squads.get(active)!;
        const serverIds = new Set(server.players.map((p) => p.id));
        const serverText = JSON.stringify(server);
        expect(world.squads.get(other), `seed ${seed}\n${steps.join('\n')}`).toEqual(otherBefore);
        expect(server.players.some((p) => inClub ? p.id.startsWith('p') : p.id.startsWith('c')),
          `seed ${seed} cross player\n${steps.join('\n')}`).toBe(false);
        for (const id of added) {
          if (!deleted.has(id)) {
            expect(serverIds.has(id), `seed ${seed} missing added ${id}\n${steps.join('\n')}`).toBe(true);
          }
        }
        for (const id of deleted) {
          if (!editedAfterDelete.has(id)) {
            expect(serverIds.has(id), `seed ${seed} returned deleted ${id}\n${steps.join('\n')}`).toBe(false);
          }
        }
        for (const c of [a, b]) {
          const p = cardProfile(c);
          const cardNames = (p.squad ?? []).map((x) => `${x.id}:${x.name}`).sort();
          const serverNames = server.players.map((x) => `${x.id}:${x.name}`).sort();
          expect(p.teamName, `seed ${seed} card name\n${steps.join('\n')}`).toBe(server.name);
          expect(cardNames, `seed ${seed} card players\n${steps.join('\n')}\n${serverText}`).toEqual(serverNames);
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes(`seed ${seed}`)) throw error;
        throw new Error(`seed ${seed}\n${steps.join('\n')}\n${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }, 60_000);
});
