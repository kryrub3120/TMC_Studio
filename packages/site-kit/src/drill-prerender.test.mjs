import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createDocument } from '@tmc/core';
import { expect, it, vi } from 'vitest';
import { prerender } from '../scripts/prerender.mjs';

const run = promisify(execFile);
const repo = new URL('../../../', import.meta.url);

it.each([
  { appName: 'rondo', library: 'rondo', code: 'R-001', domain: 'rondopedia.com', pl: 'pl/ronda', en: 'rondos' },
  { appName: 'auty', library: 'throwin', code: 'A-001', domain: 'throwinpedia.com', pl: 'pl/auty', en: 'throw-ins' },
])('builds the free $code card and publishes only the Premium teaser', async ({ appName, library, code, domain, pl, en }) => {
  const app = fileURLToPath(new URL(`apps/${appName}/`, repo));
  const folder = await mkdtemp(join(app, '.prerender-test-'));
  const fixture = JSON.parse(await readFile(new URL(`packages/content/src/__fixtures__/${code}.json`, repo), 'utf8'));
  const free = {
    id: 'free', code, access: 'free', level: 'intermediate', age_groups: ['u12_u13'],
    main_goal: 'possession', extra_goals: [], sort_weight: 1, updated_at: '2026-12-10T00:00:00Z',
    throwin_details: { zone: 'high', players_in_action: Number(fixture['Zawodnicy w akcji']), solution_type: 'long' },
    rondo_details: { format: fixture.Format, players: Number(fixture['Liczba graczy']), rondo_type: 'classic' },
    drill_translations: [
      { locale: 'pl', slug: 'dziadek-4v2', title: fixture['Nazwa PL'], summary: 'Publiczny opis', tags: [] },
      { locale: 'en', slug: 'classic-4v2', title: fixture['Name EN'], summary: 'Public summary', tags: [] },
    ],
  };
  const secret = 'SYNTHETIC_PROTECTED_STEP';
  const premium = {
    ...free, id: 'premium', code: `${code[0]}-999`, access: 'premium', thumb_path: 'rondo/public-preview.svg',
    drill_translations: [{ locale: 'pl', slug: 'test-premium', title: 'Test Premium', summary: 'Publiczna zajawka', tags: [] }],
  };
  const body = {
    description: fixture['Opis i zasady (PL)'] ?? fixture['Ustawienie wyjściowe'],
    setup: fixture['Ustawienie wyjściowe'], signal: fixture['Sygnał (kod)'],
    steps: library === 'rondo' ? [] : [{ n: 1, body: fixture['Przebieg krok po kroku (PL)'].split(' 2)')[0].slice(3) }],
    roles: [], easier: [], harder: [], variants: [],
    coaching_points: (fixture['Punkty coachingowe'] ?? '').split('; ').filter(Boolean),
    mistakes: (fixture['Typowe błędy'] ?? '').split('; ').filter(Boolean),
  };
  const board = createDocument(code);
  const full = {
    ...free,
    drill_translations: free.drill_translations.map((text) => ({ ...text, drill_contents: body })),
    drill_assets: { board_document: board },
  };
  const privateRow = {
    ...premium,
    drill_translations: [{ ...premium.drill_translations[0], drill_contents: { ...body, steps: [{ n: 1, body: secret }] } }],
    drill_assets: { board_document: { ...board, name: secret } },
  };

  vi.stubEnv('VITE_SUPABASE_URL', 'https://test.example');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon');
  vi.stubGlobal('fetch', vi.fn(async (request, init) => {
    const url = new URL(request);
    expect(init.headers.apikey).toBe('anon');
    if (url.searchParams.get('offset') !== '0') return Response.json([]);
    const select = url.searchParams.get('select');
    if (url.pathname.endsWith('/drills')) {
      if (select.includes('board_document')) {
        expect(url.searchParams.get('access')).toBe('eq.free');
        return Response.json([full, privateRow]);
      }
      expect(select).not.toContain('drill_contents');
      return Response.json([free, premium]);
    }
    if (url.pathname.endsWith('/drill_slug_aliases')) {
      return Response.json([{ locale: 'pl', old_slug: 'stary-rondo', drill: { translations: [free.drill_translations[0]] } }]);
    }
    return Response.json([]);
  }));

  try {
    await run('pnpm', ['exec', 'vite', 'build', '--outDir', join(folder, 'dist')], { cwd: app });
    await run('pnpm', ['exec', 'vite', 'build', '--ssr', 'src/entry-server.tsx', '--outDir', join(folder, 'dist-ssr')], { cwd: app });
    await prerender(pathToFileURL(folder + '/'), { library, drillPages: true });
    const read = (file) => readFile(join(folder, 'dist', file), 'utf8');
    const freeHtml = await read(`${pl}/dziadek-4v2/index.html`);
    expect(freeHtml).toContain(body.description);
    if (library === 'rondo') expect(freeHtml).toContain(body.coaching_points[0]);
    else {
      expect(freeHtml).toContain(body.signal);
      expect(freeHtml).toContain(body.steps[0].body);
    }
    expect(freeHtml).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(freeHtml).toContain(`hreflang="en" href="https://${domain}/${en}/classic-4v2/"`);
    expect(freeHtml).toContain('hreflang="x-default"');
    expect(freeHtml).not.toContain('hreflang="es"');
    const premiumHtml = await read(`${pl}/test-premium/index.html`);
    expect(premiumHtml).toContain('Publiczna zajawka');
    expect(premiumHtml).toContain('id="site-page"');
    expect(premiumHtml).not.toMatch(new RegExp(`${secret}|board_document|coaching_points`));
    expect(await read('sitemap.xml')).toContain(`https://${domain}/${pl}/test-premium/`);
    expect(await read('_redirects')).toContain(`/${pl}/stary-rondo/ /${pl}/dziadek-4v2/ 301`);
    const robots = await read('robots.txt');
    for (const prefix of ['', '/pl', '/es']) {
      for (const path of ['account', 'print', 'login']) expect(robots).toContain(`Disallow: ${prefix}/${path}\n`);
    }
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(folder, { recursive: true, force: true });
  }
}, 45000);
