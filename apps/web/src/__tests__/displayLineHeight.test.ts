import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const pages = new URL('../pages/', import.meta.url);

it('keeps room for Polish descenders in Anton display headings', () => {
  const studio = readFileSync(new URL('public-identity.css', pages), 'utf8');
  const sites = readFileSync(new URL('../../../../packages/site-kit/src/identity.css', import.meta.url), 'utf8');
  expect(studio).toMatch(/\.tmc-public\s+\.tmc-display\s*\{[^}]*line-height:\s*1\.12\s*!important;/);
  expect(sites).toMatch(/\.kit-display\s*\{[^}]*line-height:\s*1\.12;/);
});

it('avoids tight line-height utilities on Studio display headings', () => {
  for (const file of readdirSync(pages).filter(name => name.endsWith('.tsx'))) {
    const source = readFileSync(new URL(file, pages), 'utf8');
    for (const [classes] of source.matchAll(/className="[^"]*\btmc-display\b[^"]*"/g)) {
      expect(classes, file).not.toMatch(/leading-(?:none|\[1\.0\d\])/);
    }
  }
});
