/**
 * E2E: price list, sign-in, limit and after-purchase dialogs.
 * They fit every screen, can always be closed, and Escape leaves the board alone.
 */

import { test, expect, type Locator, type Page } from '@playwright/test';
import { boardViewport, openBoard, pressAndExpectCount, clearBoard, useCloudUser } from './cloud-board';

type Language = 'pl' | 'en' | 'es';

async function newVisitor(page: Page, language: Language = 'pl', tutorialCompleted = false) {
  await page.addInitScript(({ language, tutorialCompleted }) => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', language);
    if (!localStorage.getItem('tmc-ui-settings')) {
      localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted, clubWelcomeSeen: true }, version: 0 }));
    }
  }, { language, tutorialCompleted });
}

/** The list of all plans stands behind the window of one plan. */
async function openPriceList(page: Page, plan: 'pro' | 'team' = 'pro') {
  await page.goto(`/board?upgrade=${plan}`);
  await page.getByTestId('plan-window').getByRole('button', { name: /^(Porównaj plany|Comparar planes)$/ }).click();
}

/** The point in the middle of the element belongs to it, so nothing covers it. */
async function expectOnTop(locator: Locator) {
  await expect.poll(() => locator.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !!hit && el.contains(hit);
  })).toBe(true);
}

for (const [width, height] of [[390, 844], [844, 390], [834, 1194], [1366, 768]] as const) {
  test(`the price list scrolls and closes at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await newVisitor(page, 'pl', true);
    await openPriceList(page);
    const dialog = page.getByRole('dialog', { name: 'Wybierz, jak chcesz używać TMC Studio' });
    const close = dialog.getByRole('button', { name: 'Zamknij' });
    await expect(close).toBeInViewport({ ratio: 1 });

    const pass = dialog.getByRole('link', { name: /Zobacz Pass/ });
    const box = (await dialog.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 5000);
    await expect(pass).toBeInViewport({ ratio: 1 });
    await expect(close).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    await close.click();
    await expect(dialog).toHaveCount(0);
  });
}

test('no tour opens over or after the price list', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await newVisitor(page);
  await page.goto('/board?upgrade=pro');
  const buy = page.getByRole('button', { name: 'Wyślij link', exact: true });
  await expect(buy).toBeVisible();
  await expect(page.getByTestId('tutorial-skip')).toHaveCount(0);
  await expectOnTop(buy);

  await page.keyboard.press('Escape');
  await expect(buy).toHaveCount(0);
  await expect(page.getByTestId('tutorial-skip')).toHaveCount(0);
});

test('Escape closes the dialog and keeps the selection on the board', async ({ page }) => {
  await newVisitor(page, 'pl', true);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Control+a');
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');
  await page.keyboard.press('Control+Shift+g');
  const dialog = page.getByRole('dialog', { name: 'Zaloguj się' });
  await expect(dialog).toBeFocused();
  // Delete must not reach the player under the window.
  await page.keyboard.press('Delete');
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('link', { name: 'Polityka prywatności' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Zamknij' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');
});

test('a guest at the step limit can close the window with Escape', async ({ page }) => {
  await newVisitor(page, 'pl', true);
  await openBoard(page);
  const dialog = page.getByRole('dialog', { name: 'TMC Studio Pro' });
  await expect(async () => {
    await page.keyboard.press('n');
    await expect(dialog).toBeVisible({ timeout: 300 });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

for (const [language, title, feature] of [
  ['pl', 'Witaj w planie Pro', 'Eksport PDF grafiki'],
  ['en', 'Welcome to Pro', 'Graphic PDF export'],
  ['es', 'Te damos la bienvenida a Pro', 'PDF del gráfico'],
] as const) {
  test(`the after-purchase window speaks ${language}`, async ({ page }) => {
    await useCloudUser(page, `dev-e2e-paid-${language}`, 'pro');
    await page.addInitScript((lang) => localStorage.setItem('tmc-language', lang), language);
    await page.goto('/board?checkout=success');
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toContainText(feature);
    await expect(dialog).not.toContainText(/Coming|Unlimited projects.*Cloud sync/);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
}

test('after a change to Team a Pro account waits for Team, not for any paid plan', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-pro-to-team', 'pro');
  await page.addInitScript(() => localStorage.setItem('tmc-language', 'pl'));
  await page.goto('/board?checkout=success&plan=team');
  await expect(page.locator('[role="dialog"][aria-busy="true"]')).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(page.getByRole('dialog', { name: 'Witaj w planie Pro' })).toHaveCount(0);
});

for (const [width, height] of [[390, 844], [1366, 768]] as const) {
  test(`a coach with the Pass confirms Team first at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await useCloudUser(page, `dev-e2e-pass-team-${width}`, 'pro');
    await page.addInitScript(() => localStorage.setItem('tmc-language', 'es'));
    const sent: Array<boolean | undefined> = [];
    await page.route('**/.netlify/functions/create-checkout', (route) => {
      const { passConfirmed } = route.request().postDataJSON();
      sent.push(passConfirmed);
      return passConfirmed
        ? route.fulfill({ json: { url: '/board?checkout=cancelled' } })
        : route.fulfill({ status: 409, json: { error: 'x', code: 'pass_held', currency: 'eur', passCycle: 'monthly' } });
    });
    await openPriceList(page, 'team');
    const team = page.getByTestId('plan-team');
    await expect(team).toContainText('29 €');
    const warning = page.getByTestId('pass-team-warning');

    await team.getByRole('button').click();
    await expect(warning).toContainText('40,99 €');
    // Escape closes the warning only; the price list stays.
    await page.keyboard.press('Escape');
    await expect(warning).toHaveCount(0);
    await expect(team).toBeVisible();

    await team.getByRole('button').click();
    const add = warning.getByRole('button', { name: 'Añadir Team' });
    await add.scrollIntoViewIfNeeded();
    await expectOnTop(add);
    expect(sent).toEqual([undefined, undefined]);
    await add.click();
    await expect.poll(() => sent).toEqual([undefined, undefined, true]);
  });
}
