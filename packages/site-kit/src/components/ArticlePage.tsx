import type { LibraryCode } from '../libraries';
import type { ReactNode } from 'react';
import type { SiteConfig, SiteLanguage } from '../types';
import { pathForRoute } from '../routes';
import { SiteChrome } from './SiteChrome';
import { SiteIcon } from './SiteIcon';
import type { LanguageLinks } from './SiteNavigation';
import { articlePath, blogCopy, blogPath, Breadcrumbs, formatBlogDate } from './BlogListPage';
import type { BlogPost, BlogPostMeta } from '../blog';

/** A drill referenced by `::drill{code="…"}`; only free drills are embedded. */
export interface BlogDrillCard {
  code: string;
  title: string;
  summary: string;
  href: string;
  thumbnail: string | null;
  library: LibraryCode;
}

export interface ArticleData {
  post: BlogPost;
  /** Drill cards for `post.drillCodes`, in the same order. */
  drills: BlogDrillCard[];
  /** Other posts of the same language, newest first. */
  related: BlogPostMeta[];
  /** Absolute URL of the RSS feed. */
  feed: string;
  /** Addresses of the same post in the other languages; the blog list where there is none. */
  languages: LanguageLinks;
}

interface ArticlePageProps {
  site: SiteConfig;
  language: SiteLanguage;
  data: ArticleData;
}

export function ArticlePage({ site, language, data }: ArticlePageProps) {
  const copy = blogCopy(site, language);
  const { post } = data;
  const drills = new Map(data.drills.map((drill) => [drill.code, drill]));
  const shareUrl = `https://${site.domain}${articlePath(language, post.slug)}`;
  const shareSubject = encodeURIComponent(post.title);
  const shareBody = encodeURIComponent(`${post.description}\n\n${shareUrl}`);

  return (
    <SiteChrome site={site} language={language} route={{ name: 'article', slug: post.slug }} languages={data.languages}>
      <article className="article-page">
        <div className="site-container">
          <Breadcrumbs site={site} language={language} items={[
            { label: copy.tagLabels[post.tags[0]], href: blogPath(language) },
            { label: post.title },
          ]} />

          <div className="article-layout">
            <div className="article-main">
              <header className="article-header">
                <h1>{post.title}</h1>
                <p className="article-lead">{post.description}</p>
                <div className="article-byline">
                  <span className="blog-avatar" aria-hidden="true">KR</span>
                  <div>
                    <p className="article-author">{post.author}</p>
                    <p className="article-author-role">{copy.authorRole}</p>
                  </div>
                  <p className="article-dates">
                    <time dateTime={post.date}>{formatBlogDate(post.date, language)}</time>
                    <span aria-hidden="true">·</span>
                    <span>{copy.minutes.replace('{count}', String(post.readingMinutes))}</span>
                  </p>
                  <div className="article-share">
                    <a className="kit-button kit-button-outline" href={`mailto:?subject=${shareSubject}&body=${shareBody}`}>
                      {copy.share}
                    </a>
                  </div>
                </div>
              </header>

              {post.summary.length > 0 && (
                <aside className="article-summary" aria-labelledby="article-summary-title">
                  <h2 id="article-summary-title">{copy.inShort}</h2>
                  <ul>
                    {post.summary.map((item) => (
                      <li key={item}><span aria-hidden="true">✓</span>{item}</li>
                    ))}
                  </ul>
                </aside>
              )}

              <div className="article-body">
                {post.blocks.map((block, index) => block.type === 'drill'
                  ? <DrillEmbed key={`drill-${block.code}-${index}`} drill={drills.get(block.code)} copy={copy} />
                  : <div key={`html-${index}`} dangerouslySetInnerHTML={{ __html: block.html }} />)}
              </div>

              <footer className="article-author-box">
                <span className="blog-avatar blog-avatar-lg" aria-hidden="true">KR</span>
                <div>
                  <p className="article-author">{post.author}</p>
                  <p>{copy.authorBio}</p>
                  <a href={`https://tacticsmadeclear.store${pathForRoute(language, { name: 'about' })}`}>{copy.aboutAuthor}</a>
                </div>
              </footer>
            </div>

            <aside className="article-aside">
              {post.headings.length > 0 && (
                <nav className="article-toc" aria-labelledby="article-toc-title">
                  <h2 id="article-toc-title">{copy.inThisArticle}</h2>
                  <ul>
                    {post.headings.map((heading) => (
                      <li key={heading.id} className={heading.level === 3 ? 'article-toc-sub' : undefined}>
                        <a href={`#${heading.id}`}>{heading.text}</a>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
              <div className="article-save">
                <h2>{copy.saveTitle}</h2>
                <p>{copy.saveBody}</p>
                <a className="kit-button kit-button-brand" href={pathForRoute(language, { name: 'login' })}>
                  {copy.saveButton}
                </a>
              </div>
            </aside>
          </div>
        </div>

        {data.related.length > 0 && (
          <section className="article-related" aria-labelledby="article-related-title">
            <div className="site-container">
              <h2 id="article-related-title">{copy.readNext}</h2>
              <ul>
                {data.related.map((related) => (
                  <li key={related.slug}>
                    <a href={articlePath(language, related.slug)}>
                      <p className="blog-meta">
                        <span className="blog-tag">{copy.tagLabels[related.tags[0]]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{copy.minutes.replace('{count}', String(related.readingMinutes))}</span>
                      </p>
                      <h3>{related.title}</h3>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        <p className="blog-feed site-container">
          <a href={data.feed}><SiteIcon name="rss" />{copy.rss}</a>
        </p>
      </article>
    </SiteChrome>
  );
}

function DrillEmbed({ drill, copy }: { drill: BlogDrillCard | undefined; copy: ReturnType<typeof blogCopy> }): ReactNode {
  if (!drill) return null;
  return (
    <aside className="article-drill">
      <div className="article-drill-cover">
        {drill.thumbnail
          ? <img src={drill.thumbnail} alt="" width={320} height={224} loading="lazy" />
          : <DrillPlaceholder />}
      </div>
      <div className="article-drill-text">
        <p className="blog-meta">
          <span className="blog-tag">{drill.code}</span>
          <span aria-hidden="true">·</span>
          <span>{copy.free}</span>
        </p>
        <h2>{drill.title}</h2>
        <p>{drill.summary}</p>
        <a href={drill.href}>
          {{ rondo: copy.openDrill, throwin: copy.openThrowIn, defence: copy.openDefence }[drill.library]}
          <span aria-hidden="true">→</span>
        </a>
      </div>
    </aside>
  );
}

/** Drawn stand-in for a drill without a thumbnail, so the card keeps its shape. */
function DrillPlaceholder() {
  return (
    <svg viewBox="0 0 320 224" role="presentation" focusable="false" className="blog-cover-art" preserveAspectRatio="xMidYMid slice">
      <rect width="320" height="224" fill="var(--color-pitch)" />
      <g fill="none" stroke="rgb(255 255 255 / 55%)" strokeWidth="2">
        <rect x="70" y="46" width="180" height="132" strokeDasharray="6 6" />
      </g>
      <g fill="var(--color-accent)">
        <circle cx="70" cy="46" r="9" />
        <circle cx="250" cy="46" r="9" />
        <circle cx="70" cy="178" r="9" />
        <circle cx="250" cy="178" r="9" />
      </g>
      <g fill="#0B1220">
        <circle cx="140" cy="92" r="7" />
        <circle cx="180" cy="132" r="7" />
      </g>
    </svg>
  );
}
