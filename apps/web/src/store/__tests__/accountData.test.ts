import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_COACHING_PROFILE } from '@tmc/core';
import type { CloudSquad, SquadFields, SquadRow } from '../../lib/squadData';

/** One squad per account, as the database has it. */
const cloud = new Map<string, CloudSquad>();
vi.mock('../../lib/supabase', async (original) => ({
  ...(await original<object>()),
  getMySquad: vi.fn(async (user: string) => (cloud.has(user) ? structuredClone(cloud.get(user)!) : null)),
  createMySquad: vi.fn(async (user: string, squad: SquadFields) => {
    cloud.set(user, { ...squad, id: user, version: 1, players: [] });
    return structuredClone(cloud.get(user)!);
  }),
  saveSquad: vi.fn(async (id: string, version: number, fields: SquadFields, players: SquadRow[]) => {
    if (cloud.get(id)?.version !== version) return null;
    cloud.set(id, { ...structuredClone({ ...fields, players }), id, version: version + 1 });
    return version + 1;
  }),
}));

const { useUIStore } = await import('../useUIStore');
const { useAuthStore } = await import('../useAuthStore');
const { useBoardStore } = await import('../index');
const { syncSquad } = await import('../squadSync');
const { changeAccount } = await import('../accountData');

const player = (id: string, name: string) => ({ id, name, number: 7, team: 'home' as const });
const setTeam = (names: string[]) => useUIStore.setState({
  coachingProfile: {
    ...DEFAULT_COACHING_PROFILE,
    staff: names.length ? [{ id: `staff-${names[0]}`, name: 'Coach', role: 'Assistant' }] : [],
    squad: names.map((name) => player(name, name)),
  },
});
const local = () => useUIStore.getState().coachingProfile.squad?.map((p) => p.name);
const saved = (user: string) => cloud.get(user)?.players.map((p) => p.name) ?? [];

const signIn = async (id: string) => {
  useAuthStore.setState({ user: { id, email: `${id}@example.com`, subscription_tier: 'free' } });
  await syncSquad({ userId: id, pro: false });
};
const signOut = async () => {
  useAuthStore.setState({ user: null });
  await vi.advanceTimersByTimeAsync(900);
};

describe('data of an account on a shared browser', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await signOut();
    changeAccount(null);
    localStorage.clear();
    cloud.clear();
    setTeam([]);
  });

  it('does not give the squad and staff to the next account', async () => {
    setTeam(['Ala']);
    await signIn('a');
    await signOut();
    expect(local()).toEqual([]);
    expect(useUIStore.getState().coachingProfile.staff).toEqual([]);

    await signIn('b');
    await vi.advanceTimersByTimeAsync(900);
    expect(local()).toEqual([]);
    expect(saved('b')).toEqual([]);
    expect(saved('a')).toEqual(['Ala']);
  });

  it('also when the accounts change without a sign-out in between', async () => {
    setTeam(['Ala']);
    await signIn('a');
    await signIn('b');
    await vi.advanceTimersByTimeAsync(900);
    expect(local()).toEqual([]);
    expect(saved('b')).toEqual([]);
    expect(saved('a')).toEqual(['Ala']);
  });

  it('keeps a change not sent yet for its owner', async () => {
    setTeam(['Ala']);
    await signIn('a');
    useUIStore.setState((s) => ({ coachingProfile: { ...s.coachingProfile, squad: [...s.coachingProfile.squad!, player('Bea', 'Bea')] } }));
    await signOut(); // before the delayed save
    await signIn('a');
    await vi.advanceTimersByTimeAsync(900);
    expect(local()).toEqual(['Ala', 'Bea']);
    expect(saved('a')).toEqual(['Ala', 'Bea']);
  });

  it('moves the work of a guest into the account', async () => {
    setTeam(['Gus']);
    await signIn('b');
    await vi.advanceTimersByTimeAsync(900);
    expect(saved('b')).toEqual(['Gus']);
  });

  it('does not treat a session it could not renew offline as a sign-out', async () => {
    setTeam(['Ala']);
    await signIn('a');
    localStorage.setItem('tmc-auth-token', '{}');
    await signOut();
    expect(local()).toEqual(['Ala']);
  });

  it('clears the board and the project list of another account', async () => {
    await signIn('a');
    useBoardStore.setState({ cloudProjects: [{ id: 'p1' } as never] });
    const before = useBoardStore.getState().document;
    await signIn('b');
    await vi.dynamicImportSettled();
    expect(useBoardStore.getState().cloudProjects).toEqual([]);
    expect(useBoardStore.getState().document).not.toBe(before);
  });
});
