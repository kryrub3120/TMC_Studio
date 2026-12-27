import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ send: null as Record<string, unknown> | null }));
vi.mock('../_adminAuth', () => ({
  requireOwner: async () => ({
    reply: (statusCode: number, body: object) => ({ statusCode, body: JSON.stringify(body) }),
    service: {
      from: (table: string) => {
        const one = (data: unknown) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data, error: null }) }) }) });
        if (table === 'social_posts') return one({ caption: 'Rondo 4v2', scheduled_at: '2099-01-01T18:00:00Z', account_id: 'a', approval: 'ok', posted_url: null });
        if (table === 'social_accounts') return one({ network: 'x', buffer_id: 'c1' });
        return {
          ...one(state.send && { ...state.send }),
          // The primary key: a second row for the same post is refused.
          insert: async (row: Record<string, unknown>) => {
            if (state.send) return { error: { code: '23505' } };
            state.send = row;
            return { error: null };
          },
          update: (change: object) => ({ eq: async () => (Object.assign(state.send!, change), { error: null }) }),
          delete: () => ({ eq: async () => ((state.send = null), { error: null }) }),
        };
      },
    },
  }),
}));

import { handler } from '../admin-buffer';

const call = async (action: string) => {
  const body = JSON.stringify({ action, postId: '00000000-0000-4000-8000-000000000001' });
  const response = (await handler({ body } as never, {} as never))!;
  return { status: response.statusCode, body: JSON.parse(response.body!) };
};
const answer = (data: object) => new Response(JSON.stringify({ data }));
const buffer = vi.fn();
const created = () => buffer.mock.calls.filter((c) => JSON.parse(c[1].body).query.startsWith('mutation'));

beforeEach(() => {
  state.send = null;
  process.env.BUFFER_API_KEY = 'k';
  buffer.mockReset().mockImplementation(async () => answer({ createPost: { post: { id: 'b1' } } }));
  vi.stubGlobal('fetch', buffer);
});

describe('publishing through Buffer', () => {
  it('sends once for two clicks, with the planned time', async () => {
    const results = await Promise.all([call('send'), call('send')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(created()).toHaveLength(1);
    expect(JSON.parse(created()[0]![1].body).variables.input).toMatchObject({ channelId: 'c1', mode: 'customScheduled' });
    expect(state.send).toMatchObject({ state: 'queued', buffer_post_id: 'b1' });
  });

  it('looks a post up after a lost answer instead of sending it again', async () => {
    buffer.mockRejectedValueOnce(new Error('network'));
    expect((await call('send')).body.code).toBe('unknown-result');
    expect((await call('send')).status).toBe(409);
    buffer
      .mockResolvedValueOnce(answer({ account: { organizations: [{ id: 'o' }] } }))
      .mockResolvedValueOnce(answer({ posts: { edges: [{ node: { id: 'b9', text: 'Rondo 4v2', status: 'scheduled' } }] } }));
    await call('check');
    expect(state.send).toMatchObject({ state: 'queued', buffer_post_id: 'b9' });
  });

  it('frees the post when Buffer clearly refuses', async () => {
    buffer.mockResolvedValue(answer({ createPost: { message: 'Queue limit reached' } }));
    expect((await call('send')).body).toEqual({ code: 'refused', detail: 'Queue limit reached' });
    expect(state.send).toBeNull();
  });
});
