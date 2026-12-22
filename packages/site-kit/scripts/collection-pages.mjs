import { readRows } from './library-index.mjs';

export async function loadCollectionPages({ indexes, library = 'rondo' }, env = process.env) {
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = env;
  if (!url && !key) return [];
  if (!url || !key) throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  const filters = { 'collections.library': `eq.${library}`, 'collections.access': 'eq.free', order: 'collection_id,position,drill_id' };
  const [collections, positions, explanations] = await Promise.all([
    readRows(url, key, 'collections', {
      select: 'id,access,age_groups,featured,cover_path,updated_at,collection_translations!inner(locale,slug,title,intro,seo_title,seo_description),collection_items(count)',
      library: `eq.${library}`, status: 'eq.ready', published_at: 'lte.now', order: 'sort,code',
    }),
    readRows(url, key, 'collection_items', {
      ...filters,
      select: 'collection_id,drill_id,position,drills!inner(code,access),collections!inner(access,library)',
    }),
    readRows(url, key, 'collection_items', {
      ...filters,
      'drills.access': 'eq.free',
      select: 'collection_id,drill_id,why,drills!inner(access),collections!inner(access,library)',
    }),
  ]);

  const positionByCollection = new Map();
  for (const row of positions) {
    if (row.collections.access !== 'free') continue;
    if (!positionByCollection.has(row.collection_id)) positionByCollection.set(row.collection_id, []);
    positionByCollection.get(row.collection_id).push(row);
  }
  const whyByItem = new Map(explanations.filter((item) => item.collections.access === 'free' && item.drills.access === 'free')
    .map((item) => [`${item.collection_id}:${item.drill_id}`, item.why]));
  const pages = [];
  for (const row of collections) {
    const cover = row.cover_path
      ? new URL(`/storage/v1/object/public/content-thumbs/${row.cover_path.split('/').map(encodeURIComponent).join('/')}`, url).href
      : null;
    const slugs = Object.fromEntries(row.collection_translations.map(({ locale, slug }) => [locale, slug]));
    const translated = {};
    for (const text of row.collection_translations) {
      const index = indexes?.[text.locale];
      const byCode = new Map(index?.drills.map((drill) => [drill.code, drill]));
      const items = row.access === 'free' ? (positionByCollection.get(row.id) ?? [])
        .sort((a, b) => a.position - b.position).flatMap((item) => {
          const drill = byCode.get(item.drills.code);
          if (!drill) return [];
          const why = item.drills.access === 'free' ? whyByItem.get(`${row.id}:${item.drill_id}`)?.[text.locale] : null;
          return [{ position: item.position, drill, why: typeof why === 'string' ? why : null }];
        }) : [];
      const summary = {
        access: row.access, ages: row.age_groups, featured: row.featured, cover,
        slug: text.slug, title: text.title, intro: text.intro,
        count: row.collection_items?.[0]?.count ?? items.length,
      };
      translated[text.locale] = {
        route: { name: 'collection', slug: text.slug },
        title: text.seo_title || text.title,
        description: text.seo_description || text.intro,
        lastModified: row.updated_at,
        image: cover,
        interactive: {
          name: 'collection',
          data: { collectionId: row.id, summary, slugs, items, ages: index?.labels.age ?? {}, cover: cover ?? items.find(({ drill }) => drill.thumbnail)?.drill.thumbnail ?? null },
        },
      };
    }
    pages.push(translated);
  }
  return pages;
}
