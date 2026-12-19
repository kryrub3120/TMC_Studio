import type { ReactNode } from 'react';
import { BLOG_TAGS, type BlogCopy, type BlogTag, type SiteConfig, type SiteLanguage } from '../types';
import { pathForRoute } from '../routes';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';
import type { BlogPostMeta } from '../blog';

export interface BlogListData {
  posts: BlogPostMeta[];
  /** Absolute URL of the RSS feed, used by the `<link rel="alternate">` in the head. */
  feed: string;
}

interface BlogListPageProps {
  site: SiteConfig;
  language: SiteLanguage;
  data: BlogListData;
}

const DATE_LOCALES: Record<SiteLanguage, string> = { en: 'en-GB', pl: 'pl-PL', es: 'es-ES' };

export function formatBlogDate(date: string, language: SiteLanguage): string {
  return new Intl.DateTimeFormat(DATE_LOCALES[language], { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${date}T12:00:00Z`));
}

export function blogCopy(site: SiteConfig, language: SiteLanguage): BlogCopy {
  const copy = site.copy[language].blog;
  if (!copy) throw new Error(`Site ${site.id} has no blog copy for ${language}.`);
  return {
    ...copy,
    breadcrumbLabel: {
      en: 'Breadcrumb',
      pl: 'Ścieżka nawigacji',
      es: 'Ruta de navegación',
    }[language],
  };
}

export function blogPath(language: SiteLanguage): string {
  return pathForRoute(language, { name: 'blog' });
}

export function articlePath(language: SiteLanguage, slug: string): string {
  return pathForRoute(language, { name: 'article', slug });
}

/**
 * Blog list. The tag filter is a set of radio inputs and CSS `:has()`, so the
 * page works as static HTML without a client bundle. Without `:has()` every post
 * stays visible, which is still readable.
 */
export function BlogListPage({ site, language, data }: BlogListPageProps) {
  const copy = blogCopy(site, language);
  const nav = site.copy[language].nav;
  const [lead, ...rest] = data.posts;
  const usedTags = BLOG_TAGS.filter((tag) => data.posts.some((post) => post.tags.includes(tag)));

  return (
    <SiteChrome site={site} language={language} route={{ name: 'blog' }}>
      <div className="blog-page">
        <div className="site-container">
          <Breadcrumbs site={site} language={language} items={[{ label: nav.blog ?? 'Blog' }]} />
          <header className="blog-intro">
            <h1>{copy.title}</h1>
            <p>{copy.body}</p>
          </header>

          {data.posts.length === 0 ? (
            <p className="blog-empty">{copy.empty}</p>
          ) : (
            <>
              <div className="blog-filter">
                <input type="radio" name="blog-tag" id="blog-tag-all" defaultChecked />
                {usedTags.map((tag) => (
                  <input key={tag} type="radio" name="blog-tag" id={`blog-tag-${tag}`} />
                ))}
                <div className="blog-chips" role="group" aria-label={copy.allTags}>
                  <label htmlFor="blog-tag-all">{copy.allTags}</label>
                  {usedTags.map((tag) => (
                    <label key={tag} htmlFor={`blog-tag-${tag}`}>{copy.tagLabels[tag]}</label>
                  ))}
                </div>

                <div className="blog-grid">
                  {lead && <LeadCard site={site} language={language} post={lead} copy={copy} />}
                  {rest.map((post) => (
                    <PostCard key={post.slug} language={language} post={post} copy={copy} />
                  ))}
                </div>
              </div>
            </>
          )}

          <p className="blog-feed">
            <a href={data.feed}>
              <SiteIcon name="rss" />
              {copy.rss}
            </a>
          </p>
        </div>
      </div>
    </SiteChrome>
  );
}

function LeadCard({ site, language, post, copy }: {
  site: SiteConfig;
  language: SiteLanguage;
  post: BlogPostMeta;
  copy: BlogCopy;
}) {
  return (
    <article className="blog-lead" data-tags={post.tags.join(' ')}>
      <a href={articlePath(language, post.slug)} className="blog-lead-link">
        <div className="blog-lead-text">
          <p className="blog-meta">
            <span className="blog-tag">{copy.tagLabels[post.tags[0]]}</span>
            <span aria-hidden="true">·</span>
            <span>{copy.minutes.replace('{count}', String(post.readingMinutes))}</span>
          </p>
          <h2>{post.title}</h2>
          <p className="blog-lead-description">{post.description}</p>
          <p className="blog-byline">
            <span className="blog-avatar" aria-hidden="true">KR</span>
            <span>{post.author}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.date}>{formatBlogDate(post.date, language)}</time>
          </p>
        </div>
        <div className="blog-lead-cover" aria-hidden="true">
          <CoverArt site={site} post={post} />
        </div>
      </a>
    </article>
  );
}

function PostCard({ language, post, copy }: {
  language: SiteLanguage;
  post: BlogPostMeta;
  copy: BlogCopy;
}) {
  return (
    <article className="blog-card" data-tags={post.tags.join(' ')}>
      <a href={articlePath(language, post.slug)}>
        <p className="blog-meta">
          <span className="blog-tag">{copy.tagLabels[post.tags[0]]}</span>
          <span aria-hidden="true">·</span>
          <span>{copy.minutes.replace('{count}', String(post.readingMinutes))}</span>
        </p>
        <h2>{post.title}</h2>
        <p className="blog-card-description">{post.description}</p>
        <time dateTime={post.date}>{formatBlogDate(post.date, language)}</time>
      </a>
    </article>
  );
}

/**
 * Cover of a post. A post can ship its own image; otherwise the site draws a
 * simple pitch pattern in the brand colour, so the list never shows a gap.
 */
export function CoverArt({ site, post }: { site: SiteConfig; post: BlogPostMeta }) {
  if (post.cover) {
    return <img src={post.cover} alt="" width={640} height={420} loading="lazy" />;
  }
  return (
    <svg viewBox="0 0 320 210" role="presentation" focusable="false" className="blog-cover-art" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="210" fill="var(--color-pitch)" />
      <g fill="none" stroke="rgb(255 255 255 / 55%)" strokeWidth="2">
        <rect x="70" y="40" width="180" height="130" strokeDasharray="6 6" />
        <circle cx="160" cy="105" r="26" />
      </g>
      <g fill="var(--color-accent)">
        <circle cx="70" cy="40" r="9" />
        <circle cx="250" cy="40" r="9" />
        <circle cx="70" cy="170" r="9" />
        <circle cx="250" cy="170" r="9" />
        <circle cx="160" cy="105" r="9" />
      </g>
      <g fill="#0B1220">
        <circle cx="130" cy="80" r="7" />
        <circle cx="190" cy="130" r="7" />
      </g>
      <title>{site.name}</title>
    </svg>
  );
}

export function Breadcrumbs({ site, language, items }: {
  site: SiteConfig;
  language: SiteLanguage;
  items: { label: string; href?: string }[];
}) {
  const home = pathForRoute(language, { name: 'home' });
  const blog = blogPath(language);
  const blogLabel = site.copy[language].nav.blog ?? 'Blog';
  // The blog list page passes its own label; do not repeat it in the trail.
  const tail = items.length === 1 && items[0].label === blogLabel ? [] : items;
  const trail = [{ label: site.name, href: home }, { label: blogLabel, href: blog }, ...tail];
  const copy = blogCopy(site, language);
  return (
    <nav aria-label={copy.breadcrumbLabel} className="blog-breadcrumbs">
      <ol>
        {trail.map((item, index) => (
          <li key={`${item.label}:${index}`}>
            {item.href && index < trail.length - 1
              ? <a href={item.href}>{item.label}</a>
              : <span aria-current={index === trail.length - 1 ? 'page' : undefined}>{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function BlogTagList({ tags, copy }: { tags: BlogTag[]; copy: BlogCopy }): ReactNode {
  return tags.map((tag) => copy.tagLabels[tag]).join(' · ');
}
