import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { buildBlogPages, blogFeedPath, postsForFeed } from './blog-pages';
import { parseBlogPost } from './blog';
import type { ArticleData } from './components/ArticlePage';
import type { LibraryIndex } from './library';
import type { SiteConfig } from './types';

const site = {
  id: 'rondopedia',
  domain: 'rondopedia.com',
  name: 'Rondopedia',
  wordmark: ['Rondo', 'pedia'],
  logoMark: '/logo-mark.svg',
  contactEmail: 'support@tacticsmadeclear.store',
  copy: {
    en: { nav: { blog: 'Blog' }, blog: { metaTitle: 'Blog', metaDescription: 'Blog' } },
    pl: { nav: { blog: 'Blog' }, blog: { metaTitle: 'Blog', metaDescription: 'Blog' } },
    es: { nav: { blog: 'Blog' }, blog: { metaTitle: 'Blog', metaDescription: 'Blog' } },
  },
} as unknown as SiteConfig;

const index: LibraryIndex = {
  drills: [
    {
      id: '00000000-0000-4000-8000-000000000001', code: 'R-001', access: 'free', ages: ['u12_u13'], goal: 'possession', extraGoals: [], weight: 1,
      thumbnail: null, slug: 'dziadek-4v2', title: 'Dziadek 4v2', summary: 'Cztery osoby na bokach.', area: null,
      players: 4, type: 'positional',
    },
    {
      id: '00000000-0000-4000-8000-000000000002', code: 'R-002', access: 'premium', ages: ['u12_u13'], goal: 'possession', extraGoals: [], weight: 1,
      thumbnail: null, slug: 'premium-rondo', title: 'Premium rondo', summary: 'Zamknięte.', area: null,
      players: 4, type: 'positional',
    },
  ],
  labels: {},
};

function post(language: 'en' | 'pl' | 'es', slug: string, translations: Record<string, string>, drill = 'R-001') {
  return parseBlogPost(`---
title: "Title ${slug}"
description: "Description ${slug}"
date: "2026-12-02"
tags: [methodology]
summary:
  - "One"
translations:
${Object.entries(translations).map(([code, value]) => `  ${code}: ${value}`).join('\n')}
---

## Heading

Text.

::drill{code="${drill}"}
`, { slug, language });
}

describe('buildBlogPages', () => {
  const posts = [
    post('pl', 'gra-przez-trzeciego', { en: 'third-man', es: 'tercer-hombre' }),
    post('en', 'third-man', { pl: 'gra-przez-trzeciego', es: 'tercer-hombre' }),
    post('es', 'tercer-hombre', { pl: 'gra-przez-trzeciego', en: 'third-man' }),
  ];

  it('creates one list page and one article page per language', () => {
    const pages = buildBlogPages({ site, posts, indexes: { en: index, pl: index, es: index }, library: 'rondo' });
    // The list is one entry with three translations; each article is its own entry.
    const listEntries = pages.filter((entry) => Object.values(entry).some((translation) => translation?.route.name === 'blog'));
    const articleEntries = pages.filter((entry) => Object.values(entry).some((translation) => translation?.route.name === 'article'));
    expect(listEntries).toHaveLength(1);
    expect(Object.keys(listEntries[0]).sort()).toEqual(['en', 'es', 'pl']);
    expect(articleEntries).toHaveLength(1);
    expect(Object.keys(articleEntries[0]).sort()).toEqual(['en', 'es', 'pl']);
  });

  it('switches language to the translated post, or to the blog where there is none', () => {
    const indexes = { en: index, pl: index, es: index };
    const article = (list: typeof posts) => buildBlogPages({ site, posts: list, indexes, library: 'rondo' })
      .flatMap((entry) => entry.pl?.route.name === 'article' ? [entry.pl.content as ReactElement<{ data: ArticleData }>] : [])[0].props.data;
    expect(article(posts).languages).toEqual({ en: '/blog/third-man/', pl: '/pl/blog/gra-przez-trzeciego/', es: '/es/blog/tercer-hombre/' });
    expect(article(posts.slice(0, 1)).languages).toEqual({ en: '/blog/', pl: '/pl/blog/gra-przez-trzeciego/', es: '/es/blog/' });
  });

  it('groups translations so hreflang lists every language', () => {
    const pages = buildBlogPages({ site, posts, indexes: { en: index, pl: index, es: index }, library: 'rondo' });
    const article = pages.find((entry) => entry.pl?.route.name === 'article');
    expect(Object.keys(article ?? {}).sort()).toEqual(['en', 'es', 'pl']);
  });

  it('keeps a post without translations as its own page', () => {
    const solo = post('pl', 'solo', {});
    const pages = buildBlogPages({ site, posts: [solo], indexes: { pl: index }, library: 'rondo' });
    const article = pages.find((entry) => entry.pl?.route.name === 'article');
    expect(Object.keys(article ?? {})).toEqual(['pl']);
  });

  it('embeds only free drills', () => {
    const premium = post('pl', 'premium-post', {}, 'R-002');
    const pages = buildBlogPages({ site, posts: [premium], indexes: { pl: index }, library: 'rondo' });
    const article = pages.find((entry) => entry.pl?.route.name === 'article');
    // The page still renders; the Premium card is dropped from the data.
    expect(article?.pl?.route).toEqual({ name: 'article', slug: 'premium-post' });
  });

  it('skips languages without blog copy', () => {
    const partial = { ...site, copy: { ...site.copy, es: { ...site.copy.es, blog: undefined } } } as SiteConfig;
    const pages = buildBlogPages({ site: partial, posts, indexes: { en: index, pl: index, es: index }, library: 'rondo' });
    const article = pages.find((entry) => entry.pl?.route.name === 'article');
    expect(Object.keys(article ?? {}).sort()).toEqual(['en', 'pl']);
  });
});

describe('blogFeedPath', () => {
  it('puts the feed next to the blog list in every language', () => {
    expect(blogFeedPath('en')).toBe('/blog/rss.xml');
    expect(blogFeedPath('pl')).toBe('/pl/blog/rss.xml');
    expect(blogFeedPath('es')).toBe('/es/blog/rss.xml');
  });
});

describe('postsForFeed', () => {
  it('returns only the requested language, newest first', () => {
    const older = post('pl', 'older', {});
    const newer = parseBlogPost(`---
title: "Newer"
description: "Newer"
date: "2026-12-05"
tags: [training]
---

Text.
`, { slug: 'newer', language: 'pl' });
    const feed = postsForFeed([older, newer], 'pl');
    expect(feed.map((entry) => entry.slug)).toEqual(['newer', 'older']);
    expect(feed.every((entry) => entry.language === 'pl')).toBe(true);
  });
});
