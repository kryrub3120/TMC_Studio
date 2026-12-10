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
${sitemapDate(page)}${page.alternates.map(({ hreflang, href }) =>
    `    <xhtml:link rel="alternate" hreflang="${escapeMarkup(hreflang)}" href="${escapeMarkup(href)}" />`,
  ).join('\n')}
  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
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

export function buildRedirects(pages, aliases, pathForRoute) {
  const existing = new Set(pages.map((page) => page.path));
  const redirects = new Map();
  for (const { locale, old_slug: oldSlug, slug } of aliases) {
    const target = pages.find((page) => page.language === locale && page.indexable
      && ['rondo', 'throwIn'].includes(page.route.name) && page.route.slug === slug);
    if (!target || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(oldSlug)) continue;
    const source = pathForRoute(locale, { ...target.route, slug: oldSlug });
    if (!existing.has(source)) redirects.set(source, target.path);
  }
  return [...redirects].sort().map(([from, to]) => `${from} ${to} 301\n`).join('');
}
