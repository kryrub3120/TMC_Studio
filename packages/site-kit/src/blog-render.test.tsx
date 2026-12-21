import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArticlePage, type ArticleData } from './components/ArticlePage';
import { BlogListPage, type BlogListData } from './components/BlogListPage';
import { parseBlogPost } from './blog';
import type { SiteConfig } from './types';

const site = {
  id: 'rondopedia',
  domain: 'rondopedia.com',
  name: 'Rondopedia',
  wordmark: ['Rondo', 'pedia'],
  logoMark: '/logo-mark.svg',
  contactEmail: 'support@tacticsmadeclear.store',
  copy: {
    en: {
      metaTitle: 'Rondopedia', metaDescription: 'Rondos', tagline: 'Rondos', heroTitle: 'Rondos', heroBody: 'Rondos',
      featuresTitle: 'Features', features: [], statusTitle: 'Soon', statusBody: 'Soon', tmcCtaBody: 'TMC', tmcCtaButton: 'Open',
      footerFamily: 'Family', footerContact: 'Contact', languageLabel: 'Language',
      nav: {
        navigation: 'Navigation', home: 'Rondos', library: 'Rondos', blog: 'Blog', premium: 'Premium', account: 'Account',
        signIn: 'Sign in', signUp: 'Sign up', help: 'Help', legal: ['Terms', 'Privacy', 'Cookies', 'Refunds', 'Company'],
        family: 'Family', store: 'Store', seePremium: 'Premium', studioTitle: 'Studio', openStudio: 'Open', studioBody: 'Body',
      },
      blog: {
        metaTitle: 'Blog', metaDescription: 'Blog', title: 'Blog', body: 'Blog', allTags: 'All',
        tagLabels: { methodology: 'Methodology', training: 'Training', youth: 'Youth', analysis: 'Analysis', technique: 'Technique' },
        inShort: 'In short', inThisArticle: 'In this article', share: 'Share', shareEmail: 'Share by e-mail',
        authorRole: 'UEFA A coach', authorBio: 'Bio', aboutAuthor: 'About', minutes: '{count} min read', free: 'free',
        openDrill: 'Open the rondo', openThrowIn: 'Open the throw-in', saveTitle: 'Save', saveBody: 'Save body',
        saveButton: 'Create account', readNext: 'Read next', older: 'Older', rss: 'RSS', empty: 'Empty',
      },
      notFound: {
        metaTitle: 'Not found', metaDescription: 'Not found', title: 'Not found', body: 'Not found', searchLabel: 'Search',
        searchPlaceholder: 'Search', searchButton: 'Search', suggestionsTitle: 'Try', suggestionHome: 'Home',
        suggestionPremium: 'Premium', suggestionSibling: 'Sibling',
      },
    },
  },
} as unknown as SiteConfig;

const source = `---
title: "The third man"
description: "A pass to the third player beats a press."
date: "2026-12-02"
tags: [methodology]
summary:
  - "A point for the pass to the third player."
translations:
  pl: gra-przez-trzeciego
---

## Why the third man

Text before the drill.

::drill{code="R-001"}

Text after the drill.
`;

const post = parseBlogPost(source, { slug: 'third-man', language: 'en' });

const articleData: ArticleData = {
  post,
  drills: [{
    code: 'R-001', title: 'Dziadek 4v2', summary: 'Four players on the sides.', href: '/rondos/dziadek-4v2/',
    thumbnail: null, library: 'rondo',
  }],
  related: [],
  feed: 'https://rondopedia.com/blog/rss.xml', languages: {},
};

describe('ArticlePage', () => {
  const html = renderToStaticMarkup(<ArticlePage site={site} language="en" data={articleData} />);

  it('renders the title, lead and author box', () => {
    expect(html).toContain('The third man');
    expect(html).toContain('A pass to the third player beats a press.');
    expect(html).toContain('Krystian Rubajczyk');
    expect(html).toContain('UEFA A coach');
  });

  it('renders the "in short" box', () => {
    expect(html).toContain('In short');
    expect(html).toContain('A point for the pass to the third player.');
  });

  it('renders the table of contents from the headings', () => {
    expect(html).toContain('In this article');
    expect(html).toContain('href="#why-the-third-man"');
  });

  it('renders the drill card in place of the directive', () => {
    expect(html).toContain('article-drill');
    expect(html).toContain('Dziadek 4v2');
    expect(html).toContain('Four players on the sides.');
    expect(html).toContain('href="/rondos/dziadek-4v2/"');
    expect(html).toContain('Open the rondo');
    expect(html).not.toContain('::drill');
  });

  it('keeps the text around the drill', () => {
    expect(html).toContain('Text before the drill.');
    expect(html).toContain('Text after the drill.');
  });

  it('links the RSS feed', () => {
    expect(html).toContain('https://rondopedia.com/blog/rss.xml');
  });

  it('drops a drill card that has no data', () => {
    const withoutDrill = renderToStaticMarkup(
      <ArticlePage site={site} language="en" data={{ ...articleData, drills: [] }} />,
    );
    expect(withoutDrill).not.toContain('article-drill');
    expect(withoutDrill).not.toContain('::drill');
  });
});

describe('BlogListPage', () => {
  const data: BlogListData = {
    posts: [post, { ...post, slug: 'second', title: 'Second post', date: '2026-11-20', tags: ['training'] }],
    feed: 'https://rondopedia.com/blog/rss.xml',
  };
  const html = renderToStaticMarkup(<BlogListPage site={site} language="en" data={data} />);

  it('renders the lead post and the remaining cards', () => {
    expect(html).toContain('The third man');
    expect(html).toContain('Second post');
    expect(html).toContain('href="/blog/third-man/"');
    expect(html).toContain('href="/blog/second/"');
  });

  it('renders one filter chip per tag in use', () => {
    expect(html).toContain('id="blog-tag-all"');
    expect(html).toContain('id="blog-tag-methodology"');
    expect(html).toContain('id="blog-tag-training"');
    expect(html).not.toContain('id="blog-tag-youth"');
  });

  it('tags every card so the CSS filter can hide it', () => {
    expect(html).toContain('data-tags="methodology"');
    expect(html).toContain('data-tags="training"');
  });

  it('shows an empty state when there are no posts', () => {
    const empty = renderToStaticMarkup(<BlogListPage site={site} language="en" data={{ posts: [], feed: data.feed }} />);
    expect(empty).toContain('Empty');
    expect(empty).not.toContain('blog-lead');
  });
});
