import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { join } from 'node:path';
import { SITE_LANGUAGES } from '../../packages/site-kit/src/types';
import { pathForRoute, type SiteRoute } from '../../packages/site-kit/src/route-map';

const legal = ['terms', 'privacy', 'cookies', 'refunds', 'company'] as const;
for (const app of ['rondo', 'auty', 'store']) {
  for (const language of SITE_LANGUAGES) {
    const routes: SiteRoute[] = [{ name: 'home' }, { name: 'account' }, { name: 'notFound' }];
    if (app === 'store') {
      routes.push({ name: 'pass' });
      for (const document of legal) routes.push({ name: 'legal', document });
    } else {
      routes.push({ name: 'premium' });
      if (app === 'rondo') routes.push({ name: 'rondos' }, { name: 'rondo', slug: 'fixture' });
      else routes.push({ name: 'zone', zone: 'high' }, { name: 'throwIn', slug: 'fixture' });
    }

    for (const route of routes) {
      const path = route.name === 'notFound' ? pathForRoute(language, { name: 'home' }) + '404.html'
        : pathForRoute(language, route);
      test(`${app} ${language} ${path}`, async ({ page }) => {
        const populated = ['rondos', 'rondo', 'zone', 'throwIn'].includes(route.name);
        const dist = join(process.cwd(), 'apps', app, populated ? 'test-results/axe/dist' : 'dist');
        await page.route('**/*', request => {
          const url = new URL(request.request().url());
          if (url.origin !== 'http://site.test') return request.abort();
          let file = url.pathname;
          if (file.endsWith('/')) file += 'index.html';
          if (file.endsWith('/account')) file += '.html';
          return request.fulfill({ path: join(dist, file) });
        });
        await page.goto('http://site.test' + path);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        await expect(page.locator('main')).toBeVisible();
        if (route.name === 'account') await expect(page.locator('main a[href*="login"]')).toBeVisible();
        if (route.name === 'rondos' || route.name === 'zone') {
          await expect(page.locator('main a[href*="/fixture/"]').first()).toBeVisible();
        }
        if (route.name === 'rondo' || route.name === 'throwIn') {
          await expect(page.locator('main h1')).toHaveText('4v2');
        }
        await page.evaluate(async () => { await document.fonts.ready; });
        const { violations } = await new AxeBuilder({ page }).analyze();
        const failures = violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
          .flatMap(v => v.nodes.map(node => `${v.impact} ${v.id} ${node.target}: ${node.failureSummary}`));
        expect(failures).toEqual([]);
      });
    }
  }
}
