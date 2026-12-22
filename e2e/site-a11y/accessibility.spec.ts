import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { join } from 'node:path';

test.beforeEach(async ({ page }, { project }) => {
  const dist = join(process.cwd(), 'apps', project.name, 'test-results/a11y/dist');
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://localhost:55888') {
      return route.fulfill({ json: url.pathname.endsWith('/profiles') ? {} : [] });
    }
    if (url.hostname !== 'site.test') return route.abort();
    const file = url.pathname.replace(/\/$/, '/index.html').replace(/\/account$/, '/account.html');
    return route.fulfill({ path: join(dist, file) });
  });
  await page.addInitScript(() => {
    if (location.pathname.endsWith('/account')) {
      localStorage.setItem('sb-localhost-auth-token', JSON.stringify({
        access_token: 'test', refresh_token: 'test', expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: { id: 'test', email: 'coach@example.com', created_at: '2026-03-01' },
      }));
    }
  });
});

for (const width of [390, 1440]) {
  for (const language of ['en', 'pl', 'es'] as const) {
    test(`axe · ${language} · ${width}px`, async ({ page }, { project }) => {
      const prefix = language === 'en' ? '/' : '/' + language + '/';
      const store = project.name === 'store';
      const routes = store ? ['', 'pass/', 'account', language === 'pl' ? 'e-booki/defending/' : 'ebooks/defending/']
        : ['', 'premium/', 'account'];
      if (project.name === 'defenso') routes.push(
        { en: 'phases/high-press/', pl: 'dzialy/obrona-wysoka/', es: 'fases/presion-alta/' }[language],
        { en: 'collections/', pl: 'kolekcje/', es: 'colecciones/' }[language],
      );
      const drills = {
        rondo: { en: 'rondos/', pl: 'ronda/', es: 'rondos/' },
        auty: { en: 'throw-ins/', pl: 'auty/', es: 'saques/' },
        defenso: { en: 'drills/', pl: 'cwiczenia/', es: 'ejercicios/' },
      }[project.name]?.[language];
      if (drills) routes.push(drills + { en: 'classic-4v2/', pl: 'dziadek-4v2/', es: 'ejercicio-4v2/' }[language]);
      await page.setViewportSize({ width, height: 900 });
      for (const route of routes) {
        const path = prefix + route;
        await test.step(path, async () => {
          await page.goto(path);
          await expect(page.locator('html')).toHaveAttribute('lang', language);
          await expect(page.locator('main h1').first()).toBeVisible();
          if (route === 'account') {
            await expect(page.getByText('coach@example.com', { exact: false }).first()).toBeVisible();
          } else {
            for (const code of [language, 'x-default']) {
              await expect(page.locator(`head link[rel="alternate"][hreflang="${code}"]`)).toHaveCount(1);
            }
          }
          if (route.includes('4v2')) await expect(page.locator('.kit-drill-diagram svg').first()).toBeVisible();
          if (!store && !route) await expect(page.locator('#results')).toHaveAttribute('aria-busy', 'false');
          await expect(page.locator('[tabindex]:not([tabindex="0"]):not([tabindex="-1"])')).toHaveCount(0);
          await expect(page.locator('img:not([alt])')).toHaveCount(0);
          await page.evaluate(() => document.fonts.ready.then(() => undefined));
          if (store && !route) {
            await expect(page.locator('main h1')).toHaveCSS('font-family', /Anton/);
            for (const section of ['header', 'footer']) {
              const wordmark = page.locator(`${section} .kit-brand-wordmark`);
              await expect(wordmark).toBeVisible();
              await expect.poll(() => wordmark.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
            }
          }
          if (!route || route.includes('4v2')) {
            const studio = page.locator('a.kit-button-studio').first();
            await expect(studio).toHaveCSS('background-color', 'rgb(63, 123, 10)');
            await expect(studio).toHaveCSS('color', 'rgb(255, 255, 255)');
          }
          if (route === 'premium/') {
            const pass = page.locator('.kit-button-studio-dark');
            await expect(pass).toHaveCSS('background-color', 'rgb(172, 250, 104)');
            await expect(pass).toHaveCSS('color', 'rgb(16, 29, 38)');
          }
          const { violations } = await new AxeBuilder({ page }).analyze();
          const blocking = violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
          expect.soft(blocking.map(v => ({
            rule: v.id, nodes: v.nodes.map(n => [n.target, n.failureSummary]),
          })), path).toEqual([]);
        });
      }
    });
  }

  test(`Escape i powrót fokusu · ${width}px`, async ({ page }, { project }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/pl/', '/pl/404.html']) {
      await page.goto(path);
      const menu = page.locator('header details').first();
      const trigger = menu.locator('summary');
      await trigger.focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await expect(menu.locator('a:visible').first()).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(menu).not.toHaveAttribute('open');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveCSS('outline-style', 'solid');
    }
    if (width === 390 && project.name !== 'store') {
      await page.goto({ rondo: '/pl/ronda/', auty: '/pl/strefy/wysoka/', defenso: '/pl/dzialy/obrona-wysoka/' }[project.name]!);
      const filters = page.locator('button[aria-haspopup="dialog"]').first();
      await filters.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(filters).toBeFocused();
    }
  });
}

test('Tab przechodzi przez baner cookies, a ustawienia w stopce odzyskują fokus', async ({ page }) => {
  await page.goto('/pl/');
  const policy = page.getByRole('link', { name: 'Polityka cookies', exact: true }).first();
  const reject = page.getByRole('button', { name: 'Odrzucam' });
  await expect(reject).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(policy).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(reject).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(reject).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(page.locator('header a').first()).toBeFocused();
  const settings = page.locator('[data-cookie-settings]');
  await settings.press('Enter');
  await expect(policy).toBeFocused();
  await reject.press('Enter');
  await expect(settings).toBeFocused();
});
