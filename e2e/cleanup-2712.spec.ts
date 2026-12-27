/** The top bar in narrow windows, and the notes that must be said (27.12.2026). */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { boardViewport, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

/** The buttons of the top bar that another button or the edge of the window hides. */
const hidden = (bar: Locator) => bar.locator('button').evaluateAll((buttons) => buttons.flatMap((button) => {
  const box = button.getBoundingClientRect();
  if (!box.width) return [];
  const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  return hit && button.contains(hit) && box.right <= window.innerWidth && box.left >= 0
    ? [] : [button.getAttribute('aria-label') ?? button.textContent];
}));

const barOf = (page: Page) => page.locator('header').first();

test.use({ locale: 'pl-PL' });

test.describe('a large phone lying down', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('has the bar of a phone, with the name of the project', async ({ page }) => {
    await openBoard(page);
    await expect(page.getByTestId('phone-top-bar')).toBeVisible();
    await expect(page.getByTestId('phone-top-bar').getByTestId('project-name')).toBeVisible();
    expect(await hidden(page.getByTestId('phone-top-bar'))).toEqual([]);
  });
});

for (const width of [768, 900]) {
  test(`a window ${width} wide adds from the left menu and hides no button at the top`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await openBoard(page);
    await expect(page.getByTestId('board-rail')).toBeVisible();
    await expect(page.getByTestId('project-name')).toBeVisible();
    expect(await hidden(barOf(page))).toEqual([]);
  });
}

test('a guest is told where the board stays before leaving', async ({ page }) => {
  await page.goto('/');
  await openBoard(page);
  await boardViewport(page).click({ position: { x: 5, y: 5 } });
  await expect.poll(() => page.evaluate(() => window.history.state?.tmcLayer)).toBeGreaterThan(0);
  await page.goBack();
  await expect(page.getByTestId('leave-prompt')).toContainText('Tablica zostaje w tej przeglądarce.');
});

test('closing a film in the making says so and can start it over', async ({ page }) => {
  test.slow();
  await useCloudUser(page, 'dev-e2e-interrupted', 'pro');
  await openBoard(page);
  await pressAndExpectCount(page, 'p', 23);
  await page.keyboard.press('Escape');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('n');
  await page.getByTestId('topbar-save-image').click();
  await page.getByTestId('show-format-film2d').click();
  await page.getByTestId('show-do-save').click();
  await expect(page.getByTestId('show-do-save')).toContainText('%');
  await page.keyboard.press('Escape');
  const toast = page.getByTestId('toast');
  await expect(toast).toContainText('Przerwano zapis filmu');
  const download = page.waitForEvent('download', { timeout: 60_000 });
  await toast.getByRole('button', { name: 'Zacznij jeszcze raz' }).click();
  await download;
});

test('a note stands above the options of an effect, not over them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 860 });
  await openBoard(page);
  await page.keyboard.press('v');
  const options = page.locator('.coach-above .coach-group').first();
  await expect(options).toBeVisible();
  await page.keyboard.press('g');
  const toast = page.getByTestId('toast');
  await expect(toast).toBeVisible();
  const [note, group] = await Promise.all([toast.boundingBox(), options.boundingBox()]);
  expect(note!.y + note!.height).toBeLessThanOrEqual(group!.y);
});
