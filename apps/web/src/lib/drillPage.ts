/** The public page of a drill from our library; the page itself decides what shows without Premium. */
import { absoluteUrl, drillRoute, pathForRoute, type LibraryCode } from '@tmc/site-kit';
import { contentClient, type ContentLanguage } from './contentImport';

export interface DrillPage { url: string; site: string }

const sites: Record<string, { site: string; domain: string }> = {
  rondo: { site: 'Rondopedia', domain: 'rondopedia.com' },
  throwin: { site: 'Throwinpedia', domain: 'throwinpedia.com' },
  defence: { site: 'Defensopedia', domain: 'defensopedia.com' },
};

/** The page in the coach's language, in English where there is no translation. Null where there is none. */
export function drillPageOf(library: string, translations: { locale: string; slug: string }[], language: string): DrillPage | null {
  const site = sites[library];
  const translation = translations.find(row => row.locale === language) ?? translations.find(row => row.locale === 'en');
  if (!site || !translation) return null;
  const route = drillRoute(library as LibraryCode, translation.slug);
  return { url: absoluteUrl(site, pathForRoute(translation.locale as ContentLanguage, route)), site: site.site };
}

export async function fetchDrillPage(code: string, language: string): Promise<DrillPage | null> {
  const client = contentClient();
  if (!client) return null;
  const { data, error } = await client.from('drills').select('library,drill_translations(locale,slug)').eq('code', code).maybeSingle();
  if (error || !data) return null;
  const drill = data as unknown as { library: string; drill_translations: { locale: string; slug: string }[] | null };
  return drillPageOf(drill.library, drill.drill_translations ?? [], language);
}
