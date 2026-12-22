import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SITE_LANGUAGES, pathForRoute, type SiteLanguage } from '@tmc/site-kit';
import { DefenceCollection, DefenceCollections, collectionsTranslation } from './DefenceCollections';
import { site } from './site';

const items = [
  { position: 2, drill: { id: 'b&2', code: 'D-002', slug: 'second', title: 'Drugie ćwiczenie', access: 'free', format: '4v4', area: 'Pole karne', thumbnail: null }, why: null },
  { position: 1, drill: { id: 'a/1', code: 'D-001', slug: 'first', title: 'Pierwsze ćwiczenie', access: 'premium', format: '5v5', area: null, thumbnail: null }, why: 'Zamyka podanie' },
];

const ages = { u15: 'U15' };

function renderCollection(language: SiteLanguage, access: 'free' | 'premium', drills = items) {
  const summary = { access, slug: 'blok', title: 'Blok obronny', intro: 'Opis kolekcji', ages: ['u15'], featured: false, cover: null, count: drills.length };
  const data = { summary, slugs: {}, items: drills, ages };
  return renderToStaticMarkup(<DefenceCollection site={site} language={language} data={data} />);
}

function renderList(language: SiteLanguage, entries: unknown[]) {
  return renderToStaticMarkup(<DefenceCollections site={site} language={language} data={{ entries, ages }} />);
}

const entry = (access: 'free' | 'premium') => ({
  slug: 'blok', title: 'Blok obronny', intro: 'Opis kolekcji', access, ages: ['u15'], featured: false, cover: null, count: 2,
});

it('links a free collection to localized drills and a new plan in position order', () => {
  const html = renderCollection('pl', 'free');
  expect(html).toContain('href="/pl/kolekcje/">Kolekcje</a>');
  expect(html).toContain('href="/pl/cwiczenia/first/">Pierwsze ćwiczenie</a>');
  expect(html).toContain('href="/pl/cwiczenia/second/">Drugie ćwiczenie</a>');
  expect(html).toContain('href="/pl/account/plans/new?drills=a%2F1,b%262">Zrób z tego plan treningu</a>');
  expect(html).toContain('Zamyka podanie');
  expect(html).toContain('Jak używać kolekcji');
  expect(html).not.toContain('Odblokuj kolekcję');
});

it.each(SITE_LANGUAGES)('localizes collection and drill links on the %s list and detail', (language) => {
  const index = renderList(language, [entry('free')]);
  const collectionHref = pathForRoute(language, { name: 'collection', slug: 'blok' });
  const collectionPaths = { en: '/collections/blok/', pl: '/pl/kolekcje/blok/', es: '/es/colecciones/blok/' };
  expect(collectionHref).toBe(collectionPaths[language]);
  expect(index).toContain(`href="${collectionHref}"`);
  expect(index).toContain(`href="${pathForRoute(language, { name: 'home' })}"`);
  const detail = renderCollection(language, 'free');
  const drillHref = pathForRoute(language, { name: 'defenceDrill', slug: 'first' });
  const drillPaths = { en: '/drills/first/', pl: '/pl/cwiczenia/first/', es: '/es/ejercicios/first/' };
  expect(drillHref).toBe(drillPaths[language]);
  expect(detail).toContain(`href="${drillHref}"`);
  const collectionsHref = pathForRoute(language, { name: 'collections' });
  expect(collectionsHref).toBe({ en: '/collections/', pl: '/pl/kolekcje/', es: '/es/colecciones/' }[language]);
  expect(detail).toContain(`href="${collectionsHref}"`);
});

it.each(SITE_LANGUAGES)('shows the empty state with no collections on the %s list', (language) => {
  const comingSoon = { en: 'Coming soon', pl: 'Wkrótce', es: 'Próximamente' };
  const collections = { en: 'Collections', pl: 'Kolekcje', es: 'Colecciones' };
  const html = renderList(language, []);
  expect(html).toContain(`>${collections[language]}</h1>`);
  expect(html).toContain(comingSoon[language]);
  expect(html).not.toContain(pathForRoute(language, { name: 'collection', slug: 'blok' }));
});

it('offers accessible access and age filters on the list', () => {
  const html = renderList('pl', [entry('free')]);
  expect(html).toContain('<legend class="mb-1.5 text-sm font-bold">Dostęp</legend>');
  expect(html).toContain('<legend class="mb-1.5 text-sm font-bold">Wiek</legend>');
  expect(html).toMatch(/aria-pressed="true"[^>]*>Wszystkie<\/button>/);
  expect(html).toMatch(/aria-pressed="false"[^>]*>Darmowe<\/button>/);
  expect(html).toMatch(/aria-pressed="false"[^>]*>Premium<\/button>/);
  expect(html).toMatch(/aria-pressed="false"[^>]*>U15<\/button>/);
  expect(html).toContain('aria-live="polite">1 kolekcja</h2>');
});

it.each(SITE_LANGUAGES)('sends a premium collection to the local premium page in %s', (language) => {
  const locked = {
    en: 'Unlock with Defensopedia Premium or TMC Pass',
    pl: 'Odblokuj kolekcję z Defensopedia Premium lub TMC Pass',
    es: 'Desbloquea la colección con Defensopedia Premium o TMC Pass',
  };
  const html = renderCollection(language, 'premium');
  const premiumHref = pathForRoute(language, { name: 'premium' });
  expect(premiumHref).toBe({ en: '/premium/', pl: '/pl/premium/', es: '/es/premium/' }[language]);
  expect(html).toContain(`href="${premiumHref}">${site.copy[language].nav.seePremium}</a>`);
  expect(html).toContain(locked[language]);
  expect(html).not.toContain(pathForRoute(language, { name: 'defenceDrill', slug: 'first' }));
  expect(html).not.toContain('?drills=');
});

it('keeps the collection page translation shape of Rondopedia', () => {
  for (const language of SITE_LANGUAGES) {
    const translation = collectionsTranslation(language);
    expect(translation.route).toEqual({ name: 'collections' });
    expect(translation.title.length).toBeGreaterThan(0);
    expect(translation.description.length).toBeGreaterThan(0);
    expect(translation.interactive).toEqual({ name: 'collections', data: { entries: [], ages: {} } });
  }
});
