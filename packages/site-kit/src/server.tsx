import { renderToString } from 'react-dom/server';
import { SiteRoot } from './render';
import type { SiteConfig, SiteLanguage } from './types';

export { getPrerenderPages, type PrerenderPage } from './render';

/** Server render of one page, used at build time by scripts/prerender.mjs. Not for browser bundles. */
export function renderPage(site: SiteConfig, language: SiteLanguage): string {
  return renderToString(<SiteRoot site={site} language={language} />);
}
