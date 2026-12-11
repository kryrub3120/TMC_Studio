import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { renderNotFoundPage, renderPage } from './server';
import { KitPage } from './render';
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
  nav: {
    navigation: 'Navigation',
    home: 'Home',
    library: 'Library',
    collections: 'Collections',
    plan: 'Plan',
    blog: 'Blog',
    premium: 'Premium',
    account: 'Account',
    signIn: 'Sign in',
    signUp: 'Sign up',
    help: 'Help',
    legal: ['Terms', 'Privacy', 'Cookies', 'Refunds', 'Company'],
    family: 'Family',
    store: 'Store',
    seePremium: 'See Premium',
    studioTitle: 'Drawn in TMC Studio',
    openStudio: 'Open TMC Studio',
    studioBody: 'Open it in one click.',
    company: 'Company · NIP 1',
    copyright: '© 2026 Company',
  },
  pricing: {
    metaTitle: 'Pricing',
    metaDescription: 'Plans',
    eyebrow: 'Plans',
    title: 'Plans',
    body: 'Body',
    cycleLabel: 'Cycle',
    monthly: 'Monthly',
    yearly: 'Yearly',
    yearlyBadge: '2 months free',
    yearlyHint: 'You save {percent}% a year.',
    monthlyEquivalent: 'that is {price} a month',
    freePrice: '$0',
    free: { name: 'Free', tagline: 'Tagline', features: ['One'], cta: 'Start', periodMonthly: '', periodYearly: '' },
    library: { name: 'Library', tagline: 'Tagline', features: ['One'], cta: 'Start', periodMonthly: '/ month', periodYearly: '/ year' },
    otherLibrary: { name: 'Other', tagline: 'Tagline', features: ['One'], cta: 'Start', periodMonthly: '/ month', periodYearly: '/ year' },
    pass: { name: 'Pass', tagline: 'Tagline', features: ['One'], cta: 'Start', periodMonthly: '/ month', periodYearly: '/ year' },
    passBadge: 'Best',
    libraryBadge: 'This',
    trialNote: 'Trial',
    paymentMethods: 'Card',
    vatNote: 'VAT',
    cancelNote: 'Cancel',
    comparisonTitle: 'Compare',
    comparisonFeature: 'What',
    comparisonFree: 'Free',
    comparisonPremium: 'Premium',
    comparisonPass: 'Pass',
    comparison: [{ label: 'Row', free: '✓', premium: '✓', pass: '✓' }],
    clubTitle: 'Club',
    clubBody: 'Body',
    clubCta: 'Write',
    faqTitle: 'FAQ',
    faqBody: 'Write to',
    faq: [{ question: 'Q', answer: 'A' }],
    backToLibrary: 'Back',
  },
  notFound: {
    metaTitle: 'Not found',
    metaDescription: 'Missing',
    eyebrow: 'Error 404',
    title: 'Missing',
    body: 'Body',
    searchLabel: 'Search',
    searchPlaceholder: 'Search',
    searchButton: 'Search',
    suggestionSibling: 'Sibling',
    chips: ['All', 'One', 'Two', 'Home'],
    illustrationLabel: 'Pitch marked 404',
  },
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

describe('pricing page', () => {
  it('renders the pricing page with the monthly and yearly prices', () => {
    const html = renderToString(<KitPage site={site} language="pl" route={{ name: 'premium' }} />);
    expect(html).toContain('19\u00A0zł');
    expect(html).toContain('190\u00A0zł');
    expect(html).toContain('49\u00A0zł');
    expect(html).toContain('490\u00A0zł');
    expect(html).toContain('data-cycle="monthly"');
    expect(html).toContain('data-cycle="yearly"');
    expect(html).toContain('type="radio"');
  });

  it('starts on the yearly cycle, as in the artboards', () => {
    const html = renderToString(<KitPage site={site} language="pl" route={{ name: 'premium' }} />);
    expect(html).toMatch(/id="cycle-yearly"[^>]*checked/);
    expect(html).not.toMatch(/id="cycle-monthly"[^>]*checked/);
  });

  it('renders the plan comparison table and the club banner', () => {
    const html = renderToString(<KitPage site={site} language="pl" route={{ name: 'premium' }} />);
    expect(html).toContain('<table');
    expect(html).toContain('Compare');
    expect(html).toContain('Club');
    expect(html).toContain('mailto:support@tacticsmadeclear.store');
  });

  it('keeps the pricing page out of the Premium content', () => {
    const html = renderToString(<KitPage site={site} language="en" route={{ name: 'premium' }} />);
    expect(html).not.toContain('board_document');
  });
});

describe('404 page', () => {
  it('renders the copy of the requested language with a search box', () => {
    const html = renderNotFoundPage(site, 'es');
    expect(html).toContain('Missing');
    expect(html).toContain('role="search"');
    expect(html).toContain('name="q"');
  });

  it('shows the pitch illustration and the shortcut chips', () => {
    const html = renderNotFoundPage(site, 'pl');
    expect(html).toContain('Pitch marked 404');
    expect(html).toContain('Error 404');
    expect(html).toContain('All');
  });

  it('links the language switcher to the home pages, not to a 404 of another language', () => {
    const html = renderNotFoundPage(site, 'pl');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/pl/"');
    expect(html).toContain('href="/es/"');
  });
});
