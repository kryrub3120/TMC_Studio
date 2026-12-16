import { readFile } from 'node:fs/promises';
import { pathForRoute, SITE_LANGUAGES } from '@tmc/site-kit';
import { expect, it } from 'vitest';
import { ebookRoute } from './site';

it.each(SITE_LANGUAGES)('renders the interactive waitlist in %s without preselected consent', async language => {
  const path = pathForRoute(language, ebookRoute);
  const html = await readFile(new URL('../dist' + path + 'index.html', import.meta.url), 'utf8');
  expect(html).toContain('https://tacticsmadeclear.store' + path);
  expect(html).toContain('"name":"ebook"');
  expect(html).toMatch(/<input[^>]*name="consent"[^>]*required/);
  expect(html).not.toMatch(/<input[^>]*name="consent"[^>]*checked/);
  expect(html.match(/name="locale"/g)).toHaveLength(3);
  expect(html).not.toContain('POSTMARK_SERVER_TOKEN');
});
