import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { prerender } from '../../packages/site-kit/scripts/prerender.mjs';

const run = promisify(execFile);

// CI builds without Supabase. Prerender populated libraries and cards separately
// so test content never goes into the deployable dist directories.
await Promise.all(['rondo', 'auty'].map(async app => {
  const cwd = join(process.cwd(), 'apps', app);
  const dir = join(cwd, 'test-results', 'axe');
  await run('pnpm', ['exec', 'vite', 'build', '--outDir', join(dir, 'dist')], { cwd });
  await run('pnpm', ['exec', 'vite', 'build', '--ssr', 'src/entry-server.tsx', '--outDir', join(dir, 'dist-ssr')], { cwd });
}));

process.env.VITE_SUPABASE_URL = 'https://fixture.test';
process.env.VITE_SUPABASE_ANON_KEY = 'anon';
globalThis.fetch = async url => {
  if (!url.pathname.endsWith('/drills') || url.searchParams.get('offset') !== '0') return Response.json([]);
  const rondo = url.searchParams.get('library') === 'eq.rondo';
  return Response.json([{
    id: 'free', code: rondo ? 'R-001' : 'A-001', access: 'free', age_groups: ['u12_u13'],
    main_goal: 'possession', extra_goals: [], level: 'intermediate', sort_weight: 1,
    rondo_details: { format: '4v2', players: 6, rondo_type: 'classic' },
    throwin_details: { zone: 'high', players_in_action: 4, solution_type: 'long' },
    drill_translations: ['en', 'pl', 'es'].map(locale => ({
      locale, slug: 'fixture', title: '4v2', summary: '10 × 10 m', tags: [],
      drill_contents: {
        description: '4v2', setup: '10 × 10 m', steps: [{ n: 1, body: 'A → B' }],
        roles: [], easier: [], harder: [], variants: [], coaching_points: [], mistakes: [],
      },
    })),
  }]);
};
for (const [app, library] of [['rondo', 'rondo'], ['auty', 'throwin']]) {
  await prerender(pathToFileURL(join(process.cwd(), 'apps', app, 'test-results/axe/')), { library, drillPages: true });
}
