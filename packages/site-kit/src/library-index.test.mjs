import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { writeLibraryIndexes } from '../scripts/library-index.mjs';

it('builds localized indexes from public metadata and omits unavailable translations', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'tmc-index-'));
  const drill = {
    id: 'test-drill-id', code: 'R-001', level: 'intermediate', access: 'premium', age_groups: ['u12_u13'], main_goal: 'possession',
    extra_goals: [], sort_weight: 1, thumb_path: 'rondo/R-001/premium-example.svg',
    rondo_details: { format: '4v2', players: 6, rondo_type: 'classic', positional: 'both' },
    drill_translations: [{ locale: 'pl', slug: 'rondo', title: 'Rondo', summary: 'Zajawka', area: null }],
    board_document: { private: true },
  };
  vi.stubGlobal('fetch', vi.fn(async (request, init) => {
    const url = new URL(request);
    expect(init.headers.apikey).toBe('anon');
    if (url.pathname.endsWith('/drills')) {
      expect(url.searchParams.get('drill_translations.is_complete')).toBe('eq.true');
      expect(url.searchParams.get('select')).not.toMatch(/board_document|drill_contents|drill_assets/);
      return Response.json(url.searchParams.get('offset') === '0' ? [drill] : []);
    }
    return Response.json(url.searchParams.get('offset') === '0'
      ? [{ list: 'age', code: 'u12_u13', label_pl: 'U12–U13', label_en: 'U12–U13', label_es: 'Sub-12 a Sub-13' },
        { list: 'positional', code: 'both', label_pl: 'Obie', label_en: 'Both', label_es: 'Ambos' }]
      : []);
  }));
  try {
    await writeLibraryIndexes(dist, 'rondo', ['pl', 'en', 'es'], {
      VITE_SUPABASE_URL: 'https://test.example', VITE_SUPABASE_ANON_KEY: 'anon',
    });
    const load = async (locale) => JSON.parse(await readFile(join(dist, 'data', `index.${locale}.json`), 'utf8'));
    const polish = await load('pl');
    expect(polish.drills).toEqual([expect.objectContaining({
      id: 'test-drill-id', code: 'R-001', access: 'premium', slug: 'rondo', type: 'classic', players: 6, positional: 'both', level: 'intermediate',
      thumbnail: 'https://test.example/storage/v1/object/public/content-thumbs/rondo/R-001/premium-example.svg',
    })]);
    expect(polish.drills[0]).not.toHaveProperty('board_document');
    expect((await load('en')).drills).toEqual([]);
    expect((await load('es')).labels.age.u12_u13).toBe('Sub-12 a Sub-13');
    expect((await load('es')).labels.positional.both).toBe('Ambos');
  } finally {
    vi.unstubAllGlobals();
    await rm(dist, { recursive: true, force: true });
  }
});
