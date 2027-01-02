import { readFile } from 'node:fs/promises';
import { pathForRoute, SITE_LANGUAGES } from '@tmc/site-kit';
import { expect, it } from 'vitest';
import { ebookRoute, ebookRoutes } from './site';

/** The consent checkbox, whatever the order of its attributes. */
const consent = (html: string) => html.match(/<input[^>]*name="consent"[^>]*>/)?.[0] ?? '';

it.each(SITE_LANGUAGES)('renders the interactive waitlist in %s without preselected consent', async language => {
  const path = pathForRoute(language, ebookRoute);
  const html = await readFile(new URL('../dist' + path + 'index.html', import.meta.url), 'utf8');
  expect(html).toContain('https://tacticsmadeclear.store' + path);
  expect(html).toContain('"name":"ebook"');
  expect(consent(html)).toMatch(/\srequired/);
  expect(consent(html)).not.toMatch(/\schecked/);
  expect(html.match(/name="locale"/g)).toHaveLength(3);
  expect(html).not.toContain('POSTMARK_SERVER_TOKEN');
});

it.each(SITE_LANGUAGES)('separates all three e-book launches and consent forms in %s', async language => {
  const html = async (path: string) => readFile(new URL('../dist' + path + 'index.html', import.meta.url), 'utf8');
  const home = await html(pathForRoute(language, { name: 'home' }));
  expect(home.match(/class="book book-/g)).toHaveLength(3);
  for (const [index, route] of ebookRoutes.entries()) {
    const path = pathForRoute(language, route);
    expect(home).toContain(`href="${path}"`);
    const page = await html(path);
    expect(page).toContain(`"name":"ebook","data":${index}`);
    expect(consent(page)).toMatch(/\srequired/);
    expect(consent(page)).not.toMatch(/\schecked/);
    if (index === 2) {
      expect(page).toContain('ebook-cover-defence');
      expect(page).toContain('https://defensopedia.com');
    }
  }
});
