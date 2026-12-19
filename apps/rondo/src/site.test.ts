import { describe, it, expect } from 'vitest';
import { site, kitCopy, homeCopy, rondoCardCopy, rondoLibraryCopy, rondoCollectionCopy } from './site';

describe('Key consistency and non-empty values', () => {
  const languages = ['en', 'pl', 'es'] as const;

  const checkKeys = (obj: Record<string, any>, path: string = '') => {
    for (const key in obj) {
      const currentPath = path ? `${path}.${key}` : key;
      if (typeof obj[key] === 'object' && obj[key] !== null) {
        checkKeys(obj[key], currentPath);
      } else if (obj[key] === '') {
        throw new Error(`Empty value found at ${currentPath}`);
      }
    }
  };

  it('should have the same keys in all languages for site.copy', () => {
    const enKeys = Object.keys(site.copy.en);
    const plKeys = Object.keys(site.copy.pl);
    const esKeys = Object.keys(site.copy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should have the same keys in all languages for kitCopy', () => {
    const enKeys = Object.keys(kitCopy.en);
    const plKeys = Object.keys(kitCopy.pl);
    const esKeys = Object.keys(kitCopy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should have the same keys in all languages for homeCopy', () => {
    const enKeys = Object.keys(homeCopy.en);
    const plKeys = Object.keys(homeCopy.pl);
    const esKeys = Object.keys(homeCopy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should have the same keys in all languages for rondoCardCopy', () => {
    const enKeys = Object.keys(rondoCardCopy.en);
    const plKeys = Object.keys(rondoCardCopy.pl);
    const esKeys = Object.keys(rondoCardCopy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should have the same keys in all languages for rondoLibraryCopy', () => {
    const enKeys = Object.keys(rondoLibraryCopy.en);
    const plKeys = Object.keys(rondoLibraryCopy.pl);
    const esKeys = Object.keys(rondoLibraryCopy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should have the same keys in all languages for rondoCollectionCopy', () => {
    const enKeys = Object.keys(rondoCollectionCopy.en);
    const plKeys = Object.keys(rondoCollectionCopy.pl);
    const esKeys = Object.keys(rondoCollectionCopy.es);
    expect(plKeys).toEqual(enKeys);
    expect(esKeys).toEqual(enKeys);
  });

  it('should not have empty values in any language', () => {
    languages.forEach(lang => {
      checkKeys(site.copy[lang]);
      checkKeys(kitCopy[lang]);
      checkKeys(homeCopy[lang]);
      checkKeys(rondoCardCopy[lang]);
      checkKeys(rondoLibraryCopy[lang]);
      checkKeys(rondoCollectionCopy[lang]);
    });
  });
});