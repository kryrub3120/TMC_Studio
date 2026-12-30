import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodePng, handler, isLive } from '../admin-publish';

const png = Buffer.alloc(32);
Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png);
png.writeUInt32BE(1200, 16);
png.writeUInt32BE(630, 20);
const image = png.toString('base64');

const draft = {
  id: 'draft', kind: 'rondo', revision: 3, title: 'Rondo 4v2', description: 'Tajny opis', players: '6', zone: '10 × 10 m',
  steps: ['Krok'], coaching: ['a'], mistakes: ['b'], easier: ['c'], harder: ['d'], variants: [], access: 'premium',
  projectId: null, goal: 'possession', age: 'senior', level: 'advanced', format: '4v2', rondoType: 'classic',
  board: {
    version: '1.0.0', name: 'x', createdAt: '2026-01-01', updatedAt: '2026-01-01', currentStepIndex: 0,
    pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
    steps: [{ id: 's', name: 's', duration: 0, elements: [
      { id: 'p', type: 'player', team: 'home', number: 1, position: { x: 100, y: 100 } },
    ] }],
  },
};

const call = async (body: object, headers: Record<string, string> = { authorization: 'Bearer user-token' }) => {
  const result = await handler({
    httpMethod: 'POST', headers: { origin: 'https://admin.tmcstudio.app', ...headers }, body: JSON.stringify(body),
  } as never, {} as never);
  return { status: result!.statusCode, body: JSON.parse(result!.body!) };
};

describe('admin-publish', () => {
  let writes: { target: string; method: string; body: Record<string, unknown>; key: string }[];
  let builds: string[];
  let begin: () => Response;
  let owner: boolean;

  beforeEach(() => {
    writes = [];
    builds = [];
    owner = true;
    begin = () => Response.json({ code: 'R-501', draft });
    vi.stubEnv('SUPABASE_URL', 'https://db.example.org');
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');
    vi.stubEnv('NETLIFY_BUILD_HOOK_RONDO', 'https://api.netlify.com/build_hooks/rondo');
    vi.stubEnv('NETLIFY_BUILD_HOOK_AUTY', 'https://api.netlify.com/build_hooks/auty');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      const method = init.method ?? 'GET';
      if (url.hostname === 'api.netlify.com') {
        builds.push(url.pathname);
        return new Response('');
      }
      if (url.pathname.startsWith('/storage/')) return Response.json({ Id: 'id', Key: 'key' });
      const target = url.pathname.split('/').slice(3).join('/');
      const key = new Headers(init.headers).get('authorization') ?? '';
      if (target === 'rpc/admin_begin_publish') {
        expect(key).toBe('Bearer user-token');
        return begin();
      }
      if (target === 'rpc/admin_access') return Response.json({ owner, kinds: [] });
      if (method !== 'GET') {
        writes.push({ target, method, key, body: typeof init.body === 'string' ? JSON.parse(init.body) : {} });
        return Response.json(target === 'drills' ? { id: 'drill-id' } : []);
      }
      if (target === 'admin_publications') return Response.json([{ code: 'R-501', slug: 'rondo-4v2', status: 'published' }]);
      return Response.json([]);
    }));
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('publishes the stored draft and rebuilds only its site', async () => {
    const result = await call({ action: 'publish', draftId: 'draft', revision: 3, image });
    expect(result).toEqual({ status: 200, body: {
      code: 'R-501', slug: 'rondo-4v2', url: 'https://rondopedia.com/pl/ronda/rondo-4v2/', building: true,
    } });
    expect(builds).toEqual(['/build_hooks/rondo']);
    expect(writes.every((write) => write.key === 'Bearer service')).toBe(true);
    const text = writes.find((write) => write.target === 'drill_translations')!.body;
    expect(text).toMatchObject({ locale: 'pl', title: 'Rondo 4v2', is_complete: true, area: '10 × 10 m' });
    // The public teaser of a Premium drill never carries the instructions.
    expect(JSON.stringify(text)).not.toContain('Tajny opis');
    expect(writes.find((write) => write.target === 'drill_contents')!.body).toMatchObject({
      description: 'Tajny opis', steps: [{ n: 1, body: 'Krok' }],
    });
    // The drill goes public only after its dependent rows, then the publication is recorded.
    expect(writes[0]).toMatchObject({ target: 'drills', method: 'POST' });
    expect(writes[0]!.body).not.toHaveProperty('status');
    expect(writes.at(-1)).toMatchObject({ target: 'admin_publications', body: { status: 'published', revision: 3 } });
  });

  it('publishes a finished translation and keeps an unfinished one off the site', async () => {
    const en = { title: 'Rondo 4v2 EN', description: 'Secret text', zone: '10 × 10 m', steps: ['Step'], coaching: ['a'], mistakes: ['b'], easier: ['c'], harder: ['d'] };
    begin = () => Response.json({ code: 'R-501', draft: { ...draft, translations: { en, es: { ...en, title: 'Rondo ES', coaching: [''] } } } });
    expect((await call({ action: 'publish', draftId: 'draft', revision: 3, image })).status).toBe(200);
    const texts = writes.filter((write) => write.target === 'drill_translations').map((write) => write.body);
    expect(texts.map((text) => [text.locale, text.title, text.is_complete])).toEqual([
      ['pl', 'Rondo 4v2', true], ['en', 'Rondo 4v2 EN', true], ['es', 'Rondo ES', false],
    ]);
    expect(JSON.stringify(texts)).not.toContain('Secret text');
    expect(writes.find((write) => write.target === 'drill_contents' && write.body.locale === 'en')!.body)
      .toMatchObject({ description: 'Secret text', steps: [{ n: 1, body: 'Step' }], coaching_points: ['a'] });
  });

  it('writes nothing for a stranger, a stale draft or an incomplete one', async () => {
    expect((await call({ action: 'publish', draftId: 'draft', revision: 3, image }, {})).status).toBe(401);
    begin = () => Response.json({ code: '42501', message: '' }, { status: 403 });
    expect(await call({ action: 'publish', draftId: 'draft', revision: 3, image })).toMatchObject({ status: 403 });
    begin = () => Response.json({ code: '40001', message: '' }, { status: 409 });
    expect(await call({ action: 'publish', draftId: 'draft', revision: 2, image })).toMatchObject({ status: 409, body: { code: 'conflict' } });
    begin = () => Response.json({ code: 'R-501', draft: { ...draft, board: null, goal: '', players: '40' } });
    expect(await call({ action: 'publish', draftId: 'draft', revision: 3, image }))
      .toEqual({ status: 422, body: { code: 'incomplete', fields: ['goal', 'players', 'board'] } });
    owner = false;
    expect((await call({ action: 'unpublish', draftId: 'draft' })).status).toBe(403);
    expect((await call({ action: 'delete', draftId: 'draft' })).status).toBe(400);
    expect(writes).toEqual([]);
    expect(builds).toEqual([]);
  });

  it('says when the site was not rebuilt', async () => {
    vi.stubEnv('NETLIFY_BUILD_HOOK_RONDO', '');
    expect((await call({ action: 'unpublish', draftId: 'draft' })).body).toEqual({ building: false });
    expect(writes.map((write) => [write.target, write.body.status])).toEqual([['drills', 'draft'], ['admin_publications', 'hidden']]);
  });

  it('accepts only a 1200×630 PNG', () => {
    expect(decodePng(image)).toHaveLength(32);
    for (const value of [undefined, '', 'aaaa', Buffer.alloc(32).toString('base64')]) expect(() => decodePng(value)).toThrow();
  });

  it('recognises a rebuilt site by the date in its sitemap', () => {
    const url = 'https://rondopedia.com/pl/ronda/rondo-4v2/';
    const sitemap = `<url>\n<loc>${url}</loc>\n<lastmod>2026-12-22T10:00:00.123Z</lastmod>\n</url>`;
    expect(isLive(sitemap, url, '2026-12-22T10:00:00.123456+00:00')).toBe(true);
    expect(isLive(sitemap, url, '2026-12-22T10:00:01+00:00')).toBe(false);
    expect(isLive(sitemap, url.replace('4v2', '3v1'), '2026-12-22T10:00:00+00:00')).toBe(false);
  });
});
