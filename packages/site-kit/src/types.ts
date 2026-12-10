export const SITE_LANGUAGES = ['en', 'pl', 'es'] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number];

export interface SiteFeature {
  title: string;
  body: string;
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
}

export interface SiteConfig {
  /** Short id used in analytics and UTM parameters, e.g. "rondopedia". */
  id: string;
  /** Production domain without protocol, e.g. "rondopedia.com". */
  domain: string;
  /** Brand name shown in the header. */
  name: string;
  contactEmail: string;
  copy: Record<SiteLanguage, SiteCopy>;
}
