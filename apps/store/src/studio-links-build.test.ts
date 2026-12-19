import { readFile } from 'node:fs/promises';
import { SITE_LANGUAGES } from '@tmc/site-kit';
import { describe, expect, it } from 'vitest';

const dist = new URL('../dist/', import.meta.url);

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
});
