import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-language', 'en');
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem(
      'tmc-ui-settings',
      JSON.stringify({
        state: { tutorialCompleted: true, clubWelcomeSeen: true },
        version: 0,
      }),
    );
  });
});

async function boardTheme(page: Page) {
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByTestId('board-viewport').locator('canvas').first()).toBeVisible();
  await page.getByTestId('rail-add').click();
  const panel = page.getByTestId('board-panel');
  await expect(panel.getByRole('heading', { name: 'Players' })).toBeVisible();
  await expect(panel.getByRole('heading', { name: 'Arrows' })).toBeVisible();
  return page.evaluate(async () => {
    await document.fonts.ready;
    return {
      html: [...document.documentElement.classList].sort(),
      body: [...document.body.classList].sort(),
      colorScheme: document.documentElement.style.colorScheme,
      bodyColorScheme: document.body.style.colorScheme,
    };
  });
}

async function openFrom(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator('h1').first()).toBeVisible();
  await page.locator('a[href="/board"]:visible').first().click();
  return boardTheme(page);
}

test('direct board loads only its own faces and no public wrapper', async ({ page }, info) => {
  const fonts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'font') fonts.push(request.url());
  });
  await page.goto('/board');
  const theme = await boardTheme(page);
  await info.attach('direct-board.json', {
    body: JSON.stringify({ theme, fonts }),
    contentType: 'application/json',
  });
  await expect(page.locator('.tmc-public')).toHaveCount(0);
  // Inter for the app, Barlow Condensed for what is written on the pitch.
  for (const font of fonts) expect(decodeURIComponent(font)).toMatch(/[/_-](inter(?:[/_.-]|variable)|barlow-condensed-)/i);
});

for (const path of ['/', '/pricing', '/privacy']) {
  test(`${path} → /board preserves the direct board theme`, async ({ page }) => {
    await page.goto('/board');
    const direct = await boardTheme(page);
    expect(await openFrom(page, path)).toEqual(direct);
  });
}

test('back from board restores landing without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await openFrom(page, '/');
  // Back first closes the Add panel that was opened, one step a press.
  await page.goBack();
  await expect(page.getByTestId('board-panel')).toBeHidden();
  await page.goBack();
  // The coach has already clicked on the board, so it asks before leaving.
  await page.getByTestId('leave-prompt').getByRole('button', { name: 'Leave', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.locator('h1').first()).toBeVisible();
  expect(errors).toEqual([]);
});
