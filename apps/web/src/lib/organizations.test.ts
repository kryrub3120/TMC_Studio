import { describe, expect, it, vi } from 'vitest';

// As the database answers an owner: of the profiles only their own can be read.
const rows = [
  { id: 'm1', user_id: 'me', role: 'owner', profiles: { email: 'me@x.test', full_name: 'Me' } },
  { id: 'm2', user_id: 'other', role: 'member', profiles: null },
];

vi.mock('./supabase', () => {
  const query = { select: () => query, eq: () => query, order: async () => ({ data: rows, error: null }) };
  return {
    supabase: {
      from: () => query,
      rpc: async () => ({ data: [{ user_id: 'other', full_name: 'Ewa Lis', email: 'ewa@x.test' }], error: null }),
    },
  };
});
vi.mock('./devCloud', () => ({ isDevCloudActive: () => false }));

describe('club members', () => {
  it('have names, also those whose profile only they can read', async () => {
    const { getMembers } = await import('./organizations');
    expect((await getMembers('club')).map((m) => [m.full_name, m.email]))
      .toEqual([['Me', 'me@x.test'], ['Ewa Lis', 'ewa@x.test']]);
  });
});
