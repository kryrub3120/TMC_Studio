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
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const escapeHtml = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

const OG_LOCALES = { en: 'en_US', pl: 'pl_PL', es: 'es_ES' };

export function buildSeoHead(site, page) {
  const canonical = `https://${site.domain}${page.path}`;
  const alternates = page.alternates
    .map(({ hreflang, href }) => `<link rel="alternate" hreflang="${hreflang}" href="${href}" />`)
    .join('\n    ');
  return `<!-- site-seo-start -->
    <meta name="robots" content="index,follow" />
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
    <meta name="twitter:card" content="summary" />
    <!-- site-seo-end -->`;
}

export async function prerender(appDirUrl) {
  const appDir = fileURLToPath(appDirUrl);
  const distDir = join(appDir, 'dist');
  const ssrDir = join(appDir, 'dist-ssr');
  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  const { site, renderPage, getPrerenderPages } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);

  const pages = getPrerenderPages(site);
  for (const page of pages) {
    const html = template
      .replace('<html lang="en">', `<html lang="${page.language}">`)
      .replace(/<!-- site-seo-start -->[\s\S]*?<!-- site-seo-end -->/, buildSeoHead(site, page))
      .replace('<div id="root"></div>', `<div id="root">${renderPage(site, page.language)}</div>`);
    const output = page.path === '/' ? join(distDir, 'index.html') : join(distDir, page.path.slice(1), 'index.html');
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, html);
  }

  const notFound = template.replace(
    /<!-- site-seo-start -->[\s\S]*?<!-- site-seo-end -->/,
    `<!-- site-seo-start -->
    <meta name="robots" content="noindex,nofollow" />
    <title>404 | ${escapeHtml(site.name)}</title>
    <!-- site-seo-end -->`,
  ).replace('<div id="root"></div>', `<div id="root">${renderPage(site, 'en')}</div>`);
  await writeFile(join(distDir, '404.html'), notFound);

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map((page) => `  <url>
    <loc>https://${site.domain}${page.path}</loc>
${page.alternates.map(({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`).join('\n')}
  </url>`).join('\n')}
</urlset>
`;
  await writeFile(join(distDir, 'sitemap.xml'), sitemap);
  await writeFile(join(distDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: https://${site.domain}/sitemap.xml\n`);

  await rm(ssrDir, { recursive: true, force: true });
  console.log(`[prerender] ${site.domain}: ${pages.length} pages, 404, sitemap.xml, robots.txt`);
}
