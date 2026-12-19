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

test('language switcher does not wrap at 320px in Spanish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ['', 'pricing', 'privacy']) {
    await page.goto(`/es/${route}`);
    const languageSwitcher = page.locator('.tmc-header [role="button"][aria-label="Change language"]');
    await expect(languageSwitcher).toBeVisible();
    const textNode = await languageSwitcher.evaluateHandle(el => el.firstChild);
    expect(await textNode.evaluate(node => node.getClientRects().length)).toBe(1);
  }
});
