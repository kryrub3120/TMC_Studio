import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { drillFixture } from './drill-fixture.mjs';
import { expect, it, vi } from 'vitest';
import { prerender } from '../scripts/prerender.mjs';

const run = promisify(execFile);
const repo = new URL('../../../', import.meta.url);

async function buildPages(app, folder, domain, options) {
  await run('pnpm', ['exec', 'vite', 'build', '--outDir', join(folder, 'dist')], { cwd: app });
  await run('pnpm', ['exec', 'vite', 'build', '--ssr', 'src/entry-server.tsx', '--outDir', join(folder, 'dist-ssr')], { cwd: app });
  await prerender(pathToFileURL(folder + '/'), options);
  const dist = join(folder, 'dist');
  const png = await readFile(join(dist, 'og.png'));
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

  const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
  const paths = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname);
  expect(paths).toContain('/');
  for (const path of paths) {
    const file = path.endsWith('/') ? path + 'index.html' : path + '.html';
    const html = await readFile(join(dist, file), 'utf8');
    const images = Array.from(html.matchAll(/<meta property="og:image" content="([^"]+)"/g), match => match[1]);
    expect(images, path).toEqual([expect.stringMatching(/^https:\/\/[^/]+\/.+/)]);
    expect(html, path).toContain('<meta name="twitter:card" content="summary_large_image"');
    const fallback = `https://${domain}/og.png`;
    if (path === '/') expect(images[0]).toBe(fallback);
    if (images[0] === fallback) {
      expect(html, path).toContain('<meta property="og:image:width" content="1200"');
      expect(html, path).toContain('<meta property="og:image:height" content="630"');
    }
  }
}

it('includes a share image on every indexed store page', async () => {
  const app = fileURLToPath(new URL('apps/store/', repo));
  const folder = await mkdtemp(join(app, '.prerender-test-'));
  try {
    await buildPages(app, folder, 'tacticsmadeclear.store');
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}, 45000);

it.each([
  { appName: 'rondo', library: 'rondo', code: 'R-001', domain: 'rondopedia.com', pl: 'pl/ronda', en: 'rondos' },
  { appName: 'auty', library: 'throwin', code: 'A-001', domain: 'throwinpedia.com', pl: 'pl/auty', en: 'throw-ins' },
])('builds the free $code card and publishes only the Premium teaser', async ({ appName, library, code, domain, pl, en }) => {
  const app = fileURLToPath(new URL(`apps/${appName}/`, repo));
  const folder = await mkdtemp(join(app, '.prerender-test-'));
  const { free, full, body, board } = await drillFixture(code, library);
  const secret = 'SYNTHETIC_PROTECTED_STEP';
  const premium = {
    ...free, id: 'premium', code: `${code[0]}-999`, access: 'premium', thumb_path: 'rondo/public-preview.svg',
    drill_translations: [{ locale: 'pl', slug: 'test-premium', title: 'Test Premium', summary: 'Publiczna zajawka', tags: [] }],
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
    await symlink(join(app, 'content'), join(folder, 'content'), 'dir');
    await buildPages(app, folder, domain, { library, drillPages: true, blog: library });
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
    expect(premiumHtml).toContain('<meta property="og:image" content="https://test.example/storage/v1/object/public/content-thumbs/rondo/public-preview.svg"');
    expect(premiumHtml).not.toContain('og:image:width');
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
