import { describe, expect, it } from 'vitest';
import * as copy from './site';

/**
 * Every text block of the site exists in English, Polish and Spanish with the
 * same keys at every level and no empty string. A missing key shows English or
 * `undefined` to Polish or Spanish readers.
 */
type Tree = { [key: string]: unknown };
const LANGS = ['en', 'pl', 'es'] as const;

function leaves(value: unknown, prefix = '', out = new Map<string, unknown>()): Map<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value as Tree)) leaves(child, prefix ? `${prefix}.${key}` : key, out);
  } else if (Array.isArray(value)) {
    value.forEach((child, i) => leaves(child, `${prefix}[${i}]`, out));
  } else {
    out.set(prefix, value);
  }
  return out;
}

function isPerLanguage(value: unknown): value is Record<(typeof LANGS)[number], unknown> {
  return !!value && typeof value === 'object' && LANGS.every((lang) => lang in (value as Tree));
}

const blocks: [string, Record<(typeof LANGS)[number], unknown>][] = [];
for (const [name, value] of Object.entries(copy)) {
  if (isPerLanguage(value)) blocks.push([name, value]);
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Tree)) {
      if (isPerLanguage(child)) blocks.push([`${name}.${key}`, child]);
    }
  }
}

describe('site copy', () => {
  it('has per-language blocks to check', () => {
    expect(blocks.length).toBeGreaterThan(0);
  });

  it.each(blocks)('%s has the same keys in pl and es as in en', (_name, block) => {
    const en = [...leaves(block.en).keys()].sort();
    expect([...leaves(block.pl).keys()].sort()).toEqual(en);
    expect([...leaves(block.es).keys()].sort()).toEqual(en);
  });

  it.each(blocks)('%s has no empty strings', (_name, block) => {
    for (const lang of LANGS) {
      const empty = [...leaves(block[lang])].filter(([, v]) => typeof v === 'string' && v.trim() === '').map(([k]) => `${lang}.${k}`);
      expect(empty).toEqual([]);
    }
  });
});
