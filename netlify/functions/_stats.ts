/**
 * Copies statistics into the database for the TMC Admin screen: Google Search Console and Google
 * Analytics (one service account, read only) and new subscriptions from Stripe (read-only key).
 * Every write replaces the same rows, so running it again never counts anything twice.
 * A missing key is recorded as "not-configured": the screen says so and shows no zeros.
 */
import { createSign } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { panelSecret } from './_panelSecrets';

export const DOMAINS = [
  'tmcstudio.app', 'rondopedia.com', 'throwinpedia.com', 'defensopedia.com', 'tacticsmadeclear.store',
] as const;
const PERIODS = [7, 28, 90] as const;
/** Google's numbers arrive 2 to 3 days late and are corrected for a while. */
const REFRESH_DAYS = 5;
/** Search Console keeps 16 months. */
const FIRST_DAYS = 486;

type Code = 'ok' | 'not-configured' | 'denied' | 'failed';
type Fetch = typeof fetch;

class SourceError extends Error {
  constructor(readonly code: Code) {
    super(code);
  }
}

const isoDay = (now: Date, daysAgo = 0) => new Date(now.getTime() - daysAgo * 86_400_000).toISOString().slice(0, 10);
const base64url = (value: object | Buffer) =>
  (Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value))).toString('base64url');

/** A token of the service account whose JSON key is the panel key GOOGLE_SERVICE_ACCOUNT_KEY. */
export async function googleToken(key: string, now: Date, request: Fetch): Promise<string> {
  let account: { client_email?: string; private_key?: string };
  try {
    account = JSON.parse(key);
  } catch {
    throw new SourceError('not-configured');
  }
  if (!account.client_email || !account.private_key) throw new SourceError('not-configured');
  const issued = Math.floor(now.getTime() / 1000);
  const unsigned = `${base64url({ alg: 'RS256', typ: 'JWT' })}.${base64url({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    iat: issued,
    exp: issued + 600,
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(account.private_key);
  const response = await request('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64url(signature)}`,
    }).toString(),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new SourceError('denied');
  return ((await response.json()) as { access_token: string }).access_token;
}

async function google<T>(url: string, token: string, body: object, request: Fetch): Promise<T> {
  const response = await request(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new SourceError(response.status === 403 ? 'denied' : 'failed');
  return (await response.json()) as T;
}

async function write(query: PromiseLike<{ error: { code?: string } | null }>): Promise<void> {
  const { error } = await query;
  if (error) {
    console.error(`stats-refresh: write: ${error.code}`);
    throw new SourceError('failed');
  }
}

async function hasRows(db: SupabaseClient, source: string, domain?: string): Promise<boolean> {
  let query = db.from('stats_daily').select('day').eq('source', source).limit(1);
  if (domain) query = query.eq('domain', domain);
  const { data, error } = await query;
  if (error) throw new SourceError('failed');
  return (data?.length ?? 0) > 0;
}

interface SearchRow {
  keys: string[];
  clicks: number;
  impressions: number;
  position: number;
}

async function searchConsole(db: SupabaseClient, domain: string, token: string, now: Date, request: Fetch) {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(`sc-domain:${domain}`)}/searchAnalytics/query`;
  const ask = async (from: number, dimension: string, rowLimit: number) =>
    (await google<{ rows?: SearchRow[] }>(url, token, {
      startDate: isoDay(now, from), endDate: isoDay(now), dimensions: [dimension], rowLimit,
    }, request)).rows ?? [];

  const days = await ask((await hasRows(db, 'gsc', domain)) ? REFRESH_DAYS : FIRST_DAYS, 'date', 1000);
  if (days.length) {
    await write(db.from('stats_daily').upsert(days.map((row) => ({
      source: 'gsc', domain, day: row.keys[0], clicks: row.clicks, impressions: row.impressions, position: row.position,
    }))));
  }
  for (const period of PERIODS) {
    for (const kind of ['query', 'page'] as const) {
      const rows = await ask(period, kind, 50);
      await write(db.from('stats_terms').delete().match({ kind, domain, days: period }));
      if (rows.length) {
        await write(db.from('stats_terms').insert(rows.map((row) => ({
          kind, domain, days: period, term: (row.keys[0] ?? '').slice(0, 500),
          clicks: row.clicks, impressions: row.impressions, position: row.position,
        }))));
      }
    }
  }
}

interface Report {
  rows?: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }[];
}

/** Our own site of a host name, so previews and local copies are left out. */
export const domainOf = (host: string) => DOMAINS.find((domain) => host === domain || host === `www.${domain}`);

async function analytics(db: SupabaseClient, property: string, token: string, now: Date, request: Fetch) {
  const url = `https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`;
  const ask = (from: number, dimensions: string[]) => google<Report>(url, token, {
    dateRanges: [{ startDate: `${from}daysAgo`, endDate: 'today' }],
    dimensions: dimensions.map((name) => ({ name })),
    metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
    // Only our sites, also in the total of all of them.
    dimensionFilter: {
      filter: { fieldName: 'hostName', inListFilter: { values: DOMAINS.flatMap((d) => [d, `www.${d}`]) } },
    },
    limit: 10000,
  }, request);
  const numbers = (row: NonNullable<Report['rows']>[number]) => ({
    users: Number(row.metricValues[0]?.value ?? 0), views: Number(row.metricValues[1]?.value ?? 0),
  });

  const daily = await ask((await hasRows(db, 'ga')) ? REFRESH_DAYS : 90, ['date', 'hostName']);
  // www and the bare address are one site.
  const byDay = new Map<string, { source: 'ga'; domain: string; day: string; users: number; views: number }>();
  for (const row of daily.rows ?? []) {
    const [date = '', host = ''] = (row.dimensionValues ?? []).map((item) => item.value);
    const domain = domainOf(host);
    if (!domain) continue;
    const day = `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`;
    const item = byDay.get(`${domain} ${day}`) ?? { source: 'ga' as const, domain, day, users: 0, views: 0 };
    const { users, views } = numbers(row);
    byDay.set(`${domain} ${day}`, { ...item, users: item.users + users, views: item.views + views });
  }
  if (byDay.size) await write(db.from('stats_daily').upsert([...byDay.values()]));

  for (const period of PERIODS) {
    const [sites, all] = await Promise.all([ask(period, ['hostName']), ask(period, [])]);
    const totals = new Map<string, { domain: string; days: number; users: number; views: number }>();
    for (const row of sites.rows ?? []) {
      const domain = domainOf(row.dimensionValues?.[0]?.value ?? '');
      if (!domain) continue;
      const item = totals.get(domain) ?? { domain, days: period, users: 0, views: 0 };
      const { users, views } = numbers(row);
      totals.set(domain, { ...item, users: item.users + users, views: item.views + views });
    }
    const total = all.rows?.[0] ? numbers(all.rows[0]) : { users: 0, views: 0 };
    await write(db.from('stats_period').delete().eq('days', period));
    await write(db.from('stats_period').insert([...totals.values(), { domain: 'all', days: period, ...total }]));
  }
}

/** New subscriptions per day. Unfinished checkouts are not sales. */
async function subscriptions(db: SupabaseClient, stripe: Stripe, now: Date) {
  const back = (await hasRows(db, 'stripe')) ? REFRESH_DAYS : 90;
  const counts = new Map<string, number>();
  for (let i = 0; i <= back; i += 1) counts.set(isoDay(now, i), 0);
  const since = Math.floor(Date.parse(`${isoDay(now, back)}T00:00:00Z`) / 1000);
  for await (const item of stripe.subscriptions.list({ status: 'all', created: { gte: since }, limit: 100 })) {
    if (item.status === 'incomplete' || item.status === 'incomplete_expired') continue;
    const day = new Date(item.created * 1000).toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  await write(db.from('stats_daily').upsert([...counts].map(([day, users]) => ({ source: 'stripe', domain: 'all', day, users }))));
}

export async function refreshStats(
  db: SupabaseClient,
  env: Record<string, string | undefined> = process.env,
  now = new Date(),
  request: Fetch = fetch,
): Promise<Record<string, Code>> {
  const results: Record<string, Code> = {};
  const run = async (source: string, task: () => Promise<void>) => {
    let code: Code = 'ok';
    try {
      await task();
    } catch (error) {
      code = error instanceof SourceError ? error.code : 'failed';
      if (code === 'failed') console.error(`stats-refresh: ${source}: ${error instanceof Error ? error.message : 'unknown'}`);
    }
    results[source] = code;
    await db.from('stats_runs').upsert({
      source, code, at: now.toISOString(), ...(code === 'ok' ? { ok_at: now.toISOString() } : {}),
    });
  };

  const key = await panelSecret(db, 'GOOGLE_SERVICE_ACCOUNT_KEY', env);
  let token: Promise<string> | undefined;
  const signIn = () => {
    if (!key) throw new SourceError('not-configured');
    return (token ??= googleToken(key, now, request));
  };
  const property = env.GA4_PROPERTY_ID;
  const stripeKey = env.STRIPE_ADMIN_READONLY_KEY;

  await Promise.all([
    ...DOMAINS.map((domain) => run(`gsc:${domain}`, async () => searchConsole(db, domain, await signIn(), now, request))),
    run('ga', async () => {
      if (!property || !/^\d+$/.test(property)) throw new SourceError('not-configured');
      await analytics(db, property, await signIn(), now, request);
    }),
    run('stripe', async () => {
      if (!stripeKey?.startsWith('rk_')) throw new SourceError('not-configured');
      await subscriptions(db, new Stripe(stripeKey, { timeout: 8_000, maxNetworkRetries: 1 }), now);
    }),
  ]);
  return results;
}
