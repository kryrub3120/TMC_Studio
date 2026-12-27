import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { domainOf, refreshStats } from '../_stats';

/** Keeps rows by their primary key, as the tables do. */
function database() {
  const keys: Record<string, string[]> = {
    stats_daily: ['source', 'domain', 'day'], stats_period: ['domain', 'days'],
    stats_terms: ['kind', 'domain', 'days', 'term'], stats_runs: ['source'],
  };
  const tables = new Map<string, Map<string, Record<string, unknown>>>(Object.keys(keys).map((n) => [n, new Map()]));
  const from = (name: string) => {
    const rows = tables.get(name)!;
    const put = (input: object) => {
      for (const row of [input].flat() as Record<string, unknown>[]) {
        const id = keys[name]!.map((k) => row[k]).join('|');
        rows.set(id, { ...rows.get(id), ...row });
      }
      return Promise.resolve({ error: null });
    };
    const remove = (match: Record<string, unknown>) => {
      for (const [id, row] of rows) if (Object.entries(match).every(([k, v]) => row[k] === v)) rows.delete(id);
      return Promise.resolve({ error: null });
    };
    const select = (filters: Record<string, unknown> = {}) => ({
      eq: (k: string, v: unknown) => select({ ...filters, [k]: v }),
      limit: () => select(filters),
      then: (done: (value: { data: unknown[]; error: null }) => void) =>
        done({ data: [...rows.values()].filter((row) => Object.entries(filters).every(([k, v]) => row[k] === v)), error: null }),
    });
    return {
      upsert: put, insert: put, select: () => select(),
      delete: () => ({ match: remove, eq: (k: string, v: unknown) => remove({ [k]: v }) }),
    };
  };
  return { client: { from } as never, rows: (name: string) => [...tables.get(name)!.values()] };
}

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  GOOGLE_SERVICE_ACCOUNT_KEY: JSON.stringify({
    client_email: 'panel@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
  }),
  GA4_PROPERTY_ID: '123',
};

const google = (async (url: string, init: RequestInit) => {
  const answer = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
  if (url.includes('oauth2')) return answer({ access_token: 't' });
  if (url.includes('defensopedia')) return answer({}, 403);
  const body = JSON.parse(init.body as string);
  if (url.includes('webmasters')) {
    const key = body.dimensions[0] === 'date' ? '2027-01-01' : 'rondo 4v2';
    return answer({ rows: [{ keys: [key], clicks: 3, impressions: 10, position: 4.5 }] });
  }
  const values = body.dimensions.map((d: { name: string }) => ({ value: d.name === 'date' ? '20270101' : 'www.rondopedia.com' }));
  return answer({ rows: [{ dimensionValues: values, metricValues: [{ value: '7' }, { value: '9' }] }] });
}) as unknown as typeof fetch;

describe('nightly statistics', () => {
  it('writes the same rows again instead of adding them twice', async () => {
    const db = database();
    const first = await refreshStats(db.client, env, new Date('2027-01-05T03:00:00Z'), google);
    const count = () => ['stats_daily', 'stats_period', 'stats_terms', 'stats_runs'].map((n) => db.rows(n).length);
    const before = count();
    await refreshStats(db.client, env, new Date('2027-01-06T03:00:00Z'), google);
    expect(count()).toEqual(before);
    expect(first.ga).toBe('ok');
    expect(first['gsc:rondopedia.com']).toBe('ok');
    // A site missing in Search Console is named, the others still come.
    expect(first['gsc:defensopedia.com']).toBe('denied');
    expect(first.stripe).toBe('not-configured');
    expect(db.rows('stats_period')).toContainEqual({ domain: 'rondopedia.com', days: 28, users: 7, views: 9 });
  });

  it('says what is not connected and writes no numbers', async () => {
    const db = database();
    const results = await refreshStats(db.client, {}, new Date(), google);
    expect(new Set(Object.values(results))).toEqual(new Set(['not-configured']));
    expect(db.rows('stats_daily')).toEqual([]);
  });

  it('counts only our own sites', () => {
    expect(domainOf('www.tmcstudio.app')).toBe('tmcstudio.app');
    expect(domainOf('deploy-preview-1--tmc-studio.netlify.app')).toBeUndefined();
  });
});
