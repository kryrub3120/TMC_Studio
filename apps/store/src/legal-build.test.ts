import { readFile } from 'node:fs/promises';
import { LEGAL_PATHS, SITE_LANGUAGES } from '@tmc/site-kit';
import { LEGAL_VERSION } from '@tmc/ui/legal-details';
import { describe, expect, it } from 'vitest';

const dist = new URL('../dist/', import.meta.url);

describe('legal links from the content-site footers', () => {
  for (const language of SITE_LANGUAGES) {
    it.each(LEGAL_PATHS[language])('serves %s as a localized document in the store build', async (path) => {
      const html = await readFile(new URL(`${path}index.html`, dist), 'utf8');

      expect(html).toContain(`<html lang="${language}">`);
      expect(html).toContain(`<link rel="canonical" href="https://tacticsmadeclear.store/${path}"`);
      expect(html).toContain(`<time dateTime="${LEGAL_VERSION}">`);
      expect(html).toContain('<article class="legal-document">');
    });
  }
});
