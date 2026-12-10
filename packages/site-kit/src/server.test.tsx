import { describe, expect, it } from 'vitest';
import { renderPage } from './server';
import type { SiteConfig, SiteCopy } from './types';

const copy: SiteCopy = {
  metaTitle: 'T',
  metaDescription: 'D',
  tagline: 'Tag',
  heroTitle: 'Hero',
  heroBody: 'Body',
  featuresTitle: 'Features',
  features: [],
  statusTitle: 'Status',
  statusBody: 'Soon',
  tmcCtaBody: 'Drawn in TMC Studio',
  tmcCtaButton: 'Try',
  footerFamily: 'Family',
  footerContact: 'Contact',
  languageLabel: 'Language',
};

const site: SiteConfig = {
  id: 'rondopedia',
  domain: 'rondopedia.com',
  name: 'Rondopedia',
  wordmark: ['Rondo', 'pedia'],
  logoMark: '/logo-mark.svg',
  contactEmail: 'support@tacticsmadeclear.store',
  copy: { en: copy, pl: copy, es: copy },
};

describe('site header', () => {
  it('shows the brand mark and the wordmark with the second part in the brand text colour', () => {
    const html = renderPage(site, 'en');
    expect(html).toContain('src="/logo-mark.svg"');
    expect(html).toContain('aria-label="Rondopedia"');
    expect(html).toMatch(/Rondo<span class="text-accent-text">pedia<\/span>/);
  });
});
