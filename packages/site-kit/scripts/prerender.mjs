/**
 * Build-time prerender for a TMC content site.
 *
 * Expects the app to have run `vite build` (dist/) and
 * `vite build --ssr src/entry-server.tsx --outDir dist-ssr`. Writes one static
 * HTML file per language with full SEO head, plus 404.html, sitemap.xml and robots.txt.
 *
 * Usage from an app: `node scripts/prerender.mjs` with
 *   import { prerender } from '@tmc/site-kit/prerender';
 *   await prerender(new URL('..', import.meta.url));
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { buildRedirects, buildRobots, buildSitemap, escapeMarkup as escapeHtml } from './seo.mjs';
import { loadDrillPages } from './drill-pages.mjs';
import { writeLibraryIndexes } from './library-index.mjs';
import { loadSlugAliases } from './slug-aliases.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OG_LOCALES = { en: 'en_US', pl: 'pl_PL', es: 'es_ES' };

export function buildSeoHead(site, page) {
  const canonical = escapeHtml(page.canonical);
  const alternates = page.alternates
    .map(({ hreflang, href }) => `<link rel="alternate" hreflang="${escapeHtml(hreflang)}" href="${escapeHtml(href)}" />`)
    .join('\n    ');
  return `<!-- site-seo-start -->
    <meta name="robots" content="${page.indexable ? 'index,follow' : 'noindex,nofollow'}" />
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${canonical}" />
    ${alternates}
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:site_name" content="${escapeHtml(site.name)}" />
    <meta property="og:locale" content="${OG_LOCALES[page.language]}" />
    ${page.image ? `<meta property="og:image" content="${escapeHtml(page.image)}" />` : ''}
    <meta name="twitter:card" content="summary" />
    <!-- site-seo-end -->`;
}

export async function prerender(appDirUrl, { library, drillPages: includeDrillPages, loadPages } = {}) {
  const appDir = fileURLToPath(appDirUrl);
  const distDir = join(appDir, 'dist');
  const ssrDir = join(appDir, 'dist-ssr');
  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  const {
    site, renderPrerenderPage, renderNotFoundPage, getPrerenderPages, pathForRoute, SITE_LANGUAGES,
    PRIVATE_PATHS, pageTranslations = [],
  } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);

  const indexes = library ? await writeLibraryIndexes(distDir, library, SITE_LANGUAGES) : undefined;
  const { entries: loadedPages = [], updates = {} } = loadPages ? await loadPages({ indexes }) : {};
  const staticPages = pageTranslations.map((group) => Object.fromEntries(
    Object.entries(group).map(([language, page]) => [language, { ...page, ...updates[page.route.name]?.[language] }]),
  ));
  const drillPages = includeDrillPages ? await loadDrillPages(library, indexes) : [];
  const pages = getPrerenderPages(site, [...staticPages, ...loadedPages, ...drillPages]);
  const knownPaths = new Set(['/404.html']);
  const aliases = pages.some(({ route }) => route.name === 'rondo' || route.name === 'throwIn')
    ? await loadSlugAliases(site)
    : [];
  for (const page of pages) {
    if (knownPaths.has(page.path)) throw new Error(`Duplicate prerender path: ${page.path}`);
    knownPaths.add(page.path);
    const interactive = page.interactive || page.route.name === 'home' || (site.login && ['premium', 'login', 'account', 'authCallback', 'trainingPlan', 'print'].includes(page.route.name));
    const pageTemplate = interactive ? template : template.replace(/<script type="module"[^>]*><\/script>/g, '');
    const state = page.interactive
      ? `<script id="site-page" type="application/json">${JSON.stringify(page.interactive).replaceAll('<', '\\u003c')}</script>`
      : '';
    const html = pageTemplate
      .replace('<html lang="en">', `<html lang="${page.language}">`)
      .replace(/<!-- site-seo-start -->[\s\S]*?<!-- site-seo-end -->/, () => buildSeoHead(site, page))
      .replace('<div id="root"></div>', () => `<div id="root">${renderPrerenderPage(site, page)}</div>${state}`);
    const output = page.path.endsWith('/')
      ? join(distDir, page.path.slice(1), 'index.html')
      : join(distDir, `${page.path.slice(1)}.html`);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, html);
  }

  // One 404 per language: Netlify serves /404.html for unknown paths and the
  // _redirects rules below pick the language folder for /pl/* and /es/*.
  for (const language of SITE_LANGUAGES) {
    const path = language === 'en' ? '/404.html' : `/${language}/404.html`;
    const copy = site.copy[language].notFound;
    const html = template
      .replace('<html lang="en">', `<html lang="${language}">`)
      .replace(/<!-- site-seo-start -->[\s\S]*?<!-- site-seo-end -->/, `<!-- site-seo-start -->
    <meta name="robots" content="noindex,nofollow" />
    <title>${escapeHtml(copy.metaTitle)}</title>
    <meta name="description" content="${escapeHtml(copy.metaDescription)}" />
    <!-- site-seo-end -->`)
      .replace(/<script type="module"[^>]*><\/script>/g, '')
      .replace('<div id="root"></div>', () => `<div id="root">${renderNotFoundPage(site, language)}</div>`);
    const output = join(distDir, path.slice(1));
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, html);
  }

  await writeFile(join(distDir, 'sitemap.xml'), buildSitemap(pages));
  await writeFile(join(distDir, 'robots.txt'), buildRobots(site, SITE_LANGUAGES, PRIVATE_PATHS));
  await writeFile(join(distDir, '_redirects'), buildRedirects(pages, aliases, pathForRoute, SITE_LANGUAGES));

  await rm(ssrDir, { recursive: true, force: true });
  console.log(`[prerender] ${site.domain}: ${pages.length} pages, 404 × ${SITE_LANGUAGES.length}, sitemap.xml, robots.txt`);
}
