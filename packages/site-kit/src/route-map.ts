import { SITE_LANGUAGES, type SiteLanguage } from './types';

const segments = {
  home: ['', '', ''],
  rondos: ['rondos/', 'ronda/', 'rondos/'],
  rondo: ['rondos/:slug/', 'ronda/:slug/', 'rondos/:slug/'],
  collections: ['collections/', 'kolekcje/', 'colecciones/'],
  collection: ['collections/:slug/', 'kolekcje/:slug/', 'colecciones/:slug/'],
  zone: ['zones/:zone/', 'strefy/:zone/', 'zonas/:zone/'],
  throwIn: ['throw-ins/:slug/', 'auty/:slug/', 'saques/:slug/'],
  blog: ['blog/', 'blog/', 'blog/'],
  article: ['blog/:slug/', 'blog/:slug/', 'blog/:slug/'],
  premium: ['premium/', 'premium/', 'premium/'],
  about: ['about/', 'o-mnie/', 'sobre-mi/'],
  faq: ['faq/', 'faq/', 'preguntas-frecuentes/'],
  ebookConfirm: ['en/ebook/confirm', 'ebook/confirm', 'ebook/confirm'],
  ebook: ['ebooks/:slug/', 'e-booki/:slug/', 'ebooks/:slug/'],
  pass: ['pass/', 'pass/', 'pass/'],
  legal: ['legal/:document/', 'prawne/:document/', 'legal/:document/'],
  login: ['login', 'login', 'login'],
  authCallback: ['auth/callback', 'auth/callback', 'auth/callback'],
  account: ['account', 'account', 'account'],
  trainingPlan: ['account/plans/:id', 'account/plans/:id', 'account/plans/:id'],
  matchPlan: ['account/match-plans/:id', 'account/match-plans/:id', 'account/match-plans/:id'],
  print: ['print/:code', 'print/:code', 'print/:code'],
  printPlan: ['print/plan/:id', 'print/plan/:id', 'print/plan/:id'],
  welcome: ['welcome', 'welcome', 'welcome'],
  notFound: ['404.html', '404.html', '404.html'],
} as const;

const zones = {
  high: ['high', 'wysoka', 'alta'],
  middle: ['middle', 'srednia', 'media'],
  low: ['low', 'niska', 'baja'],
  ultra_low: ['ultra-low', 'ultraniska', 'ultrabaja'],
} as const;

const documents = {
  terms: ['terms', 'regulamin', 'terms'],
  privacy: ['privacy', 'prywatnosc', 'privacy'],
  cookies: ['cookies', 'cookies', 'cookies'],
  refunds: ['refunds', 'zwroty', 'refunds'],
  company: ['company', 'dane-firmy', 'company'],
} as const;

type RouteName = keyof typeof segments;
type SlugRoute = 'rondo' | 'collection' | 'throwIn' | 'article' | 'ebook';
type IdRoute = 'trainingPlan' | 'matchPlan' | 'printPlan';

export type SiteRoute =
  | { name: SlugRoute; slug: string }
  | { name: IdRoute; id: string }
  | { name: 'zone'; zone: keyof typeof zones }
  | { name: 'legal'; document: keyof typeof documents }
  | { name: 'print'; code: string }
  | { name: Exclude<RouteName, SlugRoute | IdRoute | 'zone' | 'legal' | 'print'> };

export const PRIVATE_PATHS = ['account', 'print', 'login', 'auth/callback'] as const;

const technicalRoutes = new Set<RouteName>([
  'ebookConfirm', 'login', 'authCallback', 'account', 'trainingPlan', 'matchPlan', 'print', 'printPlan', 'welcome', 'notFound',
]);

export function isIndexableRoute(route: SiteRoute): boolean {
  return !technicalRoutes.has(route.name);
}

export function pathForRoute(language: SiteLanguage, route: SiteRoute): string {
  const index = SITE_LANGUAGES.indexOf(language);
  const template = segments[route.name][index];
  let path: string = template;
  
  if ('slug' in route) path = path.replace(':slug', encodeSegment(route.slug));
  if ('id' in route) path = path.replace(/:id/gi, encodeSegment(route.id));
  if ('code' in route) path = path.replace(':code', encodeSegment(route.code.toLowerCase()));
  if ('zone' in route) path = path.replace(':zone', zones[route.zone][index]);
  if ('document' in route) path = path.replace(':document', documents[route.document][index]);
  
  return route.name === 'notFound' || route.name === 'authCallback' || language === 'en' 
    ? `/${path}` 
    : `/${language}/${path}`;
}

function encodeSegment(value: string): string {
  if (!value || value === '.' || value === '..' || /[/\\]/.test(value)) {
    throw new Error(`Invalid route segment: ${value}`);
  }
  return encodeURIComponent(value).replace(/%23/g, '#').replace(/%3F/g, '?');
}

export type LocalizedRoutes = Partial<Record<SiteLanguage, SiteRoute>>;
