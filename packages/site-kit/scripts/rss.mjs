import { escapeMarkup } from './seo.mjs';

/**
 * RSS 2.0 feed for the blog. Only the newest posts are listed; the full text
 * stays on the site so the feed stays small and the article page keeps its
 * canonical URL.
 */
export function buildRssFeed({ site, language, posts, feedPath, articlePath, languageName }) {
  const items = posts.map((post) => {
    const url = `https://${site.domain}${articlePath(language, post.slug)}`;
    return `    <item>
      <title>${escapeMarkup(post.title)}</title>
      <link>${escapeMarkup(url)}</link>
      <guid isPermaLink="true">${escapeMarkup(url)}</guid>
      <description>${escapeMarkup(post.description)}</description>
      <pubDate>${new Date(`${post.date}T08:00:00Z`).toUTCString()}</pubDate>
      <author>${escapeMarkup(site.contactEmail)} (${escapeMarkup(post.author)})</author>
${post.tags.map((tag) => `      <category>${escapeMarkup(tag)}</category>`).join('\n')}
    </item>`;
  });
  const feedUrl = `https://${site.domain}${feedPath}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeMarkup(`${site.name} blog`)}</title>
    <link>${escapeMarkup(`https://${site.domain}${feedPath.replace(/rss\.xml$/, '')}`)}</link>
    <description>${escapeMarkup(site.copy[language].blog?.metaDescription ?? site.copy[language].metaDescription)}</description>
    <language>${escapeMarkup(languageName)}</language>
    <atom:link href="${escapeMarkup(feedUrl)}" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`;
}
