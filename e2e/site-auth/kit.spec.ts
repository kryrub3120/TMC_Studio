import { expect, test } from '@playwright/test';

for (const lang of ['en', 'pl', 'es'] as const) {
  test('kit ' + lang, async ({ page }) => {
    await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
    await page.goto(lang === 'en' ? '/_kit' : '/' + lang + '/_kit');
    const header = page.getByRole('banner');
    await expect(header.locator('a[href="#sign-in"]:visible')).toBeVisible();
    await page.locator('#account input').check();
    const account = { en: 'My account', pl: 'Moje konto', es: 'Mi cuenta' }[lang];
    await expect(header.getByRole('link', { name: account, exact: true })).toBeVisible();
    await expect(header.locator('a[href="#sign-in"]')).toHaveCount(0);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toContainText(
      {
        pl: 'Pomoc i prawo',
        en: 'Help and legal',
        es: 'Ayuda y avisos legales',
      }[lang],
    );
    await expect(footer.locator('a[href*="/legal/"],a[href*="/prawne/"]')).toHaveCount(5);
    await expect(page.locator('#premium aside')).toContainText('Premium');
    await expect(page.locator('#plans [role=status]')).toHaveCount(3);
    await expect(page.locator('meter[value="2"][max="3"]')).toBeVisible();
    await expect(page.locator('meter[value="3"][max="3"]')).toBeVisible();
    await expect(page.locator('main + section a[href^="https://tmcstudio.app"]')).toBeVisible();
    // "Open TMC Studio" must open the board, also for a guest, never the TMC home page.
    const studioLinks = await page.locator('a[href^="https://tmcstudio.app"]').evaluateAll(links =>
      links.map(link => new URL((link as HTMLAnchorElement).href)));
    expect(studioLinks.length).toBeGreaterThan(0);
    for (const url of studioLinks) {
      expect(url.pathname, url.href).toMatch(/^\/(board|import\/drill\/[a-z0-9-]+)$/);
      expect(url.searchParams.get('lang'), url.href).toBe(lang);
    }
    await expect(page.locator('main + section h2')).toContainText(
      {
        pl: 'narysowano w TMC Studio',
        en: 'drawn in TMC Studio',
        es: 'dibujado en TMC Studio',
      }[lang],
    );
    const bar = page.locator('.kit-bottom-bar');
    await expect(bar).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link')).toHaveCount(4);
    const cards = page.locator('#library article');
    await expect(cards).toHaveCount(4);
    const heart = cards.first().locator('button[aria-pressed]');
    await heart.click();
    await expect(heart).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#saved li')).toHaveCount(2);
    const trigger = page.locator('#library button[aria-haspopup="dialog"]');
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await dialog.locator('button[aria-pressed]').first().click();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(cards).toHaveCount(4);
    await trigger.click();
    await dialog.locator('button[aria-pressed]').first().click();
    await dialog.locator('button[type=submit]').click();
    await expect(cards).toHaveCount(1);
    const chip = page.locator('#search button[aria-pressed]').first();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await chip.click();
    await expect(cards).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}
