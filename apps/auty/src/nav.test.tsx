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
