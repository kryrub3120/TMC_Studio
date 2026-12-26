/**
 * E2E: the owner's list of public links, from "Share" and from the account.
 * Turning a link off asks first, and only the confirmation does it.
 */

import { test, expect, type Page } from '@playwright/test';
import { clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

async function sharedBoard(page: Page, user: string) {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await useCloudUser(page, user, 'free');
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.getByTestId('topbar-share').click();
  await page.getByTestId('share-link-copy').click();
  await expect(page.getByTestId('share-link-url')).toBeVisible();
}

test('from Share: Cancel, Escape and back keep the link; confirming turns it off', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await sharedBoard(page, 'dev-e2e-links-share');
  const url = (await page.getByTestId('share-link-url').textContent())!;
  await expect(page.getByTestId('share-link-all')).toContainText('(1)');
  await page.getByTestId('share-link-all').click();
  await expect(page.getByTestId('links-count')).toHaveText('1 z 20');
  await page.getByTestId('links-copy').click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);

  for (const leave of [
    () => page.getByTestId('links-cancel').click(),
    () => page.keyboard.press('Escape'),
    () => page.goBack(),
  ]) {
    await page.getByTestId('links-off').click();
    await expect(page.getByTestId('links-confirm')).toBeVisible();
    await leave();
    await expect(page.getByTestId('links-confirm')).toHaveCount(0);
    await expect(page.getByTestId('links-row')).toHaveCount(1);
  }

  await page.getByTestId('links-off').click();
  await page.getByTestId('links-confirm-off').click();
  await expect(page.getByTestId('links-row')).toHaveCount(0);
  const visitor = await context.newPage();
  await visitor.goto(url);
  await expect(visitor.getByText('Ten link jest wyłączony')).toBeVisible();
  await visitor.close();

  // Back in "Share" the board has no link any more.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('share-link-copy')).toBeVisible();
  await expect(page.getByTestId('share-link-url')).toHaveCount(0);
  await expect(page.getByTestId('share-link-off')).toHaveCount(0);
});

test('from the account: the row counts the links, and Escape goes back one step', async ({ page }) => {
  await sharedBoard(page, 'dev-e2e-links-account');
  await page.getByTestId('show-sheet-close').click();
  await page.keyboard.press('Escape');
  await page.getByTestId('topbar-user-button').click();
  await expect(page.getByTestId('settings-links-count')).toHaveText('1');
  await page.getByTestId('settings-section-links').click();
  await expect(page.getByTestId('links-row')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-view-konto')).toBeVisible();
});

/** Test logins keep their links in the browser, so the list can be filled by hand. */
const seed = (page: Page, amount: number) => page.addInitScript((count) => {
  if (localStorage.getItem('tmc-dev-shares')) return;
  localStorage.setItem('tmc-dev-shares', JSON.stringify(Object.fromEntries(Array.from({ length: count }, (_, i) => [
    i.toString(16).padStart(32, '0'),
    {
      sourceKey: `seed-${i}`, projectId: null, view: i % 2 ? '25d' : 'flat', preview: null,
      title: i === 0 ? 'Wyjście spod pressingu przez bocznego obrońcę z bardzo długą nazwą' : `Ćwiczenie ${i}`,
      createdAt: '2026-12-01T10:00:00.000Z', updatedAt: new Date(Date.UTC(2026, 11, 26) - i * 86400000).toISOString(),
    },
  ]))));
}, amount);

for (const [amount, counted, full, rows] of [[0, null, 0, 0], [20, '20 z 20', 1, 20], [34, '34', 1, 20]] as const) {
  test(`a free account with ${amount} links`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
    await useCloudUser(page, `dev-e2e-links-${amount}`, 'free');
    await seed(page, amount);
    await openBoard(page);
    await page.getByTestId('phone-menu').click();
    await page.getByTestId('phone-menu-account').click();
    await page.getByTestId('settings-section-links').click();
    await expect(page.getByTestId('shared-links')).toBeVisible();
    await expect(page.getByTestId('links-row')).toHaveCount(rows);
    await expect(page.getByTestId('links-full')).toHaveCount(full);
    if (counted) await expect(page.getByTestId('links-count')).toHaveText(counted);
    else await expect(page.getByTestId('links-share')).toBeVisible();
    if (amount > 20) {
      await page.getByTestId('links-more').click();
      await expect(page.getByTestId('links-row')).toHaveCount(amount);
    }
  });
}
