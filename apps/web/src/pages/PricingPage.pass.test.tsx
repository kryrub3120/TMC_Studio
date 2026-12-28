/**
 * DS-32 (AV-7): the public pricing page advertises the Pass and links to the
 * store site (different domain) with UTM attribution.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LanguageProvider, type Language } from '@tmc/ui';
import { en } from '../../../../packages/ui/src/locales/en';
import { pl } from '../../../../packages/ui/src/locales/pl';
import { es } from '../../../../packages/ui/src/locales/es';
import { PricingPage, passStoreUrl } from './PricingPage';

function renderPricing(language: Language): string {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <MemoryRouter initialEntries={['/pricing']}>
        <PricingPage />
      </MemoryRouter>
    </LanguageProvider>,
  );
}

describe('PricingPage Pass section', () => {
  it('builds the store Pass URL for every language', () => {
    expect(passStoreUrl('pl')).toBe('https://tacticsmadeclear.store/pl/pass/?utm_source=tmcstudio.app&utm_medium=pricing');
    expect(passStoreUrl('en')).toBe('https://tacticsmadeclear.store/pass/?utm_source=tmcstudio.app&utm_medium=pricing');
    expect(passStoreUrl('es')).toBe('https://tacticsmadeclear.store/es/pass/?utm_source=tmcstudio.app&utm_medium=pricing');
  });

  it('renders the Pass card with the store link and Polish monthly price', () => {
    const html = renderPricing('pl');
    expect(html).toContain('Korzystasz z Rondopedii, Throwinpedii lub Defensopedii?');
    expect(html).toContain('Zobacz Pass');
    expect(html).toContain('https://tacticsmadeclear.store/pl/pass/?utm_source=tmcstudio.app&amp;utm_medium=pricing');
    expect(html).toMatch(/49[\u00A0 ]zł/);
  });

  it('renders the Pass card with the store link and English monthly price', () => {
    const html = renderPricing('en');
    expect(html).toContain('Using Rondopedia, Throwinpedia or Defensopedia?');
    expect(html).toContain('See the Pass');
    expect(html).toContain('https://tacticsmadeclear.store/pass/?utm_source=tmcstudio.app&amp;utm_medium=pricing');
    expect(html).toContain('$11.99');
  });

  it('renders the Spanish Pass card', () => {
    const html = renderPricing('es');
    expect(html).toContain('¿Usas Rondopedia, Throwinpedia o Defensopedia?');
    expect(html).toContain('Ver el Pass');
    expect(html).toContain('https://tacticsmadeclear.store/es/pass/?utm_source=tmcstudio.app&amp;utm_medium=pricing');
    expect(html).toMatch(/11,99[\u00A0 ]€/);
  });

  it('shows the amount in the "5 × Pro" line of the Team calculator', () => {
    expect(renderPricing('en')).toContain('5 × $9/mo');
    expect(renderPricing('pl')).toContain('5 × 29 PLN/mies.');
    expect(renderPricing('es')).toMatch(/5 × 9[\u00A0 ]€\/mes/);
  });

  it('has the pass keys in all three locales', () => {
    for (const locale of [en, pl, es]) {
      expect(locale.pricingPage.pass.title).toBeTruthy();
      expect(locale.pricingPage.pass.body).toContain('{{price}}');
      expect(locale.pricingPage.pass.cta).toBeTruthy();
    }
  });
});
