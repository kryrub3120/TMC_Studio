import { describe, expect, it } from 'vitest';
import { buildRedirects, buildRobots, buildSitemap } from '../scripts/seo.mjs';
import { buildSeoHead } from '../scripts/prerender.mjs';
import { getPrerenderPages } from './render';
import { pathForRoute, PRIVATE_PATHS } from './routes';
import { SITE_LANGUAGES } from './types';

const copy = { metaTitle: 'Home', metaDescription: 'Home description' };
const site = { domain: 'rondopedia.com', copy: { en: copy, pl: copy, es: copy } };
const pages = getPrerenderPages(site, [{
  en: {
    route: { name: 'rondo', slug: 'keep-ball' },
    title: 'Rondo & support',
    description: 'Move after passing',
    lastModified: '2026-12-10T12:15:00+01:00',
  },
  pl: {
    route: { name: 'rondo', slug: 'utrzymaj-pilke' },
    title: 'Utrzymaj piłkę',
    description: 'Ruch po podaniu',
  },
}, {
  pl: { route: { name: 'account' }, title: 'Konto', description: 'Ustawienia konta' },
}]);

describe('build metadata', () => {
  it('includes published dynamic translations and lastmod in the sitemap', () => {
    const sitemap = buildSitemap(pages);
    expect(sitemap).toContain('<loc>https://rondopedia.com/rondos/keep-ball/</loc>');
    expect(sitemap).toContain('<loc>https://rondopedia.com/pl/ronda/utrzymaj-pilke/</loc>');
    expect(sitemap).toContain('<lastmod>2026-12-10T11:15:00.000Z</lastmod>');
    expect(sitemap).not.toContain('/es/rondos/');
    expect(sitemap).not.toContain('/account');
  });

  it('sets canonical, index directives and escaped title in the page head', () => {
    expect(buildSeoHead(site, pages[3])).toContain('<title>Rondo &amp; support</title>');
    const account = pages.at(-1);
    expect(buildSeoHead(site, account)).toContain('content="noindex,nofollow"');
    expect(account.canonical).toBe('https://rondopedia.com/pl/account');
    expect(account.alternates).toEqual([]);
    const polish = buildSeoHead(site, pages[4]);
    expect(polish).toContain('hreflang="en" href="https://rondopedia.com/rondos/keep-ball/"');
    expect(polish).toContain('hreflang="x-default" href="https://rondopedia.com/rondos/keep-ball/"');
    expect(polish).not.toContain('hreflang="es"');
  });

  it('blocks technical route prefixes in each language', () => {
    expect(buildRobots(site, SITE_LANGUAGES, PRIVATE_PATHS)).toBe(
      'User-agent: *\nDisallow: /account\nDisallow: /print\nDisallow: /login\n'
      + 'Disallow: /pl/account\nDisallow: /pl/print\nDisallow: /pl/login\n'
      + 'Disallow: /es/account\nDisallow: /es/print\nDisallow: /es/login\n\n'
      + 'Sitemap: https://rondopedia.com/sitemap.xml\n',
    );
  });

  it('redirects aliases to the published translations without overriding live URLs', () => {
    expect(buildRedirects(pages, [
      { locale: 'pl', old_slug: 'gra-na-utrzymanie', slug: 'utrzymaj-pilke' },
      { locale: 'pl', old_slug: 'utrzymaj-pilke', slug: 'utrzymaj-pilke' },
      { locale: 'es', old_slug: 'rondo-viejo', slug: 'rondo-nuevo' },
      { locale: 'en', old_slug: '../login', slug: 'keep-ball' },
    ], pathForRoute)).toBe('/pl/ronda/gra-na-utrzymanie/ /pl/ronda/utrzymaj-pilke/ 301\n');
  });
});
