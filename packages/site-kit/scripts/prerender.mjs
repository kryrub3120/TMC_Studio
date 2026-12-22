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
import { loadBlogPosts } from './blog-posts.mjs';
import { renderShareImage, SHARE_IMAGE } from './share-image.mjs';
import { buildRssFeed } from './rss.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OG_LOCALES = { en: 'en_US', pl: 'pl_PL', es: 'es_ES' };

function structuredData(site, page) {
  const publisher = {
    '@type': 'Organization', '@id': 'https://tacticsmadeclear.store/#organization',
    name: 'Tactics Made Clear', url: 'https://tacticsmadeclear.store/',
  };
  if (page.route.name === 'home') {
    return { '@graph': [publisher, {
      '@type': 'WebSite', name: site.name, url: `https://${site.domain}/`,
      publisher: { '@id': publisher['@id'] },
    }] };
  }
  const localized = { url: page.canonical, inLanguage: page.language };
  const faq = page.route.name === 'faq' ? site.copy[page.language].faq : undefined;
  if (faq) {
    return {
      '@type': 'FAQPage', ...localized, name: faq.title,
      mainEntity: faq.sections.flatMap((section) => section.items).map(({ question, answer }) => ({
        '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    };
  }
  if (page.interactive?.name === 'drill') {
    // Only public translation fields belong here, never the full drill or its assets.
    const { text, access } = page.interactive.data;
    return {
      '@type': 'LearningResource', ...localized, name: text.title,
      description: text.summary, isAccessibleForFree: access === 'free',
    };
  }
  if (page.route.name === 'article' && page.article) {
    return {
      '@type': 'Article', ...localized, headline: page.article.headline,
      description: page.description, datePublished: page.publishedTime,
      image: page.image && new URL(page.image, `https://${site.domain}`).href,
      author: { '@type': 'Person', name: page.article.author }, publisher,
    };
  }
}

function jsonLdScript(site, page) {
  const data = structuredData(site, page);
  if (!data) return '';
  const json = JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function shareTags(site, image) {
  const url = new URL(image || SHARE_IMAGE.path, `https://${site.domain}`);
  const dimensions = image ? '' : `
    <meta property="og:image:width" content="${SHARE_IMAGE.width}" />
    <meta property="og:image:height" content="${SHARE_IMAGE.height}" />`;
  return `<meta property="og:image" content="${escapeHtml(url.href)}" />${dimensions}
    <meta name="twitter:card" content="summary_large_image" />`;
}

export function buildSeoHead(site, page) {
  const canonical = escapeHtml(page.canonical);
  const alternates = page.alternates
    .map(({ hreflang, href }) => `<link rel="alternate" hreflang="${escapeHtml(hreflang)}" href="${escapeHtml(href)}" />`)
    .join('\n    ');
  const isArticle = page.route.name === 'article';
  const feed = page.feed
    ? `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(`${site.name} blog`)}" href="${escapeHtml(page.feed)}" />`
    : '';
  return `<!-- site-seo-start -->
    <meta name="robots" content="${page.indexable ? 'index,follow' : 'noindex,nofollow'}" />
    <title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${canonical}" />
    ${alternates}
    ${feed}
    <meta property="og:type" content="${isArticle ? 'article' : 'website'}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:site_name" content="${escapeHtml(site.name)}" />
    <meta property="og:locale" content="${OG_LOCALES[page.language]}" />
    ${shareTags(site, page.image)}
    ${isArticle && page.publishedTime ? `<meta property="article:published_time" content="${escapeHtml(page.publishedTime)}" />` : ''}
    ${jsonLdScript(site, page)}
    <!-- site-seo-end -->`;
}

/**
 * The production CSP is `style-src 'self'`, so the browser drops every `style="…"` in the
 * HTML (that once stacked the whole Defensopedia map in one corner). Fail the build instead.
 */
export function assertNoInlineStyles(html, path) {
  const markup = html.replace(/<script[\s\S]*?<\/script>/g, '');
  const found = markup.match(/<[a-z][^<>]*\sstyle="[^"]*"/i);
  if (found) throw new Error(`Inline style blocked by the CSP in ${path}: ${found[0].slice(0, 200)}`);
}

export async function prerender(appDirUrl, { library, blog, drillPages: includeDrillPages, loadPages } = {}) {
  const appDir = fileURLToPath(appDirUrl);
  const distDir = join(appDir, 'dist');
  const ssrDir = join(appDir, 'dist-ssr');
  const template = await readFile(join(distDir, 'index.html'), 'utf8');
  // Static content is usable immediately. Load consent and monitoring at low
  // priority after the content, leaving the server-rendered page untouched.
  const staticScripts = (template.match(/<script type="module"[^>]*><\/script>/g) ?? [])
    .map(tag => tag.replace('<script ', '<script fetchpriority="low" ')).join('');
  const {
    site: config, renderPrerenderPage, renderNotFoundPage, getPrerenderPages, pathForRoute, SITE_LANGUAGES,
    PRIVATE_PATHS, pageTranslations = [], buildBlogPages, blogFeedPath, postsForFeed, parseBlogPost,
  } = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);

  await writeFile(join(distDir, SHARE_IMAGE.path), await renderShareImage(config));
  const indexes = library ? await writeLibraryIndexes(distDir, library, SITE_LANGUAGES) : undefined;
  const { entries: loadedPages = [], updates = {}, collectionCounts } = loadPages ? await loadPages({ indexes }) : {};
  const site = collectionCounts ? { ...config, collectionCounts } : config;
  const staticPages = pageTranslations.map((group) => Object.fromEntries(
    Object.entries(group).map(([language, page]) => [language, { ...page, ...updates[page.route.name]?.[language] }]),
  ));
  const drillPages = includeDrillPages ? await loadDrillPages(library, indexes) : [];
  const blogPosts = blog ? await loadBlogPosts(appDir, SITE_LANGUAGES, parseBlogPost) : [];
  const blogPages = blog && blogPosts.length > 0
    ? buildBlogPages({ site, posts: blogPosts, indexes, library: blog })
    : [];
  const pages = getPrerenderPages(site, [...staticPages, ...loadedPages, ...drillPages, ...blogPages]);
  const knownPaths = new Set(['/404.html']);
  const drillAliases = pages.some(({ route }) => ['rondo', 'throwIn', 'defenceDrill'].includes(route.name))
    ? await loadSlugAliases(site)
    : [];
  // A renamed article keeps its old address alive: the frontmatter lists the
  // slugs it was published under and each one becomes a 301 to the new page.
  const blogAliases = blogPosts.flatMap((post) => post.aliases.map((oldSlug) => ({
    locale: post.language, old_slug: oldSlug, slug: post.slug, route: 'article',
  })));
  const aliases = [...drillAliases, ...blogAliases];
  for (const page of pages) {
    if (knownPaths.has(page.path)) throw new Error(`Duplicate prerender path: ${page.path}`);
    knownPaths.add(page.path);
    const interactive = page.interactive || page.route.name === 'home' || (site.login && ['premium', 'login', 'account', 'authCallback', 'trainingPlan', 'matchPlan', 'print'].includes(page.route.name));
    const pageTemplate = interactive ? template : template.replace(/<script type="module"[^>]*><\/script>/g, '');
    const state = page.interactive
      ? `<script id="site-page" type="application/json">${JSON.stringify(page.interactive).replaceAll('<', '\\u003c')}</script>`
      : interactive ? '' : staticScripts;
    const count = collectionCounts?.[page.language];
    const countAttribute = count ? ` data-collection-count="${count}"` : '';
    const html = pageTemplate
      .replace('<html lang="en">', `<html lang="${page.language}">`)
      .replace(/<!-- site-seo-start -->[\s\S]*?<!-- site-seo-end -->/, () => buildSeoHead(site, page))
      .replace('<div id="root"></div>', () => `<div id="root"${countAttribute}${interactive ? '' : ' data-static'}>${renderPrerenderPage(site, page)}</div>${state}`);
    const output = page.path.endsWith('/')
      ? join(distDir, page.path.slice(1), 'index.html')
      : join(distDir, `${page.path.slice(1)}.html`);
    await mkdir(dirname(output), { recursive: true });
    assertNoInlineStyles(html, page.path);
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
    ${shareTags(site)}
    <title>${escapeHtml(copy.metaTitle)}</title>
    <meta name="description" content="${escapeHtml(copy.metaDescription)}" />
    <!-- site-seo-end -->`)
      .replace('<div id="root"></div>', () => `<div id="root" data-static>${renderNotFoundPage(site, language)}</div>`);
    const output = join(distDir, path.slice(1));
    await mkdir(dirname(output), { recursive: true });
    assertNoInlineStyles(html, path);
    await writeFile(output, html);
  }

  await writeFile(join(distDir, 'sitemap.xml'), buildSitemap(pages));
  await writeFile(join(distDir, 'robots.txt'), buildRobots(site, SITE_LANGUAGES, PRIVATE_PATHS));
  await writeFile(join(distDir, '_redirects'), buildRedirects(pages, aliases, pathForRoute, SITE_LANGUAGES));

  if (blog && blogPosts.length > 0) {
    for (const language of SITE_LANGUAGES) {
      const posts = postsForFeed(blogPosts, language);
      if (posts.length === 0) continue;
      const feedPath = blogFeedPath(language);
      const output = join(distDir, feedPath.slice(1));
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, buildRssFeed({
        site, language, posts, feedPath,
        articlePath: (code, slug) => pathForRoute(code, { name: 'article', slug }),
        languageName: language,
      }));
    }
  }

  await rm(ssrDir, { recursive: true, force: true });
  console.log(`[prerender] ${site.domain}: ${pages.length} pages, 404 × ${SITE_LANGUAGES.length}, sitemap.xml, robots.txt`);
}
