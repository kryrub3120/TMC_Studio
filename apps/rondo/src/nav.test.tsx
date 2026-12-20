import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SiteChrome } from '@tmc/site-kit';
import { site } from './config';
import { RondoHome } from './RondoHome';
import { RondoCollections } from './RondoCollections';
import { homeCopy } from './site';

it('keeps the collection section active in the header, disclosure and bottom bar', () => {
  const route = { name: 'collection', slug: 'test' } as const;
  const links = site.menu!('pl', route, 1);
  expect(links.map(link => link.label)).toEqual(['Ronda', 'Kolekcje', 'Plan treningu', 'Blog', 'Premium']);
  expect(links.filter(link => link.current).map(link => link.label)).toEqual(['Kolekcje']);
  const html = renderToStaticMarkup(
    <SiteChrome site={{ ...site, collectionCounts: { pl: 1 } }} language="pl" route={route}>Test</SiteChrome>,
  );
  expect(html.match(/href="\/pl\/kolekcje\/" aria-current="page"/g)).toHaveLength(3);
  const footer = html.split('<footer')[1].split('</footer>')[0];
  const hrefs = footer.match(/href="[^"]+"/g)!;
  expect(new Set(hrefs).size).toBe(hrefs.length);
});

it.each([
  ['en', 'Coming soon', '/collections/'],
  ['pl', 'Wkrótce', '/pl/kolekcje/'],
  ['es', 'Próximamente', '/es/colecciones/'],
] as const)('uses the published collection count for %s', (language, message, href) => {
  const home = (count: number) => renderToStaticMarkup(
    <RondoHome site={{ ...site, collectionCounts: { [language]: count } }} language={language} />,
  );
  const empty = home(0);
  expect(empty).not.toContain(`href="${href}"`);
  const footer = empty.split('<footer')[1].split('</footer>')[0];
  const hrefs = footer.match(/href="[^"]+"/g)!;
  expect(new Set(hrefs).size).toBe(hrefs.length);
  expect(empty).not.toContain(homeCopy[language].collectionsTitle);
  expect(home(1)).toContain(homeCopy[language].collectionsTitle);
  const list = renderToStaticMarkup(
    <RondoCollections site={site} language={language} data={{ entries: [], ages: {} }} />,
  );
  expect(list).toContain(message);
  expect(list).not.toContain('aria-live="polite"');
});

const planMenu = [
  ['en', 'Training planner', '/account/plans/new', 'Collections', '/collections/'],
  ['es', 'Plan de entrenamiento', '/es/account/plans/new', 'Colecciones', '/es/colecciones/'],
] as const;

it.each(planMenu)('links the training plan and collections in %s', (language, planLabel, planHref, collectionsLabel, collectionsHref) => {
  const route = { name: 'rondos' } as const;
  const withoutCollections = site.menu!(language, route, 0);
  expect(withoutCollections).toHaveLength(4);
  expect(withoutCollections.find(link => link.label === planLabel)).toMatchObject({ href: planHref, current: false });
  expect(withoutCollections.map(link => link.href)).not.toContain(collectionsHref);

  const withCollections = site.menu!(language, route, 1);
  expect(withCollections).toHaveLength(5);
  expect(withCollections.find(link => link.label === planLabel)).toMatchObject({ href: planHref, current: false });
  expect(withCollections.find(link => link.label === collectionsLabel)).toMatchObject({ href: collectionsHref, current: false });
});

it.each(planMenu)('keeps only the training plan active on its route in %s', (language, planLabel, planHref) => {
  const route = { name: 'trainingPlan', id: 'new' } as const;
  const links = site.menu!(language, route, 1);
  expect(links.find(link => link.label === planLabel)).toMatchObject({ href: planHref, current: true });
  expect(links.filter(link => link.current).map(link => link.label)).toEqual([planLabel]);

  const html = renderToStaticMarkup(
    <SiteChrome site={{ ...site, collectionCounts: { en: 1, pl: 1, es: 1 } }} language={language} route={route}>Test</SiteChrome>,
  );
  expect(html.match(new RegExp(`href="${planHref}" aria-current="page"`, 'g'))).toHaveLength(3);
});
