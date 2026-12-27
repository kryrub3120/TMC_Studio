/**
 * Buffer's GraphQL API with the owner's personal key (developers.buffer.com).
 * A thrown `Refused` means nothing was done; any other error means nobody knows.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export class Refused extends Error {}

export interface BufferPost {
  id: string;
  text: string;
  status: string;
  externalLink?: string | null;
  metrics?: { type: string; value: number }[] | null;
}

async function ask<T>(key: string, query: string, variables?: object): Promise<T> {
  const response = await fetch('https://api.buffer.com', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8_000),
  });
  if (response.status >= 400 && response.status < 500) throw new Refused(`http ${response.status}`);
  if (!response.ok) throw new Error(`buffer http ${response.status}`);
  const body = (await response.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length || !body.data) throw new Refused(body.errors?.[0]?.message ?? 'no data');
  return body.data;
}

const text = (value: string) => JSON.stringify(value);

async function organization(key: string): Promise<string> {
  const data = await ask<{ account: { organizations: { id: string }[] } }>(key, 'query { account { organizations { id } } }');
  const id = data.account.organizations[0]?.id;
  if (!id) throw new Refused('no organization');
  return id;
}

export async function channels(key: string) {
  const data = await ask<{ channels: { id: string; name: string; displayName?: string | null; service: string }[] }>(
    key, `query { channels(input: { organizationId: ${text(await organization(key))} }) { id name displayName service } }`);
  return data.channels;
}

/** The newest posts of one channel, to see what Buffer really has. */
export async function channelPosts(key: string, channelId: string): Promise<BufferPost[]> {
  const data = await ask<{ posts: { edges: { node: BufferPost }[] } }>(key,
    `query { posts(first: 50, input: { organizationId: ${text(await organization(key))}, filter: { channelIds: [${text(channelId)}] } }) { edges { node { id text status } } } }`);
  return data.posts.edges.map((edge) => edge.node);
}

export async function createPost(key: string, post: {
  channelId: string; network: string; text: string; dueAt: string | null; mediaUrl: string | null;
}): Promise<string> {
  const metadata = post.network === 'instagram' ? { instagram: { type: 'post', shouldShareToFeed: true } }
    : post.network === 'facebook' ? { facebook: { type: 'post' } } : undefined;
  const data = await ask<{ createPost: { post?: { id: string }; message?: string } }>(key,
    `mutation Create($input: CreatePostInput!) { createPost(input: $input) {
      ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`,
    { input: {
      channelId: post.channelId,
      text: post.text,
      schedulingType: 'automatic',
      needsApproval: false,
      assets: post.mediaUrl ? [{ image: { url: post.mediaUrl } }] : [],
      ...(post.dueAt ? { mode: 'customScheduled', dueAt: post.dueAt } : { mode: 'shareNow' }),
      ...(metadata ? { metadata } : {}),
    } });
  if (!data.createPost.post) throw new Refused(data.createPost.message ?? 'refused');
  return data.createPost.post.id;
}

async function readPost(key: string, id: string): Promise<BufferPost> {
  const data = await ask<{ post: BufferPost }>(key,
    `query { post(input: { id: ${text(id)} }) { id text status externalLink metrics { type value } } }`);
  return data.post;
}

/** Reads one queued or sent post and notes what changed: published, its address, its numbers. */
export async function refreshSend(key: string, db: SupabaseClient, send: { post_id: string; buffer_post_id: string }) {
  const post = await readPost(key, send.buffer_post_id);
  const sent = post.status === 'sent';
  const metrics = post.metrics ? Object.fromEntries(post.metrics.map((m) => [m.type, m.value])) : null;
  const { error } = await db.from('social_sends')
    .update({ state: sent ? 'sent' : 'queued', ...(metrics ? { metrics } : {}), updated_at: new Date().toISOString() })
    .eq('post_id', send.post_id);
  if (error) throw new Error(`social_sends: ${error.code}`);
  if (sent && post.externalLink?.startsWith('https://')) {
    await db.from('social_posts').update({ posted_url: post.externalLink }).eq('id', send.post_id).is('posted_url', null);
  }
}

/** Nightly: everything Buffer can still tell about (the free plan keeps 31 days). */
export async function refreshSends(key: string, db: SupabaseClient): Promise<boolean> {
  const since = new Date(Date.now() - 31 * 86_400_000).toISOString();
  const { data, error } = await db.from('social_sends').select('post_id,buffer_post_id')
    .in('state', ['queued', 'sent']).gte('updated_at', since).limit(60);
  if (error) return false;
  let ok = true;
  for (const send of data ?? []) {
    try {
      await refreshSend(key, db, send as { post_id: string; buffer_post_id: string });
    } catch (failure) {
      console.error('buffer refresh:', failure instanceof Error ? failure.message : 'unknown');
      ok = false;
    }
  }
  return ok;
}
