import { BLOG_TAGS, SITE_LANGUAGES, type BlogTag, type SiteLanguage } from './types';

/** A rendered piece of an article: HTML from Markdown, or a drill card placeholder. */
export type BlogBlock =
  | { type: 'html'; html: string }
  | { type: 'drill'; code: string };

export interface BlogHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPostMeta {
  slug: string;
  language: SiteLanguage;
  title: string;
  description: string;
  /** Publication date in `YYYY-MM-DD`. */
  date: string;
  author: string;
  tags: BlogTag[];
  /** Path of the cover image in the site's public folder, or `null` for the drawn cover. */
  cover: string | null;
  /** Three short takeaways shown in the "In short" box. */
  summary: string[];
  /** Slugs of the same article in the other languages. */
  translations: Partial<Record<SiteLanguage, string>>;
  /**
   * Slugs this article was published under before. Each one gets a 301 to the
   * current address, so old links and search results keep working.
   */
  aliases: string[];
  readingMinutes: number;
}

export interface BlogPost extends BlogPostMeta {
  blocks: BlogBlock[];
  headings: BlogHeading[];
  /** Drill codes referenced with `::drill{code="…"}`, in order of appearance. */
  drillCodes: string[];
}

type FrontmatterValue = string | string[] | Record<string, string>;
type Frontmatter = Record<string, FrontmatterValue>;

const WORDS_PER_MINUTE = 180;

/**
 * Parses one Markdown file with a YAML frontmatter block. Only the subset used by
 * the blog is supported: `key: value`, `key: [a, b]`, `key:` followed by `- item`
 * lines, and `key:` followed by indented `subkey: value` lines.
 */
/**
 * Slugs become public URLs, so they stay ASCII: lowercase letters, digits and
 * single hyphens. A file named `perder-el-balón-…` would publish a URL that
 * browsers percent-encode and that no two systems agree on.
 */
export const BLOG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseBlogPost(source: string, options: { slug: string; language: SiteLanguage }): BlogPost {
  if (!BLOG_SLUG_PATTERN.test(options.slug)) {
    throw new Error(`Blog slug "${options.slug}" must match ${BLOG_SLUG_PATTERN} (ASCII letters, digits and hyphens).`);
  }
  const { data, body } = splitFrontmatter(source);
  const title = requiredString(data, 'title');
  const description = requiredString(data, 'description');
  const date = requiredString(data, 'date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Frontmatter "date" must be YYYY-MM-DD, got "${date}".`);
  }
  const tags = stringList(data, 'tags').map((tag) => {
    if (!(BLOG_TAGS as readonly string[]).includes(tag)) {
      throw new Error(`Unknown tag "${tag}". Allowed: ${BLOG_TAGS.join(', ')}.`);
    }
    return tag as BlogTag;
  });
  const translations: Partial<Record<SiteLanguage, string>> = {};
  const rawTranslations = data.translations;
  if (rawTranslations && typeof rawTranslations === 'object' && !Array.isArray(rawTranslations)) {
    for (const language of SITE_LANGUAGES) {
      const slug = rawTranslations[language];
      if (!slug) continue;
      if (!BLOG_SLUG_PATTERN.test(slug)) {
        throw new Error(`Translation slug "${slug}" for "${language}" must match ${BLOG_SLUG_PATTERN}.`);
      }
      translations[language] = slug;
    }
  }
  const { blocks, headings, drillCodes } = renderMarkdown(body);
  return {
    slug: options.slug,
    language: options.language,
    title,
    description,
    date,
    author: optionalString(data, 'author') ?? 'Krystian Rubajczyk',
    tags,
    cover: optionalString(data, 'cover') ?? null,
    summary: stringList(data, 'summary'),
    translations,
    aliases: stringList(data, 'aliases').filter((alias) => alias !== options.slug),
    readingMinutes: readingMinutes(body),
    blocks,
    headings,
    drillCodes,
  };
}

function splitFrontmatter(source: string): { data: Frontmatter; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/.exec(source);
  if (!match) throw new Error('Missing frontmatter block (--- … ---).');
  const data: Frontmatter = {};
  let currentKey: string | null = null;
  for (const raw of match[1].split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^\s/.test(raw) && currentKey) {
      if (line.startsWith('- ')) {
        const list = Array.isArray(data[currentKey]) ? data[currentKey] as string[] : [];
        list.push(unquote(line.slice(2).trim()));
        data[currentKey] = list;
        continue;
      }
      const colon = line.indexOf(':');
      if (colon > 0) {
        const existing = data[currentKey];
        const map = existing && typeof existing === 'object' && !Array.isArray(existing)
          ? existing as Record<string, string>
          : {};
        map[line.slice(0, colon).trim()] = unquote(line.slice(colon + 1).trim());
        data[currentKey] = map;
        continue;
      }
      throw new Error(`Invalid frontmatter line: ${line}`);
    }
    const colon = line.indexOf(':');
    if (colon <= 0) throw new Error(`Invalid frontmatter line: ${line}`);
    const key = line.slice(0, colon).trim();
    const rest = line.slice(colon + 1).trim();
    currentKey = key;
    if (!rest) continue;
    if (rest.startsWith('[') && rest.endsWith(']')) {
      data[key] = rest.slice(1, -1).split(',').map((value) => unquote(value.trim())).filter(Boolean);
      continue;
    }
    data[key] = unquote(rest);
  }
  return { data, body: source.slice(match[0].length) };
}

function unquote(value: string): string {
  if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
    return value.slice(1, -1);
  }
  return value;
}

function requiredString(data: Frontmatter, key: string): string {
  const value = data[key];
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Frontmatter "${key}" is required.`);
  return value.trim();
}

function optionalString(data: Frontmatter, key: string): string | undefined {
  const value = data[key];
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  // YAML null spellings mean "no value" for optional fields such as `cover`.
  if (!trimmed || trimmed === 'null' || trimmed === '~') return undefined;
  return trimmed;
}

function stringList(data: Frontmatter, key: string): string[] {
  const value = data[key];
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  return [];
}

/**
 * Renders the Markdown subset used by the blog: `##`/`###` headings, paragraphs,
 * unordered and ordered lists, blockquotes, horizontal rules, bold, italic,
 * inline code, links and the `::drill{code="R-001"}` directive.
 *
 * The output is split into blocks so the article page can render the drill card
 * as a React component instead of raw HTML.
 */
export function renderMarkdown(markdown: string): { blocks: BlogBlock[]; headings: BlogHeading[]; drillCodes: string[] } {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlogBlock[] = [];
  const headings: BlogHeading[] = [];
  const drillCodes: string[] = [];
  const usedIds = new Set<string>();
  let html: string[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    html.push(`<p>${inline(paragraph.join(' '))}</p>`);
    paragraph = [];
  };
  const flushHtml = () => {
    flushParagraph();
    if (html.length) {
      blocks.push({ type: 'html', html: html.join('\n') });
      html = [];
    }
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) {
      flushParagraph();
      continue;
    }

    const drill = /^::drill\{\s*(?:code\s*=\s*)?["']?([A-Za-z0-9-]+)["']?\s*\}$/.exec(line);
    if (drill) {
      flushHtml();
      const code = drill[1].toUpperCase();
      blocks.push({ type: 'drill', code });
      drillCodes.push(code);
      continue;
    }

    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushParagraph();
      const level = heading[1].length as 2 | 3;
      const text = heading[2].trim();
      const id = uniqueId(slugify(text), usedIds);
      headings.push({ id, text, level });
      html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`);
      continue;
    }

    if (/^---+$/.test(line)) {
      flushParagraph();
      html.push('<hr />');
      continue;
    }

    if (line.startsWith('>')) {
      flushParagraph();
      const quote: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith('>')) {
        quote.push(lines[index].trim().replace(/^>\s?/, ''));
        index += 1;
      }
      index -= 1;
      html.push(`<blockquote><p>${inline(quote.join(' '))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ''));
        index += 1;
      }
      index -= 1;
      html.push(`<ul>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (index < lines.length && /^\d+[.)]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^\d+[.)]\s+/, ''));
        index += 1;
      }
      index -= 1;
      html.push(`<ol>${items.map((item) => `<li>${inline(item)}</li>`).join('')}</ol>`);
      continue;
    }

    paragraph.push(line);
  }

  flushHtml();
  return { blocks, headings, drillCodes };
}

function inline(text: string): string {
  let output = '';
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '`') {
      const end = text.indexOf('`', index + 1);
      if (end > index) {
        output += `<code>${escapeHtml(text.slice(index + 1, end))}</code>`;
        index = end + 1;
        continue;
      }
    }
    if (text.startsWith('**', index)) {
      const end = text.indexOf('**', index + 2);
      if (end > index) {
        output += `<strong>${inline(text.slice(index + 2, end))}</strong>`;
        index = end + 2;
        continue;
      }
    }
    if (character === '*') {
      const end = text.indexOf('*', index + 1);
      if (end > index) {
        output += `<em>${inline(text.slice(index + 1, end))}</em>`;
        index = end + 1;
        continue;
      }
    }
    if (character === '[') {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(text.slice(index));
      if (link) {
        const href = safeHref(link[2]);
        if (href) {
          output += `<a href="${escapeHtml(href)}">${inline(link[1])}</a>`;
          index += link[0].length;
          continue;
        }
      }
    }
    output += escapeHtml(character);
    index += 1;
  }
  return output;
}

/** Only absolute http(s), mailto, root-relative and fragment links are allowed. */
function safeHref(href: string): string | null {
  if (/^(https?:\/\/|mailto:)/i.test(href)) return href;
  if (/^[/#]/.test(href)) return href;
  return null;
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

const DIACRITICS: Record<string, string> = {
  ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z',
  á: 'a', é: 'e', í: 'i', ñ: 'n', ú: 'u', ü: 'u', ö: 'o', ä: 'a', à: 'a', è: 'e', ç: 'c',
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[ąćęłńóśźżáéíñúüöäàèç]/g, (character) => DIACRITICS[character] ?? character)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function uniqueId(base: string, used: Set<string>): string {
  const fallback = base || 'section';
  let id = fallback;
  let counter = 2;
  while (used.has(id)) {
    id = `${fallback}-${counter}`;
    counter += 1;
  }
  used.add(id);
  return id;
}

function readingMinutes(markdown: string): number {
  const words = markdown
    .replace(/::drill\{[^}]*\}/g, ' ')
    .replace(/[#>*_`[\]()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

/** Newest first; ties keep the file order. */
export function byDateDesc(a: BlogPostMeta, b: BlogPostMeta): number {
  return b.date.localeCompare(a.date);
}
