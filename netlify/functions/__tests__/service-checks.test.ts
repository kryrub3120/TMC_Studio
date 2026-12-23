import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runChecks } from '../_serviceChecks';

describe('service checks', () => {
  let recorded: { service: string; state: string; detail?: object }[];
  let sitemap: string;
  let expired: number;

  beforeEach(() => {
    recorded = [];
    expired = 0;
    sitemap = '<urlset><url><loc>https://rondopedia.com/pl/ronda/a/</loc><lastmod>2026-01-01T00:00:00Z</lastmod></url></urlset>';
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
    vi.stubEnv('STRIPE_ADMIN_READONLY_KEY', '');
    vi.stubEnv('POSTMARK_SERVER_TOKEN', '');
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith('/rpc/expire_access_grants')) {
        expired += 1;
        return Response.json(0);
      }
      if (url.pathname.endsWith('/rpc/record_service_checks')) {
        recorded = JSON.parse(String(init.body)).p_results;
        return new Response(null, { status: 204 });
      }
      if (url.pathname.endsWith('/admin_publications')) return Response.json([{ code: 'R-501', slug: 'a' }]);
      if (url.pathname.endsWith('/drills')) return Response.json([{ code: 'R-501', updated_at: '2026-06-01T00:00:00Z' }]);
      if (url.pathname.endsWith('/sitemap.xml')) return new Response(sitemap);
      if (url.hostname === 'throwinpedia.com') return new Response('', { status: 502 });
      if (url.hostname === 'defensopedia.com') throw new Error('timeout');
      return new Response(url.pathname.endsWith('/profiles') ? null : '{}', { status: 200 });
    }));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('marks broken and outdated sites and never invents a result without a key', async () => {
    await runChecks();
    expect(expired).toBe(1);
    const state = Object.fromEntries(recorded.map((item) => [item.service, item.state]));
    expect(state).toEqual({
      'site:tmc': 'ok', 'site:rondo': 'warn', 'site:throwin': 'down', 'site:defence': 'down', 'site:store': 'ok',
      supabase: 'ok', stripe: 'unknown', postmark: 'unknown',
    });
  });
});
