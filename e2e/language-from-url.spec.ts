import { expect, test } from '@playwright/test';

// Rondopedia / Throwinpedia link to TMC Studio with ?lang= (UX-5).
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('e2e-seeded')) {
      sessionStorage.setItem('e2e-seeded', '1');
      localStorage.setItem('tmc-language', 'en');
    }
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
});

test('"Open TMC Studio" from a Spanish site opens the Spanish home page', async ({ page }) => {
  await page.goto('/?lang=es&utm_source=throwinpedia.com');
  await expect(page).toHaveURL(/\/es\/?\?lang=es&utm_source=throwinpedia\.com$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  expect(await page.evaluate(() => localStorage.getItem('tmc-language'))).toBe('es');
});

test('the board opened with ?lang=pl is in Polish', async ({ page }) => {
  await page.goto('/board?lang=pl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl');
  await expect(page.getByRole('button', { name: 'Zaloguj' }).first()).toBeVisible();
});

for (const [from, option, to, lang] of [
  ['/', 'Polski', '/pl/', 'pl'],
  ['/pl/pricing/', 'Español', '/es/pricing/', 'es'],
  ['/es/', 'English', '/', 'en'],
]) {
  test(`choosing ${option} on ${from} opens ${to} and a reload keeps it`, async ({ page }) => {
    await page.goto(from);
    await page.locator('[aria-haspopup="listbox"]').first().click();
    await page.getByRole('option', { name: option }).click();
    await expect(page).toHaveURL(new RegExp(`:\\d+${to}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.reload();
    await expect(page).toHaveURL(new RegExp(`:\\d+${to}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`:\\d+${from}$`));
  });
}

test('a missing page speaks the language of its address', async ({ page }) => {
  await page.goto('/es/no-such-page');
  await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
  await expect(page).toHaveTitle('Página no encontrada | TMC Studio');
});
