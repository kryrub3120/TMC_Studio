import { loadCollectionPages } from '@tmc/site-kit/collection-pages';
import { prerender } from '@tmc/site-kit/prerender';

async function collections({ indexes }) {
  const pages = await loadCollectionPages({ indexes });
  const translations = {};
  const collectionCounts = {};
  for (const [language, index] of Object.entries(indexes)) {
    const data = pages.flatMap((page) => page[language] ? [page[language].interactive.data] : []);
    collectionCounts[language] = data.length;
    translations[language] = {
      interactive: {
        name: 'collections',
        data: { entries: data.map(({ summary, cover }) => ({ ...summary, cover })), ages: index.labels.age ?? {} },
      },
    };
  }
  return { entries: pages, collectionCounts, updates: { collections: translations } };
}

await prerender(new URL('..', import.meta.url), { library: 'rondo', drillPages: true, loadPages: collections, blog: 'rondo' });
