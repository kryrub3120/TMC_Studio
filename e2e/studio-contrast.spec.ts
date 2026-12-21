import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  for (const language of ['en', 'pl', 'es']) {
    test(`Studio · kontrast i linki w tekście · ${language} · ${width}px`, async ({ page }) => {
      const prefix = language === 'en' ? '/' : `/${language}/`;
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => localStorage.removeItem('tmc-cookie-consent'));
      for (const route of ['', 'pricing']) {
        const path = prefix + route;
        await test.step(path, async () => {
          await page.goto(path);
          expect(new URL(page.url()).pathname.replace(/\/$/, '')).toEqual(path.replace(/\/$/, ''));
          await expect(page.locator('html')).toHaveAttribute('lang', language);
          await expect(page.locator('main h1').first()).toBeVisible();
          await expect(page.locator('.tmc-cookie')).toBeVisible();
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast', 'link-in-text-block']).analyze();
          expect.soft(violations.map(v => ({
            rule: v.id, nodes: v.nodes.map(n => [n.target, n.failureSummary]),
          })), path).toEqual([]);
        });
      }
    });
  }
}
