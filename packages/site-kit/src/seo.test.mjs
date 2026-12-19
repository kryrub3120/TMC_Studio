import { describe, expect, it } from 'vitest';
import { buildRedirects, buildRobots, buildSitemap } from '../scripts/seo.mjs';
import { buildSeoHead } from '../scripts/prerender.mjs';
import { isSampleDrill } from '../scripts/drill-pages.mjs';
import { getPrerenderPages } from './render';
import { pathForRoute, PRIVATE_PATHS } from './routes';
import { SITE_LANGUAGES } from './types';

const copy = {
  metaTitle: 'Home',
  metaDescription: 'Home description',
  pricing: { metaTitle: 'Pricing', metaDescription: 'Plans' },
};
const site = { domain: 'rondopedia.com', copy: { en: copy, pl: copy, es: copy } };
const pages = getPrerenderPages(site, [{
  en: {
    route: { name: 'rondo', slug: 'keep-ball' },
    title: 'Rondo & support',
    description: 'Move after passing',
    lastModified: '2026-12-10T12:15:00+01:00',
  },
  pl: {
    route: { name: 'rondo', slug: 'utrzymaj-pilke' },
    title: 'Utrzymaj piłkę',
    description: 'Ruch po podaniu',
  },
}, {
  pl: { route: { name: 'account' }, title: 'Konto', description: 'Ustawienia konta' },
}]);

const pageFor = (language, name) => pages.find((page) => page.language === language && page.route.name === name);

describe('build metadata', () => {
  it('includes published dynamic translations and lastmod in the sitemap', () => {
    const sitemap = buildSitemap(pages);
    expect(sitemap).toContain('<loc>https://rondopedia.com/rondos/keep-ball/</loc>');
    expect(sitemap).toContain('<loc>https://rondopedia.com/pl/ronda/utrzymaj-pilke/</loc>');
    expect(sitemap).toContain('<lastmod>2026-12-10T11:15:00.000Z</lastmod>');
    expect(sitemap).not.toContain('/es/rondos/');
    expect(sitemap).not.toContain('/account');
  });

  it('sets canonical, index directives and escaped title in the page head', () => {
    expect(buildSeoHead(site, pageFor('en', 'rondo'))).toContain('<title>Rondo &amp; support</title>');
    const account = pageFor('pl', 'account');
    expect(buildSeoHead(site, account)).toContain('content="noindex,nofollow"');
    expect(account.canonical).toBe('https://rondopedia.com/pl/account');
    expect(account.alternates).toEqual([]);
    const polish = buildSeoHead(site, pageFor('pl', 'rondo'));
    expect(polish).toContain('hreflang="en" href="https://rondopedia.com/rondos/keep-ball/"');
    expect(polish).toContain('hreflang="x-default" href="https://rondopedia.com/rondos/keep-ball/"');
    expect(polish).not.toContain('hreflang="es"');
  });

  it('keeps sample drill pages out of the sitemap and search engines', () => {
    const [en, pl] = getPrerenderPages(site, [{
      en: { route: { name: 'rondo', slug: 'sample-rondo' }, title: 'Sample', description: 'Sample', noindex: true },
      pl: { route: { name: 'rondo', slug: 'przyklad-rondo' }, title: 'Przykład', description: 'Przykład', noindex: true },
    }]).filter((page) => page.route.name === 'rondo');
    expect(isSampleDrill('R-901')).toBe(true);
    expect(isSampleDrill('A-904')).toBe(true);
    expect(isSampleDrill('R-001')).toBe(false);
    expect(en.indexable).toBe(false);
    expect(en).not.toHaveProperty('noindex');
    expect(pl.alternates).toEqual([]);
    expect(buildSeoHead(site, pl)).toContain('content="noindex,nofollow"');
    expect(buildSitemap([en, pl])).not.toContain('<loc>');
  });

  it('publishes the pricing page in every language with its own metadata', () => {
    const premium = pages.filter((page) => page.route.name === 'premium');
    expect(premium.map((page) => page.path)).toEqual([
      '/premium/', '/pl/premium/', '/es/premium/',
    ]);
    expect(premium.every((page) => page.indexable)).toBe(true);
    expect(premium.every((page) => page.title === 'Pricing')).toBe(true);
    expect(buildSitemap(pages)).toContain('<loc>https://rondopedia.com/pl/premium/</loc>');
  });

  it('publishes the FAQ page with FAQPage structured data and a sitemap entry', () => {
    const faq = {
      metaTitle: 'FAQ', metaDescription: 'Answers', navLabel: 'FAQ', title: 'Questions', body: 'Body',
      sections: [{ title: 'Basics', items: [{ question: 'Is it free?', answer: 'Yes, <all> of it.' }] }],
      contactTitle: 'More', contactBody: 'Write to {email}.',
    };
    const faqSite = { domain: 'rondopedia.com', copy: { en: { ...copy, faq }, pl: { ...copy, faq }, es: { ...copy, faq } } };
    const faqPages = getPrerenderPages(faqSite);
    const english = faqPages.find((page) => page.route.name === 'faq' && page.language === 'en');
    expect(faqPages.filter((page) => page.route.name === 'faq').map((page) => page.path))
      .toEqual(['/faq/', '/pl/faq/', '/es/preguntas-frecuentes/']);
    expect(buildSitemap(faqPages)).toContain('<loc>https://rondopedia.com/es/preguntas-frecuentes/</loc>');
    const head = buildSeoHead(faqSite, english);
    const json = JSON.parse(head.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1].replaceAll('\\u003c', '<'));
    expect(json).toMatchObject({
      '@type': 'FAQPage',
      mainEntity: [{ '@type': 'Question', name: 'Is it free?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, <all> of it.' } }],
    });
    expect(head).not.toContain('<all>');

    // A site that renders the FAQ in its own frame registers it once, not twice.
    const own = getPrerenderPages(faqSite, [{ en: { route: { name: 'faq' }, title: 'Own', description: 'Own' } }]);
    expect(own.filter((page) => page.route.name === 'faq').map((page) => page.title)).toEqual(['Own']);
  });

  it('blocks technical route prefixes in each language', () => {
    expect(buildRobots(site, SITE_LANGUAGES, PRIVATE_PATHS)).toBe(
      'User-agent: *\nDisallow: /account\nDisallow: /print\nDisallow: /login\nDisallow: /auth/callback\n'
      + 'Disallow: /pl/account\nDisallow: /pl/print\nDisallow: /pl/login\nDisallow: /pl/auth/callback\n'
      + 'Disallow: /es/account\nDisallow: /es/print\nDisallow: /es/login\nDisallow: /es/auth/callback\n\n'
      + 'Sitemap: https://rondopedia.com/sitemap.xml\n',
    );
  });

  it('redirects aliases to the published translations without overriding live URLs', () => {
    expect(buildRedirects(pages, [
      { locale: 'pl', old_slug: 'gra-na-utrzymanie', slug: 'utrzymaj-pilke' },
      { locale: 'pl', old_slug: 'utrzymaj-pilke', slug: 'utrzymaj-pilke' },
      { locale: 'es', old_slug: 'rondo-viejo', slug: 'rondo-nuevo' },
      { locale: 'en', old_slug: '../login', slug: 'keep-ball' },
    ], pathForRoute)).toBe(
      '/pl/account /pl/account.html 200\n'
      + '/es/* /es/404.html 404\n'
      + '/pl/* /pl/404.html 404\n'
      + '/pl/ronda/gra-na-utrzymanie/ /pl/ronda/utrzymaj-pilke/ 301\n',
    );
  });

  it('serves a 404 page per language and keeps English on the root file', () => {
    const redirects = buildRedirects(pages, [], pathForRoute, SITE_LANGUAGES);
    expect(redirects).toBe('/pl/account /pl/account.html 200\n/es/* /es/404.html 404\n/pl/* /pl/404.html 404\n');
    expect(redirects).not.toContain('/en/*');
  });

  it('redirects a renamed article from its old slug, diacritics included', () => {
    const article = getPrerenderPages(site, [{
      es: { route: { name: 'article', slug: 'perder-el-balon-tras-un-saque' }, title: 'Balón', description: 'Salir' },
    }]);
    const redirects = buildRedirects(article, [
      { locale: 'es', old_slug: 'perder-el-balón-tras-un-saque', slug: 'perder-el-balon-tras-un-saque', route: 'article' },
    ], pathForRoute, SITE_LANGUAGES);
    // Both the encoded and the decoded form reach the new address.
    expect(redirects).toContain('/es/blog/perder-el-bal%C3%B3n-tras-un-saque/ /es/blog/perder-el-balon-tras-un-saque/ 301');
    expect(redirects).toContain('/es/blog/perder-el-balón-tras-un-saque/ /es/blog/perder-el-balon-tras-un-saque/ 301');
  });

  it('ignores an article alias that would escape its path segment', () => {
    const article = getPrerenderPages(site, [{
      es: { route: { name: 'article', slug: 'perder-el-balon-tras-un-saque' }, title: 'Balón', description: 'Salir' },
    }]);
    const redirects = buildRedirects(article, [
      { locale: 'es', old_slug: '../login', slug: 'perder-el-balon-tras-un-saque', route: 'article' },
    ], pathForRoute, SITE_LANGUAGES);
    expect(redirects).not.toContain('301');
  });
});
