/**
 * TMC Admin: publishes a draft to Rondopedia, Throwinpedia or Defensopedia, takes it down,
 * or reports whether the public site already shows the change.
 *
 * The owner is verified in Postgres with the caller's own token (admin_begin_publish / admin_access).
 * Only then does the service role write the public tables, through the same code as the sheet importer.
 * Draft text never goes to logs or error responses.
 */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DRILL_URLS, type Draft } from '../../apps/admin/src/types';
import { BUILD_HOOKS, triggerBuild } from '../../scripts/content/builds';
import { applyRow, planRow, SlugConflictError, verifySlugs } from '../../scripts/content/database';
import { draftToRow, draftTranslations } from '../../scripts/content/draft';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';

type Kind = Draft['kind'];

const KIND_BY_PREFIX: Record<string, Kind> = { R: 'rondo', A: 'throwin', D: 'defence' };

class PublishError extends Error {
  constructor(readonly code: string, readonly status: number, readonly fields?: string[]) {
    super(code);
  }
}

/** Social preview rendered by the panel: a 1200×630 PNG, at most 2 MB. */
export function decodePng(value: unknown): Buffer {
  const png = typeof value === 'string' && value.length < 2_800_000 ? Buffer.from(value, 'base64') : Buffer.alloc(0);
  const valid = png.length > 24
    && png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630;
  if (!valid) throw new PublishError('invalid-image', 400);
  return png;
}

/** The sitemap carries each drill's last change, so it shows when a rebuilt site is live. */
export function isLive(sitemap: string, url: string, changedAt: string): boolean {
  const entry = sitemap.split('<url>').find((part) => part.includes(`<loc>${url}</loc>`));
  const lastmod = entry?.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  // Sitemap dates have milliseconds, Postgres has microseconds.
  return Boolean(lastmod) && new Date(lastmod!).getTime() >= new Date(changedAt).getTime();
}

async function rpc<T>(client: SupabaseClient, name: string, args?: object): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (!error) return data as T;
  if (error.code === '42501') throw new PublishError('no-access', 403);
  if (error.code === '40001') throw new PublishError('conflict', 409);
  if (error.code === 'P0002') throw new PublishError('not-found', 404);
  if (error.code?.startsWith('PGRST3')) throw new PublishError('session-expired', 401);
  throw new Error(`${name}: ${error.code}`);
}

async function rebuild(kind: Kind): Promise<boolean> {
  try {
    if (await triggerBuild(BUILD_HOOKS[kind])) return true;
    console.error(`${BUILD_HOOKS[kind]} is not configured`);
  } catch {
    console.error(`${BUILD_HOOKS[kind]} failed`);
  }
  return false;
}

export const handler: Handler = async (event: HandlerEvent) => {
  const cors = getCorsHeaders(event.headers.origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ code: 'origin' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const reply = (statusCode: number, body: object) => ({ statusCode, ...cors, body: JSON.stringify(body) });
  if (event.httpMethod !== 'POST') return reply(405, { code: 'method' });

  const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
  if (!checkRateLimit(`admin-publish:${ip}`, { maxRequests: 60, windowMs: 60_000 }).allowed) {
    return reply(429, { code: 'rate-limited' });
  }
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
  if (!url || !anonKey || !serviceKey) {
    console.error('admin-publish: missing Supabase configuration');
    return reply(500, { code: 'unavailable' });
  }

  try {
    const authorization = event.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) throw new PublishError('session-expired', 401);
    let input: { action?: unknown; draftId?: unknown; revision?: unknown; image?: unknown };
    try {
      input = JSON.parse(event.body ?? '') ?? {};
    } catch {
      throw new PublishError('invalid-input', 400);
    }
    const { action, draftId, revision } = input;
    if (typeof draftId !== 'string' || !draftId || draftId.length > 128) throw new PublishError('invalid-input', 400);

    const auth = { persistSession: false, autoRefreshToken: false };
    const user = createClient(url, anonKey, { auth, global: { headers: { Authorization: authorization } } });
    const service = createClient(url, serviceKey, { auth });

    if (action === 'publish') {
      if (!Number.isInteger(revision)) throw new PublishError('invalid-input', 400);
      const image = decodePng(input.image);
      const { code, draft } = await rpc<{ code: string; draft: Draft }>(user, 'admin_begin_publish',
        { p_draft_id: draftId, p_revision: revision });
      const { row, board, missing } = draftToRow(draft, code);
      if (!row) throw new PublishError('incomplete', 422, missing);

      const db = service as unknown as Parameters<typeof planRow>[0];
      const plan = await planRow(db, row, {}, null, draftTranslations(draft, code), false, board);
      await verifySlugs(db, [plan]);
      await applyRow(db, plan, () => image);
      const slug = plan.localized.find((item) => item.publicText.locale === 'pl')?.publicText.slug;
      if (!slug) throw new Error('missing slug');
      // Always move updated_at, also when only the text or the board changed: isLive() depends on it.
      const touched = await db.from('drills').update({ status: 'ready' }).eq('code', code);
      if (touched.error) throw new Error(`drills: ${touched.error.code}`);
      const saved = await service.from('admin_publications')
        .update({ status: 'published', revision: draft.revision, slug, changed_at: new Date().toISOString() })
        .eq('draft_id', draftId);
      if (saved.error) throw new Error(`admin_publications: ${saved.error.code}`);
      return reply(200, { code, slug, url: `${DRILL_URLS[draft.kind]}${slug}/`, building: await rebuild(draft.kind) });
    }

    if (action !== 'unpublish' && action !== 'status') throw new PublishError('invalid-input', 400);
    const access = await rpc<{ owner: boolean }>(user, 'admin_access');
    if (!access.owner) throw new PublishError('no-access', 403);
    const found = await service.from('admin_publications').select('code,slug,status').eq('draft_id', draftId).maybeSingle();
    if (found.error) throw new Error(`admin_publications: ${found.error.code}`);
    const publication = found.data as { code: string; slug: string | null; status: string } | null;
    const kind = publication && KIND_BY_PREFIX[publication.code[0]!];
    if (!publication?.slug || !kind) throw new PublishError('not-found', 404);

    if (action === 'unpublish') {
      const hidden = await service.from('drills').update({ status: 'draft' }).eq('code', publication.code);
      if (hidden.error) throw new Error(`drills: ${hidden.error.code}`);
      const saved = await service.from('admin_publications')
        .update({ status: 'hidden', changed_at: new Date().toISOString() }).eq('draft_id', draftId);
      if (saved.error) throw new Error(`admin_publications: ${saved.error.code}`);
      return reply(200, { building: await rebuild(kind) });
    }

    const page = `${DRILL_URLS[kind]}${publication.slug}/`;
    const drill = await service.from('drills').select('updated_at').eq('code', publication.code).single();
    if (drill.error) throw new Error(`drills: ${drill.error.code}`);
    const response = await fetch(`${new URL(page).origin}/sitemap.xml?t=${Date.now()}`, { signal: AbortSignal.timeout(8_000) });
    if (!response.ok) return reply(200, { live: false });
    const sitemap = await response.text();
    return reply(200, {
      live: publication.status === 'hidden'
        ? !sitemap.includes(`<loc>${page}</loc>`)
        : isLive(sitemap, page, drill.data.updated_at as string),
    });
  } catch (error) {
    if (error instanceof PublishError) return reply(error.status, { code: error.code, fields: error.fields });
    if (error instanceof SlugConflictError) return reply(409, { code: 'title-taken' });
    console.error('admin-publish failed:', error instanceof Error ? error.message : 'unknown');
    return reply(500, { code: 'unavailable' });
  }
};
