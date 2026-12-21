import { byDateDesc, type BlogPost, type BlogPostMeta } from './blog';
import { ArticlePage, type ArticleData, type BlogDrillCard } from './components/ArticlePage';
import { BlogListPage, type BlogListData } from './components/BlogListPage';
import { drillRoute, type LibraryCode } from './libraries';
import type { PageTranslations } from './render';
import { pathForRoute } from './routes';
import { SITE_LANGUAGES, type SiteConfig, type SiteLanguage } from './types';
import type { LibraryDrill, LibraryIndex } from './library';

const RELATED_LIMIT = 3;

export interface BlogPagesOptions {
  site: SiteConfig;
  posts: BlogPost[];
  /** Library indexes written by `writeLibraryIndexes`, keyed by language. */
  indexes?: Partial<Record<SiteLanguage, LibraryIndex>>;
  /** Which library the site publishes; decides the drill link route. */
  library: LibraryCode;
}

export function blogFeedPath(language: SiteLanguage): string {
  return `${pathForRoute(language, { name: 'blog' })}rss.xml`;
}

/**
 * Turns parsed Markdown posts into prerender entries: one list page and one
 * article page per language, plus the drill cards embedded in the text.
 *
 * Posts that declare each other in `translations` are grouped into one entry, so
 * `hreflang` links only the languages where the article really exists.
 *
 * Only free drills are embedded. A `::drill{code}` that points at a Premium or
 * missing drill is dropped from the page instead of leaking a locked card.
 */
export function buildBlogPages({ site, posts, indexes = {}, library }: BlogPagesOptions): PageTranslations[] {
  const pages: PageTranslations[] = [];
  const byLanguage = new Map<SiteLanguage, BlogPost[]>();
  for (const language of SITE_LANGUAGES) {
    const localized = posts.filter((post) => post.language === language).sort(byDateDesc);
    if (localized.length > 0) byLanguage.set(language, localized);
  }

  // One list page per language, grouped so the language switcher and hreflang
  // point at the blog of each language.
  const listTranslations: PageTranslations = {};
  for (const [language, localized] of byLanguage) {
    const copy = site.copy[language].blog;
    if (!copy) continue;
    const feed = `https://${site.domain}${blogFeedPath(language)}`;
    const listData: BlogListData = { posts: localized.map(toMeta), feed };
    listTranslations[language] = {
      route: { name: 'blog' },
      title: copy.metaTitle,
      description: copy.metaDescription,
      lastModified: localized[0]?.date,
      feed,
      content: <BlogListPage site={site} language={language} data={listData} />,
    };
  }
  if (Object.keys(listTranslations).length > 0) pages.push(listTranslations);

  for (const group of groupTranslations(posts)) {
    const translations: PageTranslations = {};
    const languages = Object.fromEntries(SITE_LANGUAGES.map((code) => {
      const post = group.get(code);
      return [code, pathForRoute(code, post ? { name: 'article', slug: post.slug } : { name: 'blog' })];
    }));
    for (const [language, post] of group) {
      const copy = site.copy[language].blog;
      if (!copy) continue;
      const localized = byLanguage.get(language) ?? [];
      const drills = resolveDrills(post, indexes[language], language, library);
      const related = localized
        .filter((other) => other.slug !== post.slug)
        .sort((a, b) => sharedTags(b, post) - sharedTags(a, post) || byDateDesc(a, b))
        .slice(0, RELATED_LIMIT)
        .map(toMeta);
      const data: ArticleData = {
        post,
        drills,
        related,
        feed: `https://${site.domain}${blogFeedPath(language)}`,
        languages,
      };
      translations[language] = {
        route: { name: 'article', slug: post.slug },
        title: `${post.title} | ${site.name}`,
        description: post.description,
        lastModified: post.date,
        article: { headline: post.title, author: post.author },
        publishedTime: `${post.date}T08:00:00Z`,
        image: post.cover ? `https://${site.domain}${post.cover}` : undefined,
        feed: `https://${site.domain}${blogFeedPath(language)}`,
        content: <ArticlePage site={site} language={language} data={data} />,
      };
    }
    if (Object.keys(translations).length > 0) pages.push(translations);
  }
  return pages;
}

/**
 * Groups posts that are translations of each other. A post links to its siblings
 * through the `translations` frontmatter; the group key is the smallest
 * `language:slug` pair in the group, so the result does not depend on file order.
 */
function groupTranslations(posts: BlogPost[]): Map<SiteLanguage, BlogPost>[] {
  const byKey = new Map(posts.map((post) => [`${post.language}:${post.slug}`, post]));
  const parent = new Map<string, string>();
  const find = (key: string): string => {
    let root = key;
    while (parent.get(root) && parent.get(root) !== root) root = parent.get(root) as string;
    return root;
  };
  const union = (a: string, b: string) => {
    const rootA = find(a);
    const rootB = find(b);
    if (rootA === rootB) return;
    // Keep the lexicographically smaller key as the root for a stable result.
    if (rootA < rootB) parent.set(rootB, rootA);
    else parent.set(rootA, rootB);
  };
  for (const post of posts) {
    const key = `${post.language}:${post.slug}`;
    if (!parent.has(key)) parent.set(key, key);
    for (const [language, slug] of Object.entries(post.translations)) {
      const target = `${language}:${slug}`;
      if (!byKey.has(target)) continue;
      if (!parent.has(target)) parent.set(target, target);
      union(key, target);
    }
  }
  const groups = new Map<string, Map<SiteLanguage, BlogPost>>();
  for (const post of posts) {
    const root = find(`${post.language}:${post.slug}`);
    const group = groups.get(root) ?? new Map<SiteLanguage, BlogPost>();
    group.set(post.language, post);
    groups.set(root, group);
  }
  return [...groups.values()];
}

/** Posts of one language, newest first, for the RSS feed. */
export function postsForFeed(posts: BlogPost[], language: SiteLanguage): BlogPostMeta[] {
  return posts.filter((post) => post.language === language).sort(byDateDesc).map(toMeta);
}

function toMeta(post: BlogPost): BlogPostMeta {
  const { blocks: _blocks, headings: _headings, drillCodes: _drillCodes, ...meta } = post;
  return meta;
}

function sharedTags(a: BlogPost, b: BlogPost): number {
  return a.tags.filter((tag) => b.tags.includes(tag)).length;
}

function resolveDrills(post: BlogPost, index: LibraryIndex | undefined, language: SiteLanguage, library: LibraryCode): BlogDrillCard[] {
  if (!index) {
    if (post.drillCodes.length > 0) {
      console.warn(`[blog] ${post.language}/${post.slug}: no library index, drill cards skipped (${post.drillCodes.join(', ')}).`);
    }
    return [];
  }
  const cards: BlogDrillCard[] = [];
  for (const code of post.drillCodes) {
    const drill = index.drills.find((item) => item.code === code);
    if (!drill) {
      console.warn(`[blog] ${post.language}/${post.slug}: drill ${code} not found, card skipped.`);
      continue;
    }
    if (drill.access !== 'free') {
      console.warn(`[blog] ${post.language}/${post.slug}: drill ${code} is Premium, card skipped.`);
      continue;
    }
    cards.push(toDrillCard(drill, language, library));
  }
  return cards;
}

function toDrillCard(drill: LibraryDrill, language: SiteLanguage, library: LibraryCode): BlogDrillCard {
  return {
    code: drill.code,
    title: drill.title,
    summary: drill.summary,
    thumbnail: drill.thumbnail,
    library,
    href: pathForRoute(language, drillRoute(library, drill.slug)),
  };
}
