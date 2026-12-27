/**
 * TMC Admin: publishing a saved, approved post through Buffer. Main admin only.
 * Sending is claimed in the database first; after a lost answer the post is looked up in Buffer
 * instead of being sent again.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { requireOwner } from './_adminAuth';
import { channelPosts, channels, createPost, refreshSend, Refused } from './_buffer';
import { panelSecret } from './_panelSecrets';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Buffer publishes these by itself; TikTok and YouTube stay manual. */
const SERVICES: Record<string, string> = { instagram: 'instagram', facebook: 'facebook', x: 'twitter' };
const LIMITS: Record<string, number> = { instagram: 2200, facebook: 5000, x: 280 };
const handle = (value: string | null | undefined) => (value ?? '').replace(/^@/, '').toLowerCase();

interface Send { post_id: string; state: string; buffer_post_id: string | null; media_url: string | null; metrics: Record<string, number> | null }

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-buffer', event);
  if (!('reply' in request)) return request;
  const { service: db, reply } = request;
  const fail = (step: string, error: { code?: string; message?: string } | null) => {
    console.error(`admin-buffer: ${step}: ${error?.code ?? error?.message ?? 'unknown'}`);
    return reply(500, { code: 'unavailable' });
  };
  const key = await panelSecret(db, 'BUFFER_API_KEY');

  let input: { action?: unknown; postId?: unknown; mediaUrl?: unknown };
  try {
    input = JSON.parse(event.body ?? '{}');
  } catch {
    return reply(400, { code: 'invalid-input' });
  }

  try {
    if (input.action === 'sync') {
      if (!key) return reply(503, { code: 'not-configured' });
      const found = await channels(key);
      const { data: accounts, error } = await db.from('social_accounts').select('id,network,handle');
      if (error) return fail('accounts', error);
      let connected = 0;
      for (const account of accounts ?? []) {
        const match = found.find((c) => c.service === SERVICES[account.network as string]
          && [handle(c.name), handle(c.displayName)].includes(handle(account.handle as string)));
        if (match) connected += 1;
        const saved = await db.from('social_accounts').update({ buffer_id: match?.id ?? null }).eq('id', account.id);
        if (saved.error) return fail('account', saved.error);
      }
      return reply(200, { connected, inBuffer: found.map((c) => `${c.service} @${c.name}`) });
    }

    const postId = input.postId;
    if (typeof postId !== 'string' || !UUID.test(postId)) return reply(400, { code: 'invalid-input' });
    const current = async () => {
      const { data, error } = await db.from('social_sends').select('post_id,state,buffer_post_id,media_url,metrics').eq('post_id', postId).maybeSingle();
      if (error) throw new Error('social_sends');
      return data as Send | null;
    };
    const state = async () => reply(200, { configured: Boolean(key), send: await current() });
    if (input.action === 'status') return state();
    if (!key) return reply(503, { code: 'not-configured' });

    const { data: post, error } = await db.from('social_posts')
      .select('id,caption,scheduled_at,account_id,approval,posted_url').eq('id', postId).maybeSingle();
    if (error || !post) return fail('post', error);
    const account = post.account_id
      ? (await db.from('social_accounts').select('network,buffer_id').eq('id', post.account_id).maybeSingle()).data
      : null;
    const channelId = account?.buffer_id as string | undefined;
    const network = (account?.network ?? '') as string;

    switch (input.action) {
      case 'send': {
        const media = typeof input.mediaUrl === 'string' && input.mediaUrl.trim() ? input.mediaUrl.trim() : null;
        if (!channelId || !SERVICES[network]) return reply(400, { code: 'not-connected' });
        if (post.approval !== 'ok' || post.posted_url) return reply(409, { code: 'conflict' });
        const caption = String(post.caption ?? '');
        if (!caption.trim() || caption.length > LIMITS[network]!) return reply(400, { code: 'invalid-input' });
        if (media && (media.length > 500 || !/^https:\/\/\S+$/.test(media))) return reply(400, { code: 'invalid-input' });
        if (network === 'instagram' && !media) return reply(400, { code: 'needs-picture' });
        const claim = await db.from('social_sends').insert({ post_id: postId, state: 'sending', media_url: media });
        if (claim.error) return claim.error.code === '23505' ? reply(409, { code: 'already-sent' }) : fail('claim', claim.error);
        const at = post.scheduled_at as string | null;
        let bufferId: string;
        try {
          bufferId = await createPost(key, {
            channelId, network, text: caption, mediaUrl: media,
            dueAt: at && new Date(at).getTime() > Date.now() + 60_000 ? new Date(at).toISOString() : null,
          });
        } catch (failure) {
          if (failure instanceof Refused) {
            await db.from('social_sends').delete().eq('post_id', postId);
            return reply(502, { code: 'refused', detail: failure.message.slice(0, 200) });
          }
          await db.from('social_sends').update({ state: 'unknown' }).eq('post_id', postId);
          return reply(502, { code: 'unknown-result' });
        }
        const saved = await db.from('social_sends').update({ state: 'queued', buffer_post_id: bufferId }).eq('post_id', postId);
        return saved.error ? fail('queued', saved.error) : state();
      }
      // Asks Buffer what it has. 'release' is for a post the owner removed there.
      case 'check':
      case 'release': {
        const send = await current();
        if (!send) return state();
        if (input.action === 'check' && send.buffer_post_id) {
          await refreshSend(key, db, { post_id: postId, buffer_post_id: send.buffer_post_id });
          return state();
        }
        if (send.state === 'sent' || !channelId) return reply(409, { code: 'conflict' });
        const there = (await channelPosts(key, channelId))
          .find((p) => (send.buffer_post_id ? p.id === send.buffer_post_id : p.text === post.caption));
        if (there) {
          if (input.action === 'release') return reply(409, { code: 'still-there' });
          const saved = await db.from('social_sends').update({ state: 'queued', buffer_post_id: there.id }).eq('post_id', postId);
          return saved.error ? fail('found', saved.error) : state();
        }
        const removed = await db.from('social_sends').delete().eq('post_id', postId);
        return removed.error ? fail('release', removed.error) : state();
      }
      default:
        return reply(400, { code: 'invalid-input' });
    }
  } catch (failure) {
    if (failure instanceof Refused) return reply(502, { code: 'refused', detail: failure.message.slice(0, 200) });
    return fail('request', failure as Error);
  }
};
