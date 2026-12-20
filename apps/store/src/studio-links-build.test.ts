import { readFile } from 'node:fs/promises';
import { pathForRoute, SITE_LANGUAGES, type SiteLanguage } from '@tmc/site-kit';
import { describe, expect, it } from 'vitest';

const dist = new URL('../dist/', import.meta.url);

const LEGAL_SEGMENTS = new Set(['legal', 'prawne', 'cookies', 'terms', 'privacy', 'refunds', 'company', 'dane-firmy']);

/** Links to a host, including a bare origin such as href="https://tmcstudio.app". */
function linksTo(html: string, host: string): URL[] {
  const pattern = new RegExp(`href="(https://${host.replaceAll('.', '\\.')}(?:[/?#][^"]*)?)"`, 'g');
  return [...html.matchAll(pattern)]
    .map((match) => new URL(match[1].replaceAll('&amp;', '&')));
}

function isLegal(url: URL): boolean {
  return url.pathname.split('/').some((segment) => LEGAL_SEGMENTS.has(segment));
}

function pageFile(path: string): string {
  return `${path.replace(/^\//, '')}index.html`;
}

const MAIN_PAGE_PATHS = new Set(SITE_LANGUAGES.map((language) => pathForRoute(language, { name: 'home' })));

// UX-9a: every link from the store into TMC Studio carries the page language
// (TMC Studio reads ?lang=) and the store as UTM source.
describe('links into TMC Studio from the store build', () => {
  it.each(SITE_LANGUAGES)('%s home and Pass pages keep the language', async (language) => {
    const prefix = language === 'en' ? '' : `${language}/`;
    for (const page of [prefix, `${prefix}pass/`]) {
      const html = await readFile(new URL(`${page}index.html`, dist), 'utf8');
      const links = [...html.matchAll(/href="(https:\/\/tmcstudio\.app\/[^"]*)"/g)]
        .map((match) => match[1].replaceAll('&amp;', '&'))
        // The cookie policy of TMC Studio is a document, not an entry into the app.
        .filter((href) => !href.includes('/cookies'));
      expect(links.length, page).toBeGreaterThan(0);
      for (const href of links) {
        const url = new URL(href);
        expect(url.searchParams.get('lang'), href).toBe(language);
        expect(url.searchParams.get('utm_source'), href).toBeTruthy();
      }
    }
  });

  // DS-17: the product cards and footer on the home and About pages all enter the
  // three products with the current store language.
  it.each(SITE_LANGUAGES)('%s home and About pages enter TMC Studio with language and UTM source', async (language) => {
    for (const route of [{ name: 'home' }, { name: 'about' }] as const) {
      const path = pathForRoute(language, route);
      const html = await readFile(new URL(pageFile(path), dist), 'utf8');
      const links = linksTo(html, 'tmcstudio.app')
        .filter((url) => !isLegal(url) && url.pathname === '/');
      expect(links.length, path).toBeGreaterThan(0);
      for (const url of links) {
        expect(url.searchParams.get('lang'), url.href).toBe(language);
        expect(url.searchParams.get('utm_source'), url.href).toBe('tacticsmadeclear.store');
      }
    }
  });

  it.each(SITE_LANGUAGES)('%s home and About pages link to the Rondopedia and Throwinpedia main pages', async (language) => {
    const expectedPath: Record<SiteLanguage, string> = { en: '/', pl: '/pl/', es: '/es/' };
    for (const route of [{ name: 'home' }, { name: 'about' }] as const) {
      const path = pathForRoute(language, route);
      const html = await readFile(new URL(pageFile(path), dist), 'utf8');
      for (const host of ['rondopedia.com', 'throwinpedia.com']) {
        const links = linksTo(html, host)
          .filter((url) => !isLegal(url) && MAIN_PAGE_PATHS.has(url.pathname));
        expect(links.length, `${host} on ${path}`).toBeGreaterThan(0);
        for (const url of links) {
          expect(url.pathname, url.href).toBe(expectedPath[language]);
        }
      }
    }
  });
});
