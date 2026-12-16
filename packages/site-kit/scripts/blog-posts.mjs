import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Loads the Markdown posts of one site from `content/blog/<locale>/<slug>.md`.
 * The parser is passed in from the SSR bundle, so the same code renders the
 * pages at build time and is covered by the unit tests.
 */
export async function loadBlogPosts(appDir, languages, parseBlogPost) {
  const posts = [];
  for (const language of languages) {
    const directory = join(appDir, 'content', 'blog', language);
    let files;
    try {
      files = await readdir(directory);
    } catch {
      continue;
    }
    for (const file of files.filter((name) => name.endsWith('.md')).sort()) {
      const slug = file.slice(0, -3);
      const source = await readFile(join(directory, file), 'utf8');
      posts.push(parseBlogPost(source, { slug, language }));
    }
  }
  return posts;
}
