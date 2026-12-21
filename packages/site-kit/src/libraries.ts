import type { SiteRoute } from './routes';
import type { SiteConfig, SiteLanguage } from './types';

/** `drills.library` in the database. */
export type LibraryCode = 'rondo' | 'throwin' | 'defence';

const libraries = {
  rondo: { drill: 'rondo', plan: 'trainingPlan', goals: 'rondo_goal', types: 'rondo_type' },
  throwin: { drill: 'throwIn', plan: 'matchPlan', goals: 'throwin_goal', types: 'solution_type' },
  defence: { drill: 'defenceDrill', plan: 'trainingPlan', goals: 'defence_goal', types: 'defence_unit' },
} as const;

/** Names of the dictionaries with goals and drill types of a library. */
export function libraryLists(library: LibraryCode) {
  const { goals, types } = libraries[library];
  return { goals, types };
}

export function drillRoute(library: LibraryCode, slug: string): SiteRoute {
  return { name: libraries[library].drill, slug };
}

export function planRoute(library: LibraryCode, id: string): { name: 'trainingPlan' | 'matchPlan'; id: string } {
  return { name: libraries[library].plan, id };
}

const family = [
  { id: 'rondopedia', name: 'Rondopedia', mark: 'rondo', url: 'https://rondopedia.com', published: true },
  { id: 'throwinpedia', name: 'Throwinpedia', mark: 'throwin', url: 'https://throwinpedia.com', published: true },
  // Turn on when defensopedia.com is live: every site then links to it.
  { id: 'defensopedia', name: 'Defensopedia', mark: 'defence', url: 'https://defensopedia.com', published: false },
] as const;

/** Libraries of the TMC family that this site may show. An unpublished one appears only on its own pages. */
export function familyLibraries(site: Pick<SiteConfig, 'id'>) {
  return family.filter(({ id, published }) => published || id === site.id);
}

/** Where Premium is sold: this site's price list or, on a site without one, the Pass in the TMC store. */
export function premiumUrl(site: SiteConfig, language: SiteLanguage): string {
  const prefix = language === 'en' ? '' : `/${language}`;
  return site.copy[language].pricing ? `${prefix}/premium/` : `https://tacticsmadeclear.store${prefix}/pass/`;
}
