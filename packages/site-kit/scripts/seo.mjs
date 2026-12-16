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
  for (const { locale, old_slug: oldSlug, slug } of aliases) {
    const target = pages.find((page) => page.language === locale && page.indexable
      && ['rondo', 'throwIn'].includes(page.route.name) && page.route.slug === slug);
    if (!target || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(oldSlug)) continue;
    const source = pathForRoute(locale, { ...target.route, slug: oldSlug });
    if (!existing.has(source)) redirects.set(source, target.path);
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
    .filter(({ route }) => ['login', 'account', 'authCallback'].includes(route.name))
    .map(({ path }) => `${path} ${path}.html 200\n`).join('');
  return rewrites + dynamic + [...redirects].sort().map(([from, to]) => `${from} ${to} ${from.endsWith('/*') ? 404 : 301}\n`).join('');
}
