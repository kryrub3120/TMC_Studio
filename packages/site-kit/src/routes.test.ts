import { describe, expect, it } from 'vitest';
import { alternatesFor, languageFromPath, pathForLanguage, tmcStudioUrl } from './routes';

const site = { domain: 'rondopedia.com' };

describe('site routes', () => {
  it('puts English at the root and prefixes other languages', () => {
    expect(pathForLanguage('en')).toBe('/');
    expect(pathForLanguage('pl')).toBe('/pl/');
    expect(pathForLanguage('es')).toBe('/es/');
  });

  it('reads the language back from a path', () => {
    expect(languageFromPath('/')).toBe('en');
    expect(languageFromPath('/pl/')).toBe('pl');
    expect(languageFromPath('/es')).toBe('es');
    expect(languageFromPath('/en/')).toBe('en');
    expect(languageFromPath('/unknown/')).toBe('en');
  });

  it('lists every language and x-default as hreflang alternates', () => {
    expect(alternatesFor(site)).toEqual([
      { hreflang: 'en', href: 'https://rondopedia.com/' },
      { hreflang: 'pl', href: 'https://rondopedia.com/pl/' },
      { hreflang: 'es', href: 'https://rondopedia.com/es/' },
      { hreflang: 'x-default', href: 'https://rondopedia.com/' },
    ]);
  });

  it('tags links to TMC Studio with the referring site', () => {
    const url = new URL(tmcStudioUrl(site, 'pl'));
    expect(url.origin).toBe('https://tmcstudio.app');
    expect(url.searchParams.get('utm_source')).toBe('rondopedia.com');
    expect(url.searchParams.get('utm_campaign')).toBe('drawn_in_tmc');
    expect(url.searchParams.get('lang')).toBe('pl');
  });
});
