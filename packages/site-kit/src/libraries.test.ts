import { expect, it } from 'vitest';
import { drillRoute, familyLibraries, planRoute, premiumUrl } from './libraries';
import { pathForRoute } from './routes';
import type { SiteConfig } from './types';

it('links all three live libraries across the family', () => {
  expect(familyLibraries({ id: 'rondopedia' }).map(({ name }) => name)).toEqual(['Rondopedia', 'Throwinpedia', 'Defensopedia']);
  expect(familyLibraries({ id: 'defensopedia' }).map(({ name }) => name)).toEqual(['Rondopedia', 'Throwinpedia', 'Defensopedia']);
});

it('has drill, plan and section addresses for the defending library', () => {
  expect(pathForRoute('pl', drillRoute('defence', 'lejek'))).toBe('/pl/cwiczenia/lejek/');
  expect(pathForRoute('en', planRoute('defence', 'new'))).toBe('/account/plans/new');
  expect(pathForRoute('es', { name: 'phase', phase: 'low' })).toBe('/es/fases/bloque-bajo/');
});

it('sends Premium to the Pass on a site without a price list', () => {
  const site = (pricing?: object) => ({ copy: { en: { pricing }, pl: { pricing } } }) as unknown as SiteConfig;
  expect(premiumUrl(site({}), 'pl')).toBe('/pl/premium/');
  expect(premiumUrl(site(), 'pl')).toBe('https://tacticsmadeclear.store/pl/pass/');
  expect(premiumUrl(site(), 'en')).toBe('https://tacticsmadeclear.store/pass/');
});
