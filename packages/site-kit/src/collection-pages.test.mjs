import { expect, it, vi } from 'vitest';
import { loadCollectionPages } from '../scripts/collection-pages.mjs';

it('orders collection items and keeps Premium explanations out of page data', async () => {
  const free = { access: 'free', library: 'rondo' };
  const premium = { access: 'premium', library: 'rondo' };
  const protectedText = 'SYNTHETIC_PROTECTED_EXPLANATION';
  const position = (collection_id, drill_id, position, code, collection, access) => ({
    collection_id, drill_id, position, collections: collection, drills: { code, access },
  });
  const fixtures = [
    position('free', 'first', 2, 'R-001', free, 'free'),
    position('free', 'second', 1, 'R-002', free, 'free'),
    position('free', 'premium', 3, 'R-003', free, 'premium'),
    position('premium', 'first', 1, 'R-001', premium, 'free'),
  ];
  vi.stubGlobal('fetch', vi.fn(async (request) => {
    const url = new URL(request);
    if (url.searchParams.get('offset') !== '0') return Response.json([]);
    if (url.pathname.endsWith('/collections')) return Response.json([
      { id: 'free', access: 'free', collection_translations: [
        { locale: 'pl', slug: 'darmowa', title: 'Kolekcja testowa', intro: 'Opis publiczny' },
      ] },
      { id: 'premium', access: 'premium', collection_translations: [
        { locale: 'pl', slug: 'premium', title: 'Kolekcja Premium', intro: 'Zajawka publiczna' },
      ] },
    ]);
    expect(url.searchParams.get('collections.access')).toBe('eq.free');
    if (!url.searchParams.get('select').includes('why')) return Response.json(fixtures);
    expect(url.searchParams.get('drills.access')).toBe('eq.free');
    return Response.json(fixtures.map((item, index) => ({
      ...item, why: { pl: ['Drugi etap', 'Pierwszy etap', protectedText, protectedText][index] },
    })));
  }));

  try {
    const drills = ['R-001', 'R-002', 'R-003'].map((code) => ({ code }));
    const pages = await loadCollectionPages({ indexes: { pl: { drills, labels: {} } } }, {
      VITE_SUPABASE_URL: 'https://test.example', VITE_SUPABASE_ANON_KEY: 'anon',
    });
    const [publicPage, premiumPage] = pages.map((page) => page.pl.interactive.data);
    expect(publicPage.items.map(({ drill }) => drill.code)).toEqual(['R-002', 'R-001', 'R-003']);
    expect(publicPage.items[0].why).toBe('Pierwszy etap');
    expect(publicPage.items[2].why).toBeNull();
    expect(premiumPage.items).toEqual([]);
    expect(JSON.stringify(pages)).not.toContain(protectedText);
  } finally {
    vi.unstubAllGlobals();
  }
});
