import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SiteChrome } from '@tmc/site-kit';
import { site } from './config';

it('uses localized home anchors and marks only zones on a zone page', () => {
  const route = { name: 'zone', zone: 'high' } as const;
  const links = site.menu!('pl', route, 0);
  expect(links.map(link => link.label)).toEqual(['Auty', 'Strefy', 'Plan na mecz', 'Blog', 'Premium']);
  expect(links.map(link => link.href)).toEqual([
    '/pl/#results', '/pl/#throwin-zones', '/pl/account/match-plans/new', '/pl/blog/', '/pl/premium/',
  ]);
  expect(links.filter(link => link.current).map(link => link.label)).toEqual(['Strefy']);
  const html = renderToStaticMarkup(<SiteChrome site={site} language="pl" route={route}>Test</SiteChrome>);
  expect(html.match(/href="\/pl\/#throwin-zones" aria-current="page"/g)).toHaveLength(3);
});

const matchPlanNav = [
  {
    language: 'en',
    labels: ['Throw-ins', 'Zones', 'Match plan', 'Blog', 'Premium'],
    hrefs: ['/#results', '/#throwin-zones', '/account/match-plans/new', '/blog/', '/premium/'],
    currentLabel: 'Match plan',
    currentHref: '/account/match-plans/new',
  },
  {
    language: 'es',
    labels: ['Saques', 'Zonas', 'Plan de partido', 'Blog', 'Premium'],
    hrefs: ['/es/#results', '/es/#throwin-zones', '/es/account/match-plans/new', '/es/blog/', '/es/premium/'],
    currentLabel: 'Plan de partido',
    currentHref: '/es/account/match-plans/new',
  },
] as const;

it.each(matchPlanNav)('localizes menu and marks only the plan on a matchPlan page in $language', ({
  language, labels, hrefs, currentLabel, currentHref,
}) => {
  const route = { name: 'matchPlan', id: 'match-day' } as const;
  const links = site.menu!(language, route, 0);
  expect(links.map(link => link.label)).toEqual(labels);
  expect(links.map(link => link.href)).toEqual(hrefs);
  expect(links.filter(link => link.current).map(link => link.label)).toEqual([currentLabel]);
  expect(links.filter(link => link.current).map(link => link.href)).toEqual([currentHref]);
  const html = renderToStaticMarkup(<SiteChrome site={site} language={language} route={route}>Test</SiteChrome>);
  expect(html.split(`href="${currentHref}" aria-current="page"`)).toHaveLength(4);
});
