/**
 * Every translation key must exist in English, Polish and Spanish with a
 * non-empty string (CLAUDE.md invariant 4). A missing key shows the raw key
 * or English text to Polish and Spanish users.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { en } from '../../../packages/ui/src/locales/en';
import { pl } from '../../../packages/ui/src/locales/pl';
import { es } from '../../../packages/ui/src/locales/es';

type Tree = { [key: string]: string | Tree };

function leaves(tree: Tree, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, value);
    else for (const [k, v] of leaves(value, path)) out.set(k, v);
  }
  return out;
}

const base = leaves(en as unknown as Tree);

describe.each([
  ['pl', pl],
  ['es', es],
])('%s translations', (_lang, locale) => {
  const translated = leaves(locale as unknown as Tree);

  it('have every English key', () => {
    expect([...base.keys()].filter((key) => !translated.has(key))).toEqual([]);
  });

  it('have no keys that English does not have', () => {
    expect([...translated.keys()].filter((key) => !base.has(key))).toEqual([]);
  });

  it('have no empty strings', () => {
    expect([...translated].filter(([, value]) => value.trim() === '').map(([key]) => key)).toEqual([]);
  });

  it('keep the same {{placeholders}}', () => {
    const vars = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort().join(',');
    const mismatched = [...base]
      .filter(([key, value]) => translated.has(key) && vars(value) !== vars(translated.get(key)!))
      .map(([key]) => key);
    expect(mismatched).toEqual([]);
  });
});

/** Literal keys passed to t('...') anywhere in apps/web/src (template keys with ${} are skipped). */
function literalKeys(dir: string, out = new Map<string, string>()): Map<string, string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      literalKeys(path, out);
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      for (const match of readFileSync(path, 'utf8').matchAll(/\bt\(\s*(['"])([A-Za-z0-9_.]+)\1/g)) {
        out.set(match[2], path);
      }
    }
  }
  return out;
}

describe('t() keys used in apps/web/src', () => {
  it('all exist in English', () => {
    const missing = [...literalKeys(join(__dirname))].filter(([key]) => !base.has(key));
    expect(missing).toEqual([]);
  });
});

/**
 * English words typed straight into aria-label, title or placeholder are read
 * out or shown in English to Polish and Spanish users. Use t('...') instead.
 */
function hardcodedAttributes(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      hardcodedAttributes(path, out);
    } else if (/\.tsx$/.test(name) && !/\.test\.tsx$/.test(name)) {
      for (const match of readFileSync(path, 'utf8').matchAll(/\b(?:aria-label|title|placeholder)="[A-Z][a-z][^"]*"/g)) {
        out.push(`${path}: ${match[0]}`);
      }
    }
  }
  return out;
}

describe('UI attributes in apps/web and packages/ui', () => {
  it('have no hardcoded English text', () => {
    const found = [
      ...hardcodedAttributes(join(__dirname)),
      ...hardcodedAttributes(join(__dirname, '../../../packages/ui/src')),
    ];
    expect(found).toEqual([]);
  });
});

describe('limit dialog wording', () => {
  // Test produkcji 19.12: okno limitu gościa mówiło „trybu Guest” po polsku i hiszpańsku.
  it.each([
    ['pl', pl],
    ['es', es],
  ])('%s limits never say "Guest"', (_lang, locale) => {
    for (const [key, value] of leaves(locale.limits as unknown as Tree)) {
      expect(value, `limits.${key}`).not.toMatch(/\bGuest\b/);
    }
  });
});
