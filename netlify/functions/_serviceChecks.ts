/**
 * The checks behind the Services screen. Each one answers ok, warn, down, or unknown when there is
 * nothing to check with. Details are numbers and codes; the panel writes the sentences.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { DRILL_URLS, type Draft } from '../../apps/admin/src/types';
import { isLive } from './admin-publish';

export type ServiceState = 'ok' | 'warn' | 'down' | 'unknown';
export interface CheckResult {
  service: string;
  state: ServiceState;
  detail?: Record<string, number | string>;
}

export const SITES = {
  'site:tmc': 'https://tmcstudio.app/',
  'site:rondo': 'https://rondopedia.com/',
  'site:throwin': 'https://throwinpedia.com/',
  'site:defence': 'https://defensopedia.com/',
  'site:store': 'https://tacticsmadeclear.store/',
} as const;

const SITE_BY_PREFIX: Record<string, { service: keyof typeof SITES; kind: Draft['kind'] }> = {
  R: { service: 'site:rondo', kind: 'rondo' },
  A: { service: 'site:throwin', kind: 'throwin' },
  D: { service: 'site:defence', kind: 'defence' },
};

const get = (url: string, headers?: Record<string, string>) =>
  fetch(url, { headers, redirect: 'follow', signal: AbortSignal.timeout(8_000) });

async function answers(service: string, run: () => Promise<CheckResult>): Promise<CheckResult> {
  try {
    return await run();
  } catch {
    return { service, state: 'down' };
  }
}

const checkSite = (service: string, url: string) => answers(service, async () => {
  const response = await get(url);
  return response.ok ? { service, state: 'ok' } : { service, state: 'down', detail: { status: response.status } };
});

/** Published drills that the rebuilt site still does not show, half an hour after the change. */
async function outdatedSites(db: SupabaseClient): Promise<Map<string, number>> {
  const before = new Date(Date.now() - 30 * 60_000).toISOString();
  const published = await db.from('admin_publications').select('code,slug')
    .eq('status', 'published').lt('changed_at', before).not('slug', 'is', null);
  const count = new Map<string, number>();
  if (published.error || !published.data.length) return count;
  const drills = await db.from('drills').select('code,updated_at').in('code', published.data.map((row) => row.code));
  if (drills.error) return count;
  const updated = new Map(drills.data.map((row) => [row.code as string, row.updated_at as string]));
  const sitemaps = new Map<string, Promise<string | null>>();

  for (const { code, slug } of published.data as { code: string; slug: string }[]) {
    const site = SITE_BY_PREFIX[code[0]!];
    const changedAt = updated.get(code);
    if (!site || !changedAt) continue;
    const page = `${DRILL_URLS[site.kind]}${slug}/`;
    const origin = new URL(page).origin;
    if (!sitemaps.has(origin)) {
      sitemaps.set(origin, get(`${origin}/sitemap.xml?t=${Date.now()}`)
        .then((response) => (response.ok ? response.text() : null)).catch(() => null));
    }
    const sitemap = await sitemaps.get(origin)!;
    if (sitemap && !isLive(sitemap, page, changedAt)) count.set(site.service, (count.get(site.service) ?? 0) + 1);
  }
  return count;
}

async function checkSites(db: SupabaseClient): Promise<CheckResult[]> {
  const [results, outdated] = await Promise.all([
    Promise.all(Object.entries(SITES).map(([service, url]) => checkSite(service, url))),
    outdatedSites(db).catch(() => new Map<string, number>()),
  ]);
  return results.map((result) => (result.state === 'ok' && outdated.has(result.service)
    ? { ...result, state: 'warn', detail: { outdated: outdated.get(result.service)! } }
    : result));
}

const checkSupabase = (url: string, anonKey: string, db: SupabaseClient) => answers('supabase', async () => {
  const [auth, query] = await Promise.all([
    get(`${url}/auth/v1/health`, { apikey: anonKey }),
    db.from('profiles').select('id', { head: true, count: 'exact' }).abortSignal(AbortSignal.timeout(8_000)),
  ]);
  return { service: 'supabase', state: auth.ok && !query.error ? 'ok' : 'down' };
});

/** Events Stripe could not deliver to our webhook for over an hour. */
async function checkStripe(key: string | undefined): Promise<CheckResult> {
  if (!key?.startsWith('rk_')) return { service: 'stripe', state: 'unknown' };
  try {
    const now = Math.floor(Date.now() / 1000);
    const stripe = new Stripe(key, { timeout: 8_000, maxNetworkRetries: 1 });
    const stuck = await stripe.events.list({
      delivery_success: false, created: { gte: now - 86_400, lte: now - 3_600 }, limit: 100,
    });
    return stuck.data.length
      ? { service: 'stripe', state: 'warn', detail: { undelivered: stuck.data.length } }
      : { service: 'stripe', state: 'ok' };
  } catch (error) {
    // A key without the Events permission says nothing about Stripe itself.
    const denied = error instanceof Error && error.name === 'StripePermissionError';
    return { service: 'stripe', state: denied ? 'unknown' : 'down' };
  }
}

async function checkPostmark(token: string | undefined): Promise<CheckResult> {
  if (!token) return { service: 'postmark', state: 'unknown' };
  return answers('postmark', async (): Promise<CheckResult> => {
    const from = new Date(Date.now() - 7 * 86_400_000).toISOString().slice(0, 10);
    const response = await get(`https://api.postmarkapp.com/stats/outbound?fromdate=${from}`, {
      Accept: 'application/json', 'X-Postmark-Server-Token': token,
    });
    if (!response.ok) return { service: 'postmark', state: 'down', detail: { status: response.status } };
    const stats = (await response.json()) as { Sent?: number; Bounced?: number };
    return { service: 'postmark', state: 'ok', detail: { sent: stats.Sent ?? 0, bounced: stats.Bounced ?? 0 } };
  });
}

/** Runs every check and stores the results. */
export async function runChecks(): Promise<CheckResult[]> {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
  if (!url || !anonKey || !serviceKey) throw new Error('missing Supabase configuration');
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  // Manual Pro that has run out goes back to the person's own plan.
  const expired = await db.rpc('expire_access_grants');
  if (expired.error) console.error(`expire_access_grants: ${expired.error.code}`);
  const [sites, supabase, stripe, postmark] = await Promise.all([
    checkSites(db),
    checkSupabase(url, anonKey, db),
    checkStripe(process.env.STRIPE_ADMIN_READONLY_KEY),
    checkPostmark(process.env.POSTMARK_SERVER_TOKEN),
  ]);
  const results = [...sites, supabase, stripe, postmark];
  const saved = await db.rpc('record_service_checks', { p_results: results });
  if (saved.error) throw new Error(`record_service_checks: ${saved.error.code}`);
  return results;
}
