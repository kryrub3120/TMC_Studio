import { renderToString } from 'react-dom/server';
import { SiteRoot, type PrerenderPage } from './render';
import type { SiteConfig, SiteLanguage } from './types';

export { getPrerenderPages, type PrerenderPage, type PageTranslations } from './render';

/** Server render of one page, used at build time by scripts/prerender.mjs. Not for browser bundles. */
export function renderPage(site: SiteConfig, language: SiteLanguage): string {
  return renderToString(<SiteRoot site={site} language={language} />);
}

/** Only the existing home needs a client bundle. Registered pages can supply their own entry later. */
export function renderPrerenderPage(site: SiteConfig, page: PrerenderPage): string {
  return page.route.name === 'home'
    ? renderPage(site, page.language)
    : renderToString(page.content);
}
