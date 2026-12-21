import type { MobileNavItem } from './components/SiteNavigation';
import type { LibraryCode } from './libraries';
import type { SiteRoute } from './routes';
import type { ComponentType } from 'react';

export const SITE_LANGUAGES = ['en', 'pl', 'es'] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

/** Tags a blog post can carry. The list is fixed so the static tag filter can be plain CSS. */
export const BLOG_TAGS = ['methodology', 'training', 'youth', 'analysis', 'technique'] as const;

export type BlogTag = (typeof BLOG_TAGS)[number];

export interface SiteFeature {
  title: string;
  body: string;
}

/** Labels shared by the header, the footer and the pages that are not the home page. */
export interface SiteNavCopy {
  navigation: string;
  home: string;
  library: string;
  /** Header link to the blog. Sites without a blog leave it out. */
  blog?: string;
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
}

/** One card of the pricing page. Prices come from `pricing.ts`, not from copy. */
export interface PricingPlanCopy {
  name: string;
  tagline: string;
  features: string[];
  cta: string;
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
  yearlyHint: string;
  perMonth: string;
  perYear: string;
  freePrice: string;
  free: PricingPlanCopy;
  library: PricingPlanCopy;
  otherLibrary: PricingPlanCopy;
  pass: PricingPlanCopy;
  passBadge: string;
  libraryBadge: string;
  trialNote: string;
  vatNote: string;
  faqTitle: string;
  faq: PricingFaqItem[];
  backToLibrary: string;
}

/** One group of questions on the FAQ page. */
export interface FaqSection {
  title: string;
  items: PricingFaqItem[];
}

/** Words of the FAQ page (`/faq/`), also used for its FAQPage structured data. */
export interface FaqCopy {
  metaTitle: string;
  metaDescription: string;
  /** Footer link to the page. */
  navLabel: string;
  title: string;
  body: string;
  sections: FaqSection[];
  contactTitle: string;
  /** `{email}` is replaced with the site's contact address. */
  contactBody: string;
}

/** Words of the 404 page. */
export interface NotFoundCopy {
  metaTitle: string;
  metaDescription: string;
  title: string;
  body: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchButton: string;
  suggestionsTitle: string;
  suggestionHome: string;
  suggestionPremium: string;
  suggestionSibling: string;
}

/** Words of the blog list and the article page. */
export interface BlogCopy {
  metaTitle: string;
  metaDescription: string;
  title: string;
  body: string;
  allTags: string;
  tagLabels: Record<BlogTag, string>;
  inShort: string;
  inThisArticle: string;
  share: string;
  shareEmail: string;
  authorRole: string;
  authorBio: string;
  aboutAuthor: string;
  /** `{count}` is replaced with the reading time in minutes. */
  minutes: string;
  free: string;
  openDrill: string;
  openThrowIn: string;
  /** Same link on Defensopedia. */
  openDefence?: string;
  saveTitle: string;
  saveBody: string;
  saveButton: string;
  readNext: string;
  older: string;
  rss: string;
  empty: string;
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
  accountTitle?: string;
  pricing?: PricingCopy;
  blog?: BlogCopy;
  faq?: FaqCopy;
  notFound: NotFoundCopy;
}

export interface SiteConfig {
  menu?: (language: SiteLanguage, route: SiteRoute, collectionCount: number) => MobileNavItem[];
  collectionCounts?: Partial<Record<SiteLanguage, number>>;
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
   * Opt-in Zryw identity (docs/IDENTITY_A0.md §4): the brand name as SVG outlines instead of text.
   * Paths in the site's public folder, both 24 px high. Sites without it keep the text wordmark.
   */
  wordmarkSvg?: { light: string; dark: string; width: number; height: number };
  contactEmail: string;
  copy: Record<SiteLanguage, SiteCopy>;
  library?: LibraryCode;
  login?: Record<SiteLanguage, LoginCopy>;
  account?: ComponentType<SitePageProps>;
  home?: ComponentType<SitePageProps>;
  notFound?: ComponentType<SitePageProps>;
  interactivePages?: Record<string, ComponentType<SitePageProps & { data: unknown }>>;
}

export interface SitePageProps {
  site: SiteConfig;
  language: SiteLanguage;
}

export interface LoginCopy {
  title: string;
  body: string;
  google: string;
  divider: string;
  email: string;
  emailPlaceholder: string;
  send: string;
  emailSent: string;
  finePrint: string;
  consent: string;
  consentAnd: string;
  back: string;
  familyTitle: string;
  /** One line per product, keyed by its mark in `/auth-marks`. */
  familyDescriptions: Readonly<Record<LibraryCode | 'studio', string>>;
  familyNote: string;
  pending: string;
  error: string;
  unavailable: string;
  callbackTitle: string;
  callbackError: string;
  signOut: string;
  company: string;
}
