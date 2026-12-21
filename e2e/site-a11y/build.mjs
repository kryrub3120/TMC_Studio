import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { prerender } from '../../packages/site-kit/scripts/prerender.mjs';
import { drillFixture } from '../../packages/site-kit/src/drill-fixture.mjs';

// Keep synthetic sessions and content out of the deployable dist directories.
process.env.VITE_SUPABASE_URL = 'http://localhost:55888';
process.env.VITE_SUPABASE_ANON_KEY = 'test';
for (const app of ['rondo', 'auty', 'defenso', 'store']) {
  const cwd = join(process.cwd(), 'apps', app);
  const output = join(cwd, 'test-results', 'a11y');
  const build = (dir, ...args) => execFileSync('pnpm', [
    'exec', 'vite', 'build', '--outDir', join(output, dir), ...args,
  ], { cwd, stdio: 'inherit' });
  build('dist');
  build('dist-ssr', '--ssr', 'src/entry-server.tsx');
  const library = { rondo: 'rondo', auty: 'throwin', defenso: 'defence' }[app];
  const fixture = library && await drillFixture({ rondo: 'R-001', throwin: 'A-001', defence: 'D-001' }[library], library);
  if (fixture) {
    const es = JSON.parse(await readFile(new URL(`../../content/translations/${library === 'defence' ? 'D-901' : fixture.free.code}.es.json`, import.meta.url), 'utf8'));
    const text = { locale: 'es', slug: 'ejercicio-4v2', title: es.title, summary: es.summary, tags: [] };
    fixture.free.drill_translations.push(text);
    fixture.full.drill_translations.push({ ...text, drill_contents: { ...fixture.body, ...es } });
  }
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async request => {
      const url = new URL(request);
      if (!fixture || !url.pathname.endsWith('/drills') || url.searchParams.get('offset') !== '0') {
        return Response.json([]);
      }
      return Response.json([url.searchParams.get('select').includes('board_document') ? fixture.full : fixture.free]);
    };
    await prerender(pathToFileURL(output + '/'), { library, drillPages: !!library });
  } finally {
    globalThis.fetch = original;
  }
}
