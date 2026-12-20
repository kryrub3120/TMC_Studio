import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { pathForRoute, SITE_LANGUAGES } from '@tmc/site-kit';
import { describe, expect, it } from 'vitest';
import { legalDocuments } from './site';

const dist = new URL('../dist/', import.meta.url);

function footerLinks(html: string, page: string): string[] {
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  expect(footer, `${page} has a footer`).toBeDefined();
  return [...footer!.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((match) => match[1]);
}

describe('footer links in the store build', () => {
  for (const language of SITE_LANGUAGES) {
    const prefix = language === 'en' ? '' : `${language}/`;
    for (const page of [prefix, `${prefix}pass/`]) {
      const pageName = page === prefix ? 'home' : 'Pass';
      it(`${language} ${pageName} footer links to the five legal documents and FAQ`, async () => {
        const html = await readFile(new URL(`${page}index.html`, dist), 'utf8');
        const links = footerLinks(html, `${language} ${pageName}`);
        expect(legalDocuments).toHaveLength(5);

        const targets = [
          ...legalDocuments.map((document) => pathForRoute(language, { name: 'legal', document })),
          pathForRoute(language, { name: 'faq' }),
        ];
        for (const target of targets) {
          expect(links, `${language} ${pageName} footer`).toContain(target);
          expect(existsSync(new URL(`${target.slice(1)}index.html`, dist)), target).toBe(true);
        }
      });
    }
  }
});
