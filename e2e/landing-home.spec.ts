import { expect, test, type Page } from '@playwright/test';

const pitch = (page: Page) => page.getByTestId('hero-pitch');
const ten = (page: Page) => page.getByRole('button', { name: /^(Zawodnik|Player|Jugador) 10/ });

async function dragTen(page: Page) {
  const from = (await ten(page).locator('circle[fill="transparent"]').boundingBox())!;
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y + 60, { steps: 6 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  // The ten stands still from the start.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
});

test('the move is shown once by itself, then the ten waits', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/pl/');
  await expect(page.getByRole('button', { name: 'Zatrzymaj' })).toBeVisible();
  await expect(pitch(page)).toHaveClass(/is-tilted/);
  await expect(page.locator('.tmc-pitch-caption')).toHaveText('Gol', { timeout: 20_000 });
  await expect(page.locator('.tmc-pitch-caption')).toHaveText('Budowanie 1-4-2-4');
  await expect(pitch(page)).not.toHaveClass(/is-tilted/);
  // Nobody has arranged anything yet.
  await expect(page.getByRole('link', { name: 'Otwórz całą tablicę' }).last()).toHaveAttribute('href', /\/board$/);
});

test('the arranged move opens in the editor, without an account', async ({ page }) => {
  await page.goto('/pl/');
  await expect(pitch(page)).toHaveAttribute('data-ten', '478,402');
  await dragTen(page);
  await expect(pitch(page)).not.toHaveAttribute('data-ten', '478,402');
  const arranged = (await pitch(page).getAttribute('data-ten'))!.replace(',', '-');

  const open = page.getByRole('link', { name: 'Otwórz całą tablicę' }).last();
  await expect(open).toHaveAttribute('href', `/import/demo/${arranged}?lang=pl`);
  await open.click();
  await expect(page).toHaveURL(/\/board$/);
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('tmc-studio-board') ?? 'null');
    return saved && [saved.name, saved.steps.length];
  })).toEqual(['Budowanie 1-4-2-4', 9]);
});

test('a board the visitor already has is not replaced', async ({ page }) => {
  await page.goto('/import/demo/500-300?lang=en');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tmc-studio-board') !== null)).toBe(true);
  // Changed, so it is theirs: an untouched demo would simply give way.
  await expect(page.locator('canvas').first()).toBeVisible();
  const first = await page.evaluate(() => localStorage.getItem('tmc-studio-board'));
  await page.keyboard.press('p');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tmc-studio-board'))).not.toBe(first);
  const before = await page.evaluate(() => localStorage.getItem('tmc-studio-board'));
  await page.goto('/import/demo/450-420?lang=en');
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('tmc-studio-board'))).toBe(before);
});

test('trying the pitch loads no editor and saves nothing', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const before = [...scripts];
  await dragTen(page);
  await pitch(page).getByRole('button', { name: '2.5D' }).click();
  await page.getByRole('button', { name: 'Save video' }).click();
  await expect(page.getByRole('dialog', { name: 'Save this move' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(scripts).toEqual(before);
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('tmc-studio-board'))).toBeNull();
});

test('the ten also moves with the keyboard, and reduced motion shows the end at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/es/');
  await ten(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(pitch(page)).toHaveAttribute('data-ten', '458,402');
  await page.keyboard.press('Enter');
  await expect(pitch(page).locator('.tmc-pitch-goal')).toHaveAttribute('opacity', '1');
  expect(await page.locator('video').first().evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test('the three offers and their links', async ({ page }) => {
  await page.goto('/pl/');
  await expect(page.getByRole('link', { name: 'Wybierz Pro' })).toHaveAttribute('href', '/board?upgrade=pro');
  await expect(page.locator('.tmc-price').filter({ visible: true }).nth(1)).toHaveText(/^29\szł miesięcznie$/);
  await page.getByRole('button', { name: 'Drużynę ze sztabem' }).click();
  await expect(page.getByRole('link', { name: 'Wybierz Team' })).toHaveAttribute('href', '/board?upgrade=team');
  await page.getByRole('button', { name: 'Mamy wiele drużyn' }).click();
  await expect(page.getByRole('link', { name: 'Zapytaj o wycenę' })).toHaveAttribute('href', '/pl/pricing#club');
  await expect(page.getByRole('link', { name: 'Porównaj wszystkie plany' })).toHaveAttribute('href', '/pl/pricing/');
});

test('every picture and film on the page exists', async ({ page, request }) => {
  for (const path of ['/', '/pl/', '/es/']) {
    await page.goto(path);
    const files = await page.locator('main img').evaluateAll((images) => images.map((image) => image.getAttribute('src')!));
    for (const video of await page.locator('video').all()) {
      await video.scrollIntoViewIfNeeded();
      await expect(video).toHaveAttribute('src', /\.mp4$/);
      files.push((await video.getAttribute('src'))!, (await video.getAttribute('poster'))!);
    }
    for (const file of files) {
      expect((await request.get(file)).headers()['content-type'], file).toMatch(/^(image|video)\//);
    }
  }
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a finger moves the ten, and elsewhere on the pitch scrolls the page', async ({ page }) => {
    await page.goto('/pl/');
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (x: number, y: number, dx: number, dy: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const box = (await ten(page).locator('circle[fill="transparent"]').boundingBox())!;
    await swipe(box.x + box.width / 2, box.y + box.height / 2, -60, -40);
    await expect(pitch(page)).not.toHaveAttribute('data-ten', '478,402');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    const field = (await pitch(page).locator('svg').boundingBox())!;
    await swipe(field.x + 30, field.y + field.height - 20, 0, -200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  });
});
