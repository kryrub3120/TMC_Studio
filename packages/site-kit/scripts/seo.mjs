export const escapeMarkup = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

export function buildSitemap(pages) {
  const sitemapDate = (page) => page.lastModified
    ? `    <lastmod>${new Date(page.lastModified).toISOString()}</lastmod>\n`
    : '';
  const urls = pages.filter((page) => page.indexable).map((page) => `  <url>
    <loc>${escapeMarkup(page.canonical)}</loc>
${sitemapDate(page)}  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
}

export function buildRobots(site, languages, privatePaths) {
  const rules = languages.flatMap((language) => {
    const prefix = language === 'en' ? '' : `/${language}`;
    return privatePaths.map((path) => `Disallow: ${prefix}/${path}`);
  });
  return ['User-agent: *', ...rules, '', `Sitemap: https://${site.domain}/sitemap.xml`, ''].join('\n');
}

export function buildRedirects(pages, aliases, pathForRoute, languages = ['en', 'pl', 'es']) {
  const existing = new Set(pages.map((page) => page.path));
  const redirects = new Map();
  for (const { locale, old_slug: oldSlug, slug, route: routeName } of aliases) {
    // Drill aliases come from the database without a route; blog aliases name
    // their route because an article slug never collides with a drill slug.
    const names = routeName ? [routeName] : ['rondo', 'throwIn', 'defenceDrill'];
    const target = pages.find((page) => page.language === locale && page.indexable
      && names.includes(page.route.name) && page.route.slug === slug);
    if (!target || !isSinglePathSegment(oldSlug)) continue;
    // Drill slugs are generated ASCII. A blog slug may still carry the
    // diacritics it was published with, so only path safety is required there.
    if (!routeName && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(oldSlug)) continue;
    for (const source of aliasSources(locale, target.route, oldSlug, pathForRoute)) {
      if (!existing.has(source)) redirects.set(source, target.path);
    }
  }
  // Language-specific 404 pages: Netlify serves /404.html for unknown paths, so
  // /pl/* and /es/* get their own copy. English stays on the root 404.html.
  for (const language of languages) {
    if (language === 'en') continue;
    redirects.set(`/${language}/*`, `/${language}/404.html`);
  }
  const dynamic = pages.flatMap(({ route, language, path }) => {
    if (route.name === 'trainingPlan' || route.name === 'matchPlan') return [`${pathForRoute(language, { name: route.name, id: '*' })} ${path}.html 200\n`];
    if (route.name === 'print') return [`${pathForRoute(language, { name: 'print', code: '*' })} ${path}.html 200\n`];
    return [];
  }).join('');
  const rewrites = pages
    .filter(({ route }) => ['login', 'account', 'authCallback', 'ebookConfirm'].includes(route.name))
    .map(({ path }) => `${path} ${path}.html 200\n`).join('');
  return rewrites + dynamic + [...redirects].sort().map(([from, to]) => `${from} ${to} ${from.endsWith('/*') ? 404 : 301}\n`).join('');
}

/** A legacy slug must stay inside one path segment. */
function isSinglePathSegment(slug) {
  return Boolean(slug) && !/[/\\?#]/.test(slug) && slug !== '.' && slug !== '..';
}

/**
 * Netlify matches the request path after decoding, so a legacy slug with
 * diacritics is listed both percent-encoded and decoded. Both reach the page.
 */
function aliasSources(locale, route, oldSlug, pathForRoute) {
  const encoded = pathForRoute(locale, { ...route, slug: oldSlug });
  const sources = new Set([encoded]);
  try {
    sources.add(decodeURIComponent(encoded));
  } catch {
    // A malformed escape stays only in its encoded form.
  }
  return sources;
}
