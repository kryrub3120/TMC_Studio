import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_COACHING_PROFILE } from '@tmc/core';
import type { CloudSquad, SquadFields, SquadRow } from '../../lib/squadData';

let cloud: CloudSquad | null = null;
vi.mock('../../lib/supabase', async (original) => ({
  ...(await original<object>()),
  getMySquad: vi.fn(async () => (cloud ? structuredClone(cloud) : null)),
  createMySquad: vi.fn(async (_user: string, squad: SquadFields) => {
    cloud = { ...squad, id: 's1', version: 1, players: [] };
    return structuredClone(cloud);
  }),
  saveSquad: vi.fn(async (_id: string, version: number, fields: SquadFields, players: SquadRow[]) => {
    if (cloud?.version !== version) return null;
    cloud = { ...structuredClone({ ...fields, players }), id: 's1', version: version + 1 };
    return cloud.version;
  }),
}));

const { useUIStore } = await import('../useUIStore');
const { SQUAD_STORAGE_KEY, syncSquad } = await import('../squadSync');

const player = (id: string, name: string) => ({ id, name, number: 7, team: 'home' as const });
const setProfile = (squad: ReturnType<typeof player>[]) =>
  useUIStore.setState({ coachingProfile: { ...DEFAULT_COACHING_PROFILE, squad } });
const local = () => useUIStore.getState().coachingProfile.squad?.map((p) => p.name);
const settle = async () => { await vi.advanceTimersByTimeAsync(900); await syncSquad({ userId: 'u1', pro: true }); };

describe('squad sync', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await syncSquad(null);
    localStorage.removeItem(SQUAD_STORAGE_KEY);
    cloud = null;
    setProfile([]);
  });

  it('moves the squad from settings to the team the first time, then keeps it current', async () => {
    setProfile([player('a', 'Ala')]);
    await syncSquad({ userId: 'u1', pro: true });
    expect(cloud?.players.map((p) => p.name)).toEqual(['Ala']);
    setProfile([player('a', 'Ala'), player('b', 'Bea')]);
    await vi.advanceTimersByTimeAsync(900);
    expect(cloud?.players.map((p) => p.name)).toEqual(['Ala', 'Bea']);
  });

  it('does not remove what another device added', async () => {
    setProfile([player('a', 'Ala')]);
    await syncSquad({ userId: 'u1', pro: true });
    // The other device.
    cloud = { ...cloud!, version: cloud!.version + 1, players: [...cloud!.players, { ...cloud!.players[0]!, id: 'x', name: 'Xavi' }] };
    setProfile([player('a', 'Ala'), player('b', 'Bea')]);
    await settle();
    expect(cloud?.players.map((p) => p.name).sort()).toEqual(['Ala', 'Bea', 'Xavi']);
    expect(local()?.sort()).toEqual(['Ala', 'Bea', 'Xavi']);
  });

  it('a device with old settings takes the team from the cloud', async () => {
    setProfile([player('a', 'Ala')]);
    await syncSquad({ userId: 'u1', pro: true });
    await syncSquad(null);
    localStorage.removeItem(SQUAD_STORAGE_KEY);
    setProfile([player('old', 'Old')]);
    await syncSquad({ userId: 'u1', pro: true });
    expect(local()).toEqual(['Ala']);
    expect(cloud?.players.map((p) => p.name)).toEqual(['Ala']);
  });
});
