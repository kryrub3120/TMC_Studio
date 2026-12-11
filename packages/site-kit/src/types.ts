import type { ComponentType } from 'react';

export const SITE_LANGUAGES = ['en', 'pl', 'es'] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

export interface SiteFeature {
  title: string;
  body: string;
}

/** Labels shared by the header, the footer and the pages that are not the home page. */
export interface SiteNavCopy {
  navigation: string;
  home: string;
  library: string;
  collections: string;
  plan: string;
  blog: string;
  premium: string;
  account: string;
  signIn: string;
  signUp: string;
  help: string;
  legal: [string, string, string, string, string];
  family: string;
  store: string;
  seePremium: string;
  studioTitle: string;
  openStudio: string;
  studioBody: string;
  /** Company line in the footer: name, legal form and tax id. */
  company: string;
  /** Copyright line in the footer. */
  copyright: string;
}

/** One row of the plan comparison table. */
export interface PricingComparisonRow {
  label: string;
  free: string;
  premium: string;
  pass: string;
}

/** One card of the pricing page. Prices come from `pricing.ts`, not from copy. */
export interface PricingPlanCopy {
  name: string;
  tagline: string;
  features: string[];
  cta: string;
  /** Period after the monthly price, e.g. "/ month". */
  periodMonthly: string;
  /** Period after the yearly price, e.g. "/ year". */
  periodYearly: string;
}

export interface PricingFaqItem {
  question: string;
  answer: string;
}

/** Words of the pricing page (`/premium/`). */
export interface PricingCopy {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title: string;
  body: string;
  cycleLabel: string;
  monthly: string;
  yearly: string;
  yearlyBadge: string;
  yearlyHint: string;
  monthlyEquivalent: string;
  freePrice: string;
  free: PricingPlanCopy;
  library: PricingPlanCopy;
  otherLibrary: PricingPlanCopy;
  pass: PricingPlanCopy;
  passBadge: string;
  libraryBadge: string;
  trialNote: string;
  paymentMethods: string;
  vatNote: string;
  cancelNote: string;
  comparisonTitle: string;
  comparisonFeature: string;
  comparisonFree: string;
  comparisonPremium: string;
  comparisonPass: string;
  comparison: PricingComparisonRow[];
  clubTitle: string;
  clubBody: string;
  clubCta: string;
  faqTitle: string;
  faqBody: string;
  faq: PricingFaqItem[];
  backToLibrary: string;
}

/** Words of the 404 page. */
export interface NotFoundCopy {
  metaTitle: string;
  metaDescription: string;
  eyebrow: string;
  title: string;
  body: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchButton: string;
  suggestionSibling: string;
  /** Short chip labels under the search box. */
  chips: [string, string, string, string];
  /** Accessible name of the pitch drawing. */
  illustrationLabel: string;
}

/** All visitor-facing words of one site in one language. */
export interface SiteCopy {
  /** <title> of the home page. */
  metaTitle: string;
  /** <meta name="description"> of the home page. */
  metaDescription: string;
  tagline: string;
  heroTitle: string;
  heroBody: string;
  featuresTitle: string;
  features: SiteFeature[];
  statusTitle: string;
  statusBody: string;
  tmcCtaBody: string;
  tmcCtaButton: string;
  footerFamily: string;
  footerContact: string;
  languageLabel: string;
  nav: SiteNavCopy;
  pricing: PricingCopy;
  notFound: NotFoundCopy;
}

export interface SiteConfig {
  /** Short id used in analytics and UTM parameters, e.g. "rondopedia". */
  id: string;
  /** Production domain without protocol, e.g. "rondopedia.com". */
  domain: string;
  /** Brand name, e.g. "Rondopedia". */
  name: string;
  /**
   * The name split for the wordmark: the second part is drawn in the brand colour,
   * e.g. ["Rondo", "pedia"]. Joined, it must equal `name`.
   */
  wordmark: [string, string];
  /** Path of the brand mark (square SVG on navy) in the site's public folder, e.g. "/logo-mark.svg". */
  logoMark: string;
  /**
   * Brand mark of the sibling library, shown on its plan card in the pricing
   * comparison. Optional: a site without a sibling simply omits the card logo.
   */
  siblingLogoMark?: string;
  contactEmail: string;
  copy: Record<SiteLanguage, SiteCopy>;
  home?: ComponentType<{ site: SiteConfig; language: SiteLanguage }>;
}
