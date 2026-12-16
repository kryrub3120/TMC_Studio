import { describe, expect, it } from 'vitest';
import { parseBlogPost, renderMarkdown, slugify } from './blog';

const post = `---
title: "Gra przez trzeciego"
description: "Podanie do trzeciego zawodnika omija pressing."
date: "2026-12-02"
author: "Krystian Rubajczyk"
tags: [methodology, training]
cover: null
summary:
  - "Punkt za podanie do trzeciego."
  - "Zacznij od 4v2 z jokerem."
translations:
  en: third-man-run-rondo
  es: tercer-hombre-rondo
---

## Po co trzeci zawodnik

Zawodnik przy piłce **często** nie ma czystego podania do przodu.

::drill{code="R-001"}

## Progresja

1. Klasyczne 4v2.
2. 5v2 z jokerem.

> Rondo uczy gry tylko wtedy, gdy zasady punktowania to nagradzają.
`;

describe('parseBlogPost', () => {
  it('reads the frontmatter and the body', () => {
    const parsed = parseBlogPost(post, { slug: 'gra-przez-trzeciego', language: 'pl' });
    expect(parsed.title).toBe('Gra przez trzeciego');
    expect(parsed.description).toBe('Podanie do trzeciego zawodnika omija pressing.');
    expect(parsed.date).toBe('2026-12-02');
    expect(parsed.author).toBe('Krystian Rubajczyk');
    expect(parsed.tags).toEqual(['methodology', 'training']);
    expect(parsed.cover).toBeNull();
    expect(parsed.summary).toEqual(['Punkt za podanie do trzeciego.', 'Zacznij od 4v2 z jokerem.']);
    expect(parsed.translations).toEqual({ en: 'third-man-run-rondo', es: 'tercer-hombre-rondo' });
    expect(parsed.slug).toBe('gra-przez-trzeciego');
    expect(parsed.language).toBe('pl');
  });

  it('collects headings and drill codes', () => {
    const parsed = parseBlogPost(post, { slug: 'gra-przez-trzeciego', language: 'pl' });
    expect(parsed.headings.map((heading) => heading.text)).toEqual(['Po co trzeci zawodnik', 'Progresja']);
    expect(parsed.headings.every((heading) => heading.level === 2)).toBe(true);
    expect(parsed.drillCodes).toEqual(['R-001']);
  });

  it('splits the body into HTML blocks and drill blocks', () => {
    const parsed = parseBlogPost(post, { slug: 'gra-przez-trzeciego', language: 'pl' });
    expect(parsed.blocks.map((block) => block.type)).toEqual(['html', 'drill', 'html']);
    const drill = parsed.blocks[1];
    expect(drill.type === 'drill' && drill.code).toBe('R-001');
  });

  it('rejects an unknown tag', () => {
    const broken = post.replace('tags: [methodology, training]', 'tags: [methodology, nonsense]');
    expect(() => parseBlogPost(broken, { slug: 'x', language: 'pl' })).toThrow(/Unknown tag/);
  });

  it('rejects a missing frontmatter block', () => {
    expect(() => parseBlogPost('## Only a heading', { slug: 'x', language: 'pl' })).toThrow(/frontmatter/);
  });

  it('rejects a date in the wrong format', () => {
    const broken = post.replace('date: "2026-12-02"', 'date: "2 December 2026"');
    expect(() => parseBlogPost(broken, { slug: 'x', language: 'pl' })).toThrow(/YYYY-MM-DD/);
  });

  it('defaults the author when the frontmatter omits it', () => {
    const withoutAuthor = post.replace('author: "Krystian Rubajczyk"\n', '');
    expect(parseBlogPost(withoutAuthor, { slug: 'x', language: 'pl' }).author).toBe('Krystian Rubajczyk');
  });

  it('rejects a slug that is not ASCII lowercase with hyphens', () => {
    for (const slug of ['perder-el-balón-tras-un-saque', 'Perder-El-Balon', 'perder_el_balon', 'perder--el', '-perder', 'perder-']) {
      expect(() => parseBlogPost(post, { slug, language: 'es' })).toThrow(/must match/);
    }
    expect(parseBlogPost(post, { slug: 'perder-el-balon-tras-un-saque', language: 'es' }).slug)
      .toBe('perder-el-balon-tras-un-saque');
  });

  it('rejects a translation slug that is not ASCII lowercase with hyphens', () => {
    const broken = post.replace('es: tercer-hombre-rondo', 'es: tercer-hombre-rondó');
    expect(() => parseBlogPost(broken, { slug: 'gra-przez-trzeciego', language: 'pl' })).toThrow(/must match/);
  });

  it('reads the legacy slugs of a renamed article', () => {
    const renamed = post.replace('translations:', 'aliases:\n  - stary-slug\n  - gra-przez-trzeciego\ntranslations:');
    const parsed = parseBlogPost(renamed, { slug: 'gra-przez-trzeciego', language: 'pl' });
    // The current slug is not repeated as its own alias.
    expect(parsed.aliases).toEqual(['stary-slug']);
    expect(parseBlogPost(post, { slug: 'gra-przez-trzeciego', language: 'pl' }).aliases).toEqual([]);
  });
});

describe('renderMarkdown', () => {
  it('renders headings with stable ids', () => {
    const { blocks } = renderMarkdown('## Po co trzeci zawodnik\n\n## Po co trzeci zawodnik');
    const html = blocks.map((block) => block.type === 'html' ? block.html : '').join('');
    expect(html).toContain('<h2 id="po-co-trzeci-zawodnik">');
    expect(html).toContain('<h2 id="po-co-trzeci-zawodnik-2">');
  });

  it('renders bold, italic, inline code and links', () => {
    const { blocks } = renderMarkdown('**bold** *italic* `code` [link](https://example.com)');
    const html = blocks[0].type === 'html' ? blocks[0].html : '';
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
    expect(html).toContain('<code>code</code>');
    expect(html).toContain('<a href="https://example.com">link</a>');
  });

  it('drops unsafe link targets', () => {
    const { blocks } = renderMarkdown('[click](javascript:alert(1))');
    const html = blocks[0].type === 'html' ? blocks[0].html : '';
    // The unsafe target is not turned into an anchor; the text stays escaped.
    expect(html).not.toContain('<a href="javascript:');
    expect(html).not.toContain('href="javascript');
  });

  it('escapes HTML in the source', () => {
    const { blocks } = renderMarkdown('A <script>alert(1)</script> tag');
    const html = blocks[0].type === 'html' ? blocks[0].html : '';
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
  });

  it('renders ordered and unordered lists', () => {
    const { blocks } = renderMarkdown('- one\n- two\n\n1. first\n2. second');
    const html = blocks.map((block) => block.type === 'html' ? block.html : '').join('');
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>');
    expect(html).toContain('<ol><li>first</li><li>second</li></ol>');
  });

  it('accepts the drill directive with and without the code key', () => {
    expect(renderMarkdown('::drill{code="R-001"}').drillCodes).toEqual(['R-001']);
    expect(renderMarkdown('::drill{R-001}').drillCodes).toEqual(['R-001']);
    expect(renderMarkdown('::drill{code="a-001"}').drillCodes).toEqual(['A-001']);
  });

  it('keeps a drill directive out of the HTML blocks', () => {
    const { blocks } = renderMarkdown('Text before.\n\n::drill{code="R-001"}\n\nText after.');
    expect(blocks.map((block) => block.type)).toEqual(['html', 'drill', 'html']);
  });
});

describe('slugify', () => {
  it('transliterates Polish and Spanish diacritics', () => {
    expect(slugify('Gra przez trzeciego: jak uczyć jej w rondzie')).toBe('gra-przez-trzeciego-jak-uczyc-jej-w-rondzie');
    expect(slugify('¿Cómo dejar de perder el balón?')).toBe('como-dejar-de-perder-el-balon');
  });
});
