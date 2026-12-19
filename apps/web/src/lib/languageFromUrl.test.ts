import { describe, expect, it } from 'vitest';
import { languageFromSearch, rememberLanguageFromUrl } from './languageFromUrl';

function memory() {
  const values = new Map<string, string>();
  return {
    values,
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    } as unknown as Storage,
  };
}

describe('language from ?lang=', () => {
  it('accepts the three site languages', () => {
    expect(languageFromSearch('?lang=es&utm_source=throwinpedia.com')).toBe('es');
    expect(languageFromSearch('?lang=pl')).toBe('pl');
    expect(languageFromSearch('?lang=en')).toBe('en');
  });

  it('ignores missing or unknown values', () => {
    expect(languageFromSearch('')).toBeNull();
    expect(languageFromSearch('?lang=xx')).toBeNull();
    expect(languageFromSearch('?lang=ES')).toBeNull();
  });

  it('saves a valid language as the user choice', () => {
    const { values, storage } = memory();
    expect(rememberLanguageFromUrl('?lang=es', storage)).toBe('es');
    expect(values.get('tmc-language')).toBe('es');
  });

  it('keeps the saved choice when the link has no valid language', () => {
    const { values, storage } = memory();
    values.set('tmc-language', 'pl');
    expect(rememberLanguageFromUrl('?lang=xx', storage)).toBeNull();
    expect(values.get('tmc-language')).toBe('pl');
  });
});
