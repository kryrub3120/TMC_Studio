import { loadCollectionPages } from '@tmc/site-kit/collection-pages';
import { prerender } from '@tmc/site-kit/prerender';

async function collections({ indexes }) {
  const pages = await loadCollectionPages({ indexes, library: 'defence' });
  // The starter collection contains only published, free examples from this locale.
  const copy = {
    pl: ['trzy-wysokosci-obrony', 'Trzy wysokości obrony', 'Od wysokiego pressingu przez blok średni do obrony przed polem karnym.'],
    en: ['three-defensive-blocks', 'Three defensive blocks', 'Move from a high press to a mid block and then defend the box in a low block.'],
    es: ['tres-alturas-de-defensa', 'Tres alturas de defensa', 'Pasa de la presión alta al bloque medio y termina en bloque bajo junto al área.'],
  };
  const starter = {};
  const slugs = {};
  for (const [language, index] of Object.entries(indexes)) {
    const [slug, title, intro] = copy[language];
    const drills = ['D-902', 'D-904', 'D-906'].map(code => index.drills.find(d => d.code === code && d.access === 'free'));
    if (drills.some(d => !d) || pages.some(page => page[language]?.route.slug === slug)) continue;
    slugs[language] = slug;
    const cover = drills[0].thumbnail;
    const ages = [...new Set(drills.flatMap(d => d.ages))];
    const summary = { slug, title, intro, ages, cover, access: 'free', count: drills.length, featured: true };
    const items = drills.map((drill, i) => ({ drill, position: i + 1, why: null }));
    starter[language] = {
      route: { name: 'collection', slug }, title, description: intro,
      interactive: { name: 'collection', data: { summary, slugs, items, cover, ages: index.labels.age ?? {} } },
    };
  }
  if (Object.keys(starter).length) pages.push(starter);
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

await prerender(new URL('..', import.meta.url), { library: 'defence', drillPages: true, loadPages: collections, blog: 'defence' });
