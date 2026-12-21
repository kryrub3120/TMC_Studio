import { describe, expect, it } from 'vitest';
// @ts-expect-error — plain ESM script without type declarations
import { CATEGORIES, LANGUAGES, SITES, baseUrls, belowThreshold, homePath, scoresOf, summarize } from '../check-lighthouse.mjs';

describe('check-lighthouse', () => {
  it('covers the four content sites and every language', () => {
    expect(SITES.map((site: { id: string }) => site.id)).toEqual(['rondo', 'auty', 'defenso', 'store']);
    expect(SITES.map((site: { domain: string }) => site.domain)).toEqual([
      'rondopedia.com', 'throwinpedia.com', 'defensopedia.com', 'tacticsmadeclear.store',
    ]);
    expect(LANGUAGES).toEqual(['en', 'pl', 'es']);
    expect(CATEGORIES).toEqual(['seo', 'accessibility']);
  });

  it('puts English at the root and prefixes the other languages', () => {
    expect(homePath('en')).toBe('/');
    expect(homePath('pl')).toBe('/pl/');
    expect(homePath('es')).toBe('/es/');
  });

  it('rounds the category scores to whole points', () => {
    expect(scoresOf({ categories: { seo: { score: 0.996 }, accessibility: { score: 0.95 } } }))
      .toEqual({ seo: 100, accessibility: 95 });
  });

  it('treats a missing category as zero so a broken run cannot pass', () => {
    expect(scoresOf({ categories: { seo: { score: 1 } } })).toEqual({ seo: 100, accessibility: 0 });
    expect(scoresOf({})).toEqual({ seo: 0, accessibility: 0 });
  });

  it('fails only the categories below the threshold', () => {
    expect(belowThreshold({ seo: 100, accessibility: 94 }, 95)).toEqual(['accessibility']);
    expect(belowThreshold({ seo: 95, accessibility: 95 }, 95)).toEqual([]);
    expect(belowThreshold({ seo: 100, accessibility: 100 }, 101)).toEqual(['seo', 'accessibility']);
  });

  it('summarizes every page and lists the failures', () => {
    const { lines, failures } = summarize([
      { domain: 'rondopedia.com', path: '/', scores: { seo: 100, accessibility: 100 } },
      { domain: 'throwinpedia.com', path: '/pl/', scores: { seo: 100, accessibility: 92 } },
    ], 95);
    expect(lines.map((line: { failed: boolean }) => line.failed)).toEqual([false, true]);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('throwinpedia.com/pl/');
    expect(failures[0]).toContain('below 95: accessibility');
  });

  it('audits the local dist when no base URL is given', () => {
    expect(baseUrls(undefined, SITES)).toBeNull();
  });

  it('reuses one base URL for every selected site', () => {
    expect(baseUrls('https://rondopedia.com', SITES)).toEqual([
      ...SITES.map(() => 'https://rondopedia.com'),
    ]);
    expect(baseUrls('https://rondopedia.com', SITES.slice(0, 1))).toEqual(['https://rondopedia.com']);
  });

  it('maps one base URL per site in SITES order and trims trailing slashes', () => {
    expect(baseUrls(' https://rondopedia.com/ , https://throwinpedia.com,https://defensopedia.com,https://tacticsmadeclear.store// ', SITES))
      .toEqual(['https://rondopedia.com', 'https://throwinpedia.com', 'https://defensopedia.com', 'https://tacticsmadeclear.store']);
  });

  it('rejects a base URL list that does not match the selected sites', () => {
    expect(() => baseUrls('https://a.example,https://b.example', SITES)).toThrow(/expects 1 or 4 origins/);
    expect(() => baseUrls(' , ', SITES)).toThrow(/at least one origin/);
  });
});
