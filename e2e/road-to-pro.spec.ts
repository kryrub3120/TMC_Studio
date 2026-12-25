/**
 * E2E: the way to Pro from the animation. The show is never closed, and what the
 * coach wanted to save is kept across signing in and paying.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

const INTENT = 'tmc-show-intent';

async function animation(page: Page) {
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
}

/** The show, paused, with "what to save" open. */
async function askToSave(page: Page) {
  await page.getByTestId('open-show').click();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'playing');
  await page.getByTestId('show-canvas').click();
  await page.getByTestId('show-save').click();
}

/** The panel stands beside the animation or under it, so nothing of it is covered. */
async function expectClear(page: Page) {
  await expect.poll(async () => {
    const canvas = (await page.getByTestId('show-canvas').boundingBox())!;
    const sheet = (await page.getByTestId('show-sheet').boundingBox())!;
    return Math.round(Math.min(canvas.y + canvas.height - sheet.y, canvas.x + canvas.width - sheet.x));
  }).toBeLessThanOrEqual(1);
}

test('Pro is offered beside the animation, and a stopped payment comes back to it', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-road-cancel', 'free');
  let asked: Record<string, string> | undefined;
  await page.route('**/.netlify/functions/create-checkout', async (route) => {
    asked = route.request().postDataJSON();
    await route.fulfill({ json: { url: '/board?checkout=cancelled' } });
  });
  await animation(page);
  await askToSave(page);
  await expectClear(page);
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'playing');

  await page.getByTestId('show-do-save').click();
  await expect(page.getByTestId('show-sheet')).toContainText('Zapisz ten film w 2,5D');
  await expectClear(page);
  await page.getByTestId('show-cycle-yearly').click();
  await page.getByTestId('show-buy').click();

  // Stripe loads the page anew; the show returns with the same choice.
  await expect(page.getByTestId('show-sheet')).toContainText('Płatność przerwana, animacja czeka');
  await expect(page.getByTestId('show-cycle-yearly')).toHaveAttribute('aria-pressed', 'true');
  await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
  expect(asked).toMatchObject({ priceId: 'price_1U3JblANogcZdSR3PsBkwsqJ' });

  await page.getByTestId('show-sheet-close').click();
  await page.getByTestId('show-close').click();
  expect(await page.evaluate((key) => localStorage.getItem(key), INTENT)).toBeNull();
});

test('after paying, the film in 2.5D is saved without asking again', async ({ page }) => {
  test.slow();
  await useCloudUser(page, 'dev-e2e-road-paid', 'free');
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await page.route('**/.netlify/functions/create-checkout', async (route) => {
    // What the webhook does on the server: the account is Pro when the page is back.
    await page.addInitScript(() => {
      const auth = JSON.parse(localStorage.getItem('tmc-auth')!);
      auth.state.isPro = true;
      auth.state.user.subscription_tier = 'pro';
      localStorage.setItem('tmc-auth', JSON.stringify(auth));
    });
    await route.fulfill({ json: { url: '/board?checkout=success' } });
  });
  await animation(page);
  await askToSave(page);
  await page.getByTestId('show-do-save').click();
  const film = page.waitForEvent('download', { timeout: 100_000 });
  await page.getByTestId('show-buy').click();

  expect((await film).suggestedFilename()).toMatch(/\.(mp4|webm|gif)$/);
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'export');
  await expect(page.getByRole('dialog', { name: 'Witaj w planie Pro' })).toHaveCount(0);
});

test('the price list opened from the show lies over it, with the animation in the Pro card', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await useCloudUser(page, 'dev-e2e-road-plans', 'free');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await page.getByRole('button', { name: 'Pokaz 2,5D' }).click();
  await page.getByTestId('show-canvas').click();
  await page.getByTestId('show-save').click();
  await page.getByTestId('show-do-save').click();
  await page.getByTestId('show-compare').click();

  const list = page.getByRole('dialog', { name: 'Wybierz, jak chcesz używać TMC Studio' });
  await expect(list.getByTestId('pricing-preview')).toBeVisible();
  const [pro, free] = await Promise.all([list.getByTestId('plan-pro').boundingBox(), list.getByTestId('plan-free').boundingBox()]);
  expect(pro!.y).toBeLessThan(free!.y);
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  // Escape closed only the list.
  await expect(page.getByTestId('show-sheet')).toHaveAttribute('data-sheet', 'pro');
});
