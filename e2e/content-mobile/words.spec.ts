import { expect, test } from '@playwright/test';
import { join } from 'node:path';

/** Labels that broke in the middle of a word on phones (OpenCode review, 28.12). */
const cases = [
  ['auty', '/pl/', '.throwin-zone > span'],
  ['auty', '/es/', '.throwin-zone > span'],
  ['defenso', '/es/', '.kit-bottom-bar a'],
  ['store', '/es/pass/', '.comparison-card th, .comparison-card td'],
  ['store', '/pl/pass/', '.comparison-card th, .comparison-card td'],
] as const;

test('słowa nie łamią się w połowie na telefonie', async ({ page }, { project }) => {
  // One run covers every site: Defensopedia is not a project of this config.
  test.skip(project.name !== 'store', 'runs once');
  let dist = '';
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname !== 'site.test') return route.abort();
    const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    return route.fulfill({ path: join(dist, path) });
  });

  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [app, path, selector] of cases) {
      dist = join(process.cwd(), 'apps', app, 'dist');
      await page.goto('http://site.test' + path);
      await expect(page.locator(selector).first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.locator(selector).evaluateAll(elements => elements.flatMap(element => {
        const words: string[] = [];
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.parentElement?.offsetParent) continue;
          for (const match of (node as Text).data.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const lines = new Set([...range.getClientRects()].map(rect => Math.round(rect.top)));
            // A hyphenated word may wrap at its hyphen.
            if (lines.size > 1 && !match[0].includes('-')) words.push(match[0]);
          }
        }
        return words;
      }));
      expect(broken, `${path} ${width}px`).toEqual([]);
    }
  }
});
