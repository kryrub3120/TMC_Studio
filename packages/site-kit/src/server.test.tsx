import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { renderNotFoundPage, renderPage } from './server';
import { KitPage } from './render';
import { createSiteAuth, SiteAuthProvider } from './auth';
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
    yearlyHint: '{percent}% cheaper',
    perMonth: '/ month',
    perYear: '/ year',
    freePrice: '$0',
    free: { name: 'Free', tagline: 'Tagline', features: ['One'], cta: 'Start' },
    library: { name: 'Library', tagline: 'Tagline', features: ['One'], cta: 'Start' },
    otherLibrary: { name: 'Other', tagline: 'Tagline', features: ['One'], cta: 'Start' },
    pass: { name: 'Pass', tagline: 'Tagline', features: ['One'], cta: 'Start' },
    passBadge: 'Best',
    libraryBadge: 'This',
    trialNote: 'Trial',
    vatNote: 'VAT',
    faqTitle: 'FAQ',
    faq: [{ question: 'Q', answer: 'A' }],
    backToLibrary: 'Back',
  },
  notFound: {
    metaTitle: 'Not found',
    metaDescription: 'Missing',
    title: 'Missing',
    body: 'Body',
    searchLabel: 'Search',
    searchPlaceholder: 'Search',
    searchButton: 'Search',
    suggestionsTitle: 'Try',
    suggestionHome: 'Home',
    suggestionPremium: 'Premium',
    suggestionSibling: 'Sibling',
  },
};

const login = {
  title: 'Sign in', body: 'Body', google: 'Continue with Google', divider: 'or', email: 'Email',
  emailPlaceholder: 'coach@club.com', send: 'Send link', emailSent: 'Sent', finePrint: 'Fine', consent: 'By',
  consentAnd: 'and', back: 'Back', familyTitle: 'Family', familyDescriptions: { rondo: 'R', throwin: 'T', defence: 'D', studio: 'S' },
  familyNote: 'Note', pending: 'Pending', error: 'Error', unavailable: 'Unavailable', callbackTitle: 'Callback',
  callbackError: 'Failed', signOut: 'Sign out', company: 'Company',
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
  it('draws the Zryw name as SVG only for a site that opted in (R1)', () => {
    const zryw: SiteConfig = {
      ...site,
      wordmarkSvg: { light: '/brand/rondopedia-on-light.svg', dark: '/brand/rondopedia-on-dark.svg', width: 146, height: 24 },
    };
    const html = renderNotFoundPage(zryw, 'en');
    expect(html).toContain('class="kit-brand-lockup"');
    expect(html).toContain('src="/brand/rondopedia-on-light.svg"');
    // The footer sits on navy and uses the light-on-dark outline.
    expect(html).toContain('src="/brand/rondopedia-on-dark.svg"');
    expect(html).toContain('aria-label="Rondopedia"');
    expect(html).not.toContain('text-accent-text">pedia');
    // A site without the option (the store) keeps the text wordmark.
    expect(renderNotFoundPage(site, 'en')).not.toContain('kit-brand-lockup');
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

  it('links the language switcher to the home pages, not to a 404 of another language', () => {
    const html = renderNotFoundPage(site, 'pl');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/pl/"');
    expect(html).toContain('href="/es/"');
  });
});

describe('login page hydration', () => {
  it.each(['en', 'pl', 'es'] as const)('links to the store account in %s', language => {
    const withLogin: SiteConfig = { ...site, login: { en: login, pl: login, es: login } };
    const html = renderToString(<KitPage site={withLogin} language={language} route={{ name: 'login' }} />);
    const address = 'tacticsmadeclear.store' + (language === 'en' ? '' : '/' + language) + '/account';
    expect(html.includes('href="https://' + address + '">' + address + '</a>')).toBe(true);
  });


  it('renders the same buttons in the browser before auth is ready as in the prerendered page', () => {
    const withLogin: SiteConfig = { ...site, login: { en: login, pl: login, es: login } };
    const page = <KitPage site={withLogin} language="en" route={{ name: 'login' }} />;
    const prerendered = renderToString(<SiteAuthProvider client={null}>{page}</SiteAuthProvider>);
    const client = createSiteAuth({ VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon' });
    const firstBrowserRender = renderToString(<SiteAuthProvider client={client}>{page}</SiteAuthProvider>);
    expect(prerendered).toContain('disabled=""');
    expect(firstBrowserRender).toBe(prerendered);
  });
});

it.each(['en', 'pl', 'es'] as const)('keeps %s in links between library and store footers', language => {
  const path = language === 'en' ? '/' : '/' + language + '/';
  for (const [id, other] of [['rondopedia', 'throwinpedia.com'], ['throwinpedia', 'rondopedia.com'], ['defensopedia', 'rondopedia.com']] as const) {
    const html = renderToString(<KitPage site={{ ...site, id, domain: `${id}.com` }} language={language} route={{ name: 'premium' }} />);
    const footer = html.split('<footer')[1].split('</footer>')[0];
    for (const target of [other, 'tacticsmadeclear.store']) {
      expect(footer.includes('href="https://' + target + path + '"'), target).toBe(true);
    }
  }
});
