import { expect, test, type Page } from '@playwright/test';

async function expectBoardWithoutAnton(page: Page) {
  await expect(page.getByTestId('board-viewport').locator('canvas').first()).toBeVisible();
  expect(await page.locator('*').evaluateAll(elements =>
    elements.filter(element => /Anton/i.test(getComputedStyle(element).fontFamily))
      .map(element => element.tagName),
  )).toEqual([]);
}

test('direct board uses no Anton', async ({ page }) => {
  await page.goto('/board');
  await expectBoardWithoutAnton(page);
});

for (const path of ['/', '/pricing']) {
  test(`${path} uses Anton only before entering the board`, async ({ page }) => {
    await page.goto(path);
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toHaveClass(/\btmc-display\b/);
    await expect(heading).toHaveCSS('font-family', /^"?Anton"?/);
    await page.locator('header a[href="/board"]').click();
    await expectBoardWithoutAnton(page);
  });
}

for (const language of ['pl', 'es']) {
  test(`public headings fit at 360px in ${language}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of ['', 'pricing', 'privacy', 'football-tactics-board']) {
      await page.goto(`/${language}/${route}`);
      await expect(page.locator('.tmc-display').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.locator('.tmc-display, .tmc-header').evaluateAll(elements =>
        elements.filter(element => element.scrollWidth > element.clientWidth)
          .map(element => element.textContent),
      )).toEqual([]);
    }
  });
}

test('language switcher code stays on one line at 320px in Spanish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ['', 'pricing', 'privacy']) {
    await page.goto(`/es/${route}`);
    // LanguageSwitcher (@tmc/ui): button with the flag and the uppercase language code.
    const code = page.locator('.tmc-header button span.uppercase').first();
    await expect(code).toHaveText(/^es$/i);
    const box = await code.boundingBox();
    // text-xs = 16px line height; two lines ("E" / "S") are 32px.
    expect(box?.height ?? 0).toBeLessThanOrEqual(20);
  }
});

for (const [prefix, demo, updated, registered] of [
  ['', ['Rondo', 'Throw-in', 'Match'], 'December 26, 2026', 'January 10, 2022'],
  ['/pl', ['Rondo', 'Aut', 'Mecz'], '26 grudnia 2026', '10 stycznia 2022'],
  ['/es', ['Rondo', 'Saque de banda', 'Partido'], '26 de diciembre de 2026', '10 de enero de 2022'],
] as const) {
  test('localized landing films and dates ' + (prefix || 'en'), async ({ page }) => {
    await page.goto(prefix + '/');
    await expect(page.getByTestId('hero-films').getByRole('group').getByRole('button')).toHaveText([...demo]);
    await expect(page.locator('video').first()).toHaveAttribute('poster', `/landing/show-rondo-${prefix.slice(1) || 'en'}.webp`);
    await page.goto(prefix + '/privacy');
    await expect(page.locator('main')).toContainText(updated);
    await page.goto(prefix + '/legal');
    await expect(page.locator('main')).toContainText(registered);
  });
}
