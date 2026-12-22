import { expect, test, type Page } from '@playwright/test';

const films = (page: Page) => page.getByTestId('hero-films');
const paused = (page: Page) => films(page).locator('video').evaluate((video: HTMLVideoElement) => video.paused);

test.describe('landing films and keyboard demo', () => {
  test('the film plays by itself, can be paused and stays paused', async ({ page }) => {
    await page.goto('/pl/');
    const pause = films(page).getByRole('button', { name: /^Zatrzymaj/ });
    await expect(pause).toBeVisible();
    await pause.click();
    await expect(films(page).getByRole('button', { name: /^Odtwórz/ })).toBeVisible();

    // Leaving the screen and coming back must not undo the visitor's choice.
    await page.locator('footer').scrollIntoViewIfNeeded();
    await films(page).scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    expect(await paused(page)).toBe(true);

    await films(page).getByRole('button', { name: 'Rondo', exact: true }).click();
    await expect(films(page)).toHaveAttribute('data-film', 'rondo');
    await expect(films(page).locator('video')).toHaveAttribute('src', '/landing/show-rondo-pl.mp4');
  });

  test('every picture and film on the page exists', async ({ page, request }) => {
    for (const language of ['', 'pl/', 'es/']) {
      await page.goto(`/${language}`);
      for (const film of await films(page).getByRole('group').getByRole('button').all()) {
        await film.click();
        const poster = await films(page).locator('video').getAttribute('poster');
        for (const file of [poster!, poster!.replace('.webp', '.mp4')]) {
          expect((await request.get(file)).headers()['content-type'], file).toMatch(/^(image|video)\//);
        }
      }
      const code = language.slice(0, 2) || 'en';
      const files = [`ipad-${code}.webp`, `ipad-${code}.mp4`, `phone-match-${code}.webp`, `phone-match-${code}.mp4`].map((file) => `/landing/${file}`);
      files.push(...await page.locator('main img').evaluateAll((images) => images.map((image) => image.getAttribute('src')!)));
      for (const file of files) {
        expect((await request.get(file)).headers()['content-type'], file).toMatch(/^(image|video)\//);
      }
    }
  });

  test('reduced motion: nothing plays until asked', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/es/');
    await expect(films(page).locator('video')).toHaveAttribute('src', /show-match-es/);
    await page.waitForTimeout(500);
    expect(await paused(page)).toBe(true);
    await films(page).getByRole('button', { name: /^Reproducir/ }).click();
    await expect.poll(() => paused(page)).toBe(false);
  });

  test('the shortcuts work on the pitch and only while it has focus', async ({ page }) => {
    await page.goto('/pl/');
    const demo = page.getByTestId('keyboard-demo');
    const pitch = demo.getByRole('group');
    const first = await demo.getAttribute('data-formation');
    await page.keyboard.press('2');
    await expect(demo).toHaveAttribute('data-formation', first!);

    await pitch.click();
    await page.keyboard.press('2');
    await expect(demo).not.toHaveAttribute('data-formation', first!);
    await expect(demo.getByRole('status')).toContainText('4-4-2');
    const lines = await pitch.locator('svg polygon').count();
    await page.keyboard.press('a');
    await expect(pitch.locator('svg polygon')).toHaveCount(lines + 1);

    await page.keyboard.press('Control+z');
    await expect(pitch.locator('svg polygon')).toHaveCount(lines);
    await page.keyboard.press('Control+z');
    await expect(demo).toHaveAttribute('data-formation', first!);

    // Tab still leaves the pitch.
    await page.keyboard.press('Tab');
    await expect(pitch).not.toBeFocused();
    await demo.getByRole('button', { name: '3-5-2' }).click();
    await expect(demo.getByRole('status')).toContainText('3-5-2');
  });

  test('trying the page loads no editor and creates no project', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto('/');
    await expect(films(page).getByRole('button', { name: /^Pause/ })).toBeVisible();
    const before = [...scripts];

    await films(page).getByRole('button', { name: 'Throw-in' }).click();
    await page.getByTestId('keyboard-demo').getByRole('group').click();
    await page.keyboard.press('b');
    await page.keyboard.press('z');
    await page.waitForTimeout(1_000);

    expect(scripts).toEqual(before);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('canvas')).toHaveCount(0);
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys.filter((key) => /project|document|board/i.test(key))).toEqual([]);
  });
});
