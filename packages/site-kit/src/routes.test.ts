import { describe, expect, it } from 'vitest';
import { alternatesFor, languageFromPath, pathForLanguage, pathForRoute, isIndexableRoute, tmcStudioUrl, type SiteRoute } from './routes';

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
    expect(url.pathname).toBe('/board');
    expect(url.searchParams.get('utm_source')).toBe('rondopedia.com');
    expect(url.searchParams.get('utm_medium')).toBe('referral');
    expect(url.searchParams.get('utm_campaign')).toBe('drawn_in_tmc');
    expect(url.searchParams.get('lang')).toBe('pl');
  });
});

const cases: [SiteRoute, string, string, string][] = [
  [{ name: 'home' }, '/', '/pl/', '/es/'],
  [{ name: 'rondos' }, '/rondos/', '/pl/ronda/', '/es/rondos/'],
  [{ name: 'rondo', slug: '4v2' }, '/rondos/4v2/', '/pl/ronda/4v2/', '/es/rondos/4v2/'],
  [{ name: 'collections' }, '/collections/', '/pl/kolekcje/', '/es/colecciones/'],
  [{ name: 'collection', slug: 'u12' }, '/collections/u12/', '/pl/kolekcje/u12/', '/es/colecciones/u12/'],
  [{ name: 'zone', zone: 'high' }, '/zones/high/', '/pl/strefy/wysoka/', '/es/zonas/alta/'],
  [{ name: 'zone', zone: 'middle' }, '/zones/middle/', '/pl/strefy/srednia/', '/es/zonas/media/'],
  [{ name: 'zone', zone: 'low' }, '/zones/low/', '/pl/strefy/niska/', '/es/zonas/baja/'],
  [{ name: 'zone', zone: 'ultra_low' }, '/zones/ultra-low/', '/pl/strefy/ultraniska/', '/es/zonas/ultrabaja/'],
  [{ name: 'throwIn', slug: 'two' }, '/throw-ins/two/', '/pl/auty/two/', '/es/saques/two/'],
  [{ name: 'blog' }, '/blog/', '/pl/blog/', '/es/blog/'],
  [{ name: 'article', slug: 'possession' }, '/blog/possession/', '/pl/blog/possession/', '/es/blog/possession/'],
  [{ name: 'premium' }, '/premium/', '/pl/premium/', '/es/premium/'],
  [{ name: 'about' }, '/about/', '/pl/o-mnie/', '/es/sobre-mi/'],
  [{ name: 'faq' }, '/faq/', '/pl/faq/', '/es/preguntas-frecuentes/'],
  [{ name: 'ebook', slug: 'season' }, '/ebooks/season/', '/pl/e-booki/season/', '/es/ebooks/season/'],
  [{ name: 'pass' }, '/pass/', '/pl/pass/', '/es/pass/'],
  [{ name: 'legal', document: 'terms' }, '/legal/terms/', '/pl/prawne/regulamin/', '/es/legal/terms/'],
  [{ name: 'legal', document: 'privacy' }, '/legal/privacy/', '/pl/prawne/prywatnosc/', '/es/legal/privacy/'],
  [{ name: 'legal', document: 'cookies' }, '/legal/cookies/', '/pl/prawne/cookies/', '/es/legal/cookies/'],
  [{ name: 'legal', document: 'refunds' }, '/legal/refunds/', '/pl/prawne/zwroty/', '/es/legal/refunds/'],
  [{ name: 'legal', document: 'company' }, '/legal/company/', '/pl/prawne/dane-firmy/', '/es/legal/company/'],
  [{ name: 'login' }, '/login', '/pl/login', '/es/login'],
  [{ name: 'authCallback' }, '/auth/callback', '/auth/callback', '/auth/callback'],
  [{ name: 'account' }, '/account', '/pl/account', '/es/account'],
  [{ name: 'trainingPlan', id: 'one' }, '/account/plans/one', '/pl/account/plans/one', '/es/account/plans/one'],
  [{ name: 'matchPlan', id: 'one' }, '/account/match-plans/one', '/pl/account/match-plans/one', '/es/account/match-plans/one'],
  [{ name: 'print', code: 'R-001' }, '/print/r-001', '/pl/print/r-001', '/es/print/r-001'],
  [{ name: 'printPlan', id: 'one' }, '/print/plan/one', '/pl/print/plan/one', '/es/print/plan/one'],
  [{ name: 'welcome' }, '/welcome', '/pl/welcome', '/es/welcome'],
  [{ name: 'notFound' }, '/404.html', '/404.html', '/404.html'],
];

describe('the implementation plan route map', () => {
  it.each(cases)('localizes %j', (route, en, pl, es) => {
    expect(pathForRoute('en', route)).toBe(en);
    expect(pathForRoute('pl', route)).toBe(pl);
    expect(pathForRoute('es', route)).toBe(es);
  });

  it('marks technical pages as noindex', () => {
    expect(cases.filter(([route]) => !isIndexableRoute(route)).map(([route]) => route.name)).toEqual([
      'login', 'authCallback', 'account', 'trainingPlan', 'matchPlan', 'print', 'printPlan', 'welcome', 'notFound',
    ]);
  });

  it('uses the slug of each published translation and omits unavailable languages', () => {
    expect(alternatesFor(site, {
      en: { name: 'rondo', slug: 'possession' },
      pl: { name: 'rondo', slug: 'utrzymanie' },
    })).toEqual([
      { hreflang: 'en', href: 'https://rondopedia.com/rondos/possession/' },
      { hreflang: 'pl', href: 'https://rondopedia.com/pl/ronda/utrzymanie/' },
      { hreflang: 'x-default', href: 'https://rondopedia.com/rondos/possession/' },
    ]);
    expect(alternatesFor(site, { pl: { name: 'rondos' } }).map((link) => link.hreflang)).toEqual(['pl']);
  });

  it('rejects segments that could change the URL hierarchy', () => {
    expect(() => pathForRoute('en', { name: 'rondo', slug: '../login' })).toThrow();
    expect(pathForRoute('en', { name: 'rondo', slug: 'a?goal=b' })).toBe('/rondos/a%3Fgoal%3Db/');
  });
});
