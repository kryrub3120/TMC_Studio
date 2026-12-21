import { SITE_LANGUAGES, type SiteLanguage } from './types';

const segments = {
  home: ['', '', ''],
  rondos: ['rondos/', 'ronda/', 'rondos/'],
  rondo: ['rondos/:slug/', 'ronda/:slug/', 'rondos/:slug/'],
  collections: ['collections/', 'kolekcje/', 'colecciones/'],
  collection: ['collections/:slug/', 'kolekcje/:slug/', 'colecciones/:slug/'],
  zone: ['zones/:zone/', 'strefy/:zone/', 'zonas/:zone/'],
  throwIn: ['throw-ins/:slug/', 'auty/:slug/', 'saques/:slug/'],
  phase: ['phases/:phase/', 'dzialy/:phase/', 'fases/:phase/'],
  defenceDrill: ['drills/:slug/', 'cwiczenia/:slug/', 'ejercicios/:slug/'],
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

/** Sections of Defensopedia, keyed by the `defence_phase` dictionary code. */
const phases = {
  goal_kick: ['opponent-goal-kick', 'rzut-od-bramki-rywala', 'saque-de-meta-rival'],
  high: ['high-press', 'obrona-wysoka', 'presion-alta'],
  middle_to_high: ['mid-to-high', 'skok-ze-sredniej-do-wysokiej', 'salto-de-media-a-alta'],
  middle: ['mid-block', 'obrona-srednia', 'bloque-medio'],
  low_to_middle: ['low-to-mid', 'skok-z-niskiej-do-sredniej', 'salto-de-baja-a-media'],
  low: ['low-block', 'obrona-niska', 'bloque-bajo'],
  box: ['defending-the-box', 'obrona-pola-karnego', 'defensa-del-area'],
  transition: ['attack-to-defence', 'przejscie-do-obrony', 'transicion-a-defensa'],
  individual: ['individual-defending', 'zachowania-indywidualne', 'defensa-individual'],
  goalkeeper: ['goalkeeper', 'rola-bramkarza', 'portero'],
} as const;

export type DefencePhase = keyof typeof phases;

const documents = {
  terms: ['terms', 'regulamin', 'terms'],
  privacy: ['privacy', 'prywatnosc', 'privacy'],
  cookies: ['cookies', 'cookies', 'cookies'],
  refunds: ['refunds', 'zwroty', 'refunds'],
  company: ['company', 'dane-firmy', 'company'],
} as const;

type RouteName = keyof typeof segments;
type SlugRoute = 'rondo' | 'collection' | 'throwIn' | 'defenceDrill' | 'article' | 'ebook';
type IdRoute = 'trainingPlan' | 'matchPlan' | 'printPlan';

export type SiteRoute =
  | { name: SlugRoute; slug: string }
  | { name: IdRoute; id: string }
  | { name: 'zone'; zone: keyof typeof zones }
  | { name: 'phase'; phase: DefencePhase }
  | { name: 'legal'; document: keyof typeof documents }
  | { name: 'print'; code: string }
  | { name: Exclude<RouteName, SlugRoute | IdRoute | 'zone' | 'phase' | 'legal' | 'print'> };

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
  if ('slug' in route) path = template.replace(':slug', encodeSegment(route.slug));
  if ('id' in route) path = template.replace(':id', encodeSegment(route.id));
  if ('code' in route) path = template.replace(':code', encodeSegment(route.code.toLowerCase()));
  if ('zone' in route) path = template.replace(':zone', zones[route.zone][index]);
  if ('phase' in route) path = template.replace(':phase', phases[route.phase][index]);
  if ('document' in route) path = template.replace(':document', documents[route.document][index]);
  return route.name === 'notFound' || route.name === 'authCallback' || language === 'en' ? `/${path}` : `/${language}/${path}`;
}

function encodeSegment(value: string): string {
  if (!value || value === '.' || value === '..' || /[/\\]/.test(value)) {
    throw new Error(`Invalid route segment: ${value}`);
  }
  return encodeURIComponent(value);
}

export type LocalizedRoutes = Partial<Record<SiteLanguage, SiteRoute>>;
