import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, test } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '../../..');
const searchDirs = [
  'packages/site-kit/src',
  'apps/rondo/src',
  'apps/auty/src',
  'apps/defenso/src',
  'apps/store/src',
];
// Dev-only kit preview page, not shipped to visitors.
const exclude = ['KitPreview.tsx'];

// Regex to catch aria-label|title|placeholder|alt="<Wielka litera><mała litera>..."
const regex = /(aria-label|title|placeholder|alt)=\s*"([A-Z]+[a-z0-9 ]+)"/g;

describe('UI attributes in site-kit, rondo, auty, and store', () => {
  searchDirs.forEach((dir) => {
    const absPath = resolve(rootDir, dir);
    const files = readdirSync(absPath, { recursive: true, encoding: 'utf-8' })
      .filter((file) => file.endsWith('.tsx') && !file.endsWith('.test.tsx')
        && !exclude.some((ex) => file.endsWith(ex)));

    files.forEach((file) => {
      test(`${file} has no hardcoded English text in attributes`, ({ expect }) => {
        const content = readFileSync(resolve(absPath, file), 'utf-8');
        const matches: string[] = [];

        let match;
        while ((match = regex.exec(content)) !== null) {
          matches.push(match[0]);
        }

        if (matches.length > 0) {
          expect.fail(`Found hardcoded English text in attributes: ${matches.join(', ')}`);
        }
      });
    });
  });
});
