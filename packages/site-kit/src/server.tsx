import { renderToString } from 'react-dom/server';
import { KitPage, SiteRoot, type PrerenderPage } from './render';
import type { SiteConfig, SiteLanguage } from './types';

export { getPrerenderPages, type PrerenderPage, type PageTranslations } from './render';
export { buildBlogPages, blogFeedPath, postsForFeed } from './blog-pages';
export { parseBlogPost } from './blog';

/** Server render of one page, used at build time by scripts/prerender.mjs. Not for browser bundles. */
export function renderPage(site: SiteConfig, language: SiteLanguage): string {
  return renderToString(<SiteRoot site={site} language={language} />);
}

/**
 * Renders a registered page. The home page has a client bundle and hydrates; the
 * other pages are static HTML, so the kit renders them itself when the app did
 * not supply `content`.
 */
export function renderPrerenderPage(site: SiteConfig, page: PrerenderPage): string {
  if (page.route.name === 'home') return renderPage(site, page.language);
  if (page.interactive) {
    const Page = site.interactivePages?.[page.interactive.name];
    if (!Page) throw new Error(`Unknown interactive page: ${page.interactive.name}`);
    return renderToString(<Page site={site} language={page.language} data={page.interactive.data} />);
  }
  if (page.content) return renderToString(page.content);
  return renderToString(<KitPage site={site} language={page.language} route={page.route} />);
}

/** The 404 page of one language, served by Netlify for unknown paths. */
export function renderNotFoundPage(site: SiteConfig, language: SiteLanguage): string {
  return renderToString(<KitPage site={site} language={language} route={{ name: 'notFound' }} />);
}
