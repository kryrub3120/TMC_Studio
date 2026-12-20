import { describe, expect, it } from 'vitest';
import { CONTENT_SITE_RETURN_KEY, contentSiteReturnFrom, readContentSiteReturn, rememberContentSiteReturn } from './contentSiteReturn';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => { data.delete(key); },
    setItem: (key, value) => { data.set(key, value); },
  };
}

describe('contentSiteReturnFrom', () => {
  it('goes back to the drill page the coach came from', () => {
    expect(contentSiteReturnFrom('?lang=pl&utm_source=rondopedia.com', 'https://rondopedia.com/pl/rondo/r-001/', 'pl'))
      .toEqual({ name: 'Rondopedia', href: 'https://rondopedia.com/pl/rondo/r-001/' });
  });

  it('falls back to the home page in the link language when only the origin is sent', () => {
    expect(contentSiteReturnFrom('?lang=es&utm_source=throwinpedia.com', 'https://throwinpedia.com/', 'es'))
      .toEqual({ name: 'Throwinpedia', href: 'https://throwinpedia.com/es/' });
    expect(contentSiteReturnFrom('?utm_source=rondopedia.com', '', 'en'))
      .toEqual({ name: 'Rondopedia', href: 'https://rondopedia.com/' });
  });

  it('ignores a referrer from another site and unknown sources', () => {
    expect(contentSiteReturnFrom('?lang=pl&utm_source=rondopedia.com', 'https://evil.example/pl/', 'pl')?.href)
      .toBe('https://rondopedia.com/pl/');
    expect(contentSiteReturnFrom('?utm_source=evil.example', 'https://evil.example/x', 'pl')).toBeNull();
    expect(contentSiteReturnFrom('?utm_source=tacticsmadeclear.store', '', 'pl')).toBeNull();
    expect(contentSiteReturnFrom('', 'https://rondopedia.com/pl/', 'pl')).toBeNull();
  });
});

describe('from: the drill page that sent the coach', () => {
  it('goes back to that page even when the referrer is only the origin', () => {
    expect(contentSiteReturnFrom('?lang=pl&utm_source=rondopedia.com&from=%2Fpl%2Fronda%2Fprzyklad%2F', 'https://rondopedia.com/', 'pl'))
      .toEqual({ name: 'Rondopedia', href: 'https://rondopedia.com/pl/ronda/przyklad/' });
    expect(contentSiteReturnFrom('?utm_source=throwinpedia.com&from=/es/saques/x/', '', 'es')?.href)
      .toBe('https://throwinpedia.com/es/saques/x/');
  });

  it('never leaves the site named in utm_source', () => {
    for (const from of ['//evil.example/x', '/\\evil.example', 'https://evil.example/', 'javascript:alert(1)', '/a b']) {
      expect(contentSiteReturnFrom(`?utm_source=rondopedia.com&from=${encodeURIComponent(from)}`, '', 'pl')?.href)
        .toBe('https://rondopedia.com/pl/');
    }
  });
});

describe('remember / read', () => {
  it('keeps the link for the visit and rejects tampered values', () => {
    const storage = memoryStorage();
    rememberContentSiteReturn('?lang=pl&utm_source=rondopedia.com', '', 'pl', storage);
    expect(readContentSiteReturn(storage)).toEqual({ name: 'Rondopedia', href: 'https://rondopedia.com/pl/' });

    storage.setItem(CONTENT_SITE_RETURN_KEY, JSON.stringify({ name: 'Rondopedia', href: 'javascript:alert(1)' }));
    expect(readContentSiteReturn(storage)).toBeNull();
    storage.setItem(CONTENT_SITE_RETURN_KEY, JSON.stringify({ name: 'Rondopedia', href: 'https://evil.example/' }));
    expect(readContentSiteReturn(storage)).toBeNull();
  });
});
