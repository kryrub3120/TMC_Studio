import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

const size = async (page: Page) => {
  const box = (await boardViewport(page).boundingBox())!;
  return [Math.round(box.width), Math.round(box.height)];
};

test.use({ hasTouch: false, viewport: { width: 1440, height: 900 } });

test('the squad strip takes the bottom bar’s place without resizing the board', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-squad-strip');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  const before = await size(page);
  const count = Number(await board.getAttribute('data-element-count'));
  const strip = page.getByTestId('squad-strip');

  await page.getByTestId('rail-squad').click();
  await expect(strip).toBeVisible();
  await expect(page.getByTestId('motion-step-0')).toBeHidden();
  await page.getByTestId('strip-paste').click();
  await page.getByTestId('strip-bulk').fill('1 Nowak BR\n71 Kobelczuk\nJunior 11');
  await page.getByTestId('strip-bulk-add').click();
  await expect(page.getByTestId('strip-player')).toHaveCount(3);
  await page.getByTestId('strip-team-name').fill('Orły');
  await expect(page.getByTestId('focus-team-home')).toHaveAttribute('aria-label', 'Orły');
  await page.getByTestId('strip-done').click();

  // A tap puts a player on the pitch, another takes them off.
  const newcomer = page.getByRole('button', { name: /71 Kobelczuk/ });
  await newcomer.click();
  await expect(newcomer).toHaveAttribute('aria-pressed', 'true');
  await expect(board).toHaveAttribute('data-element-count', String(count + 1));
  await newcomer.click();
  await expect(board).toHaveAttribute('data-element-count', String(count));
  expect(await size(page)).toEqual(before);

  await page.getByTestId('rail-formations').click();
  await page.getByTestId('focus-formation-4-3-3').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Zastosuj' }).click();
  await expect(board).toHaveAttribute('data-selected-count', '0');
  expect(await size(page)).toEqual(before);

  // The names came with the formation.
  await page.getByTestId('rail-squad').click();
  await expect(page.getByRole('button', { name: /71 Kobelczuk/ })).toHaveAttribute('aria-pressed', 'true');

  // A rename follows the player on the pitch.
  await page.getByTestId('strip-edit').click();
  await page.getByRole('button', { name: /71 Kobelczuk/ }).click();
  await page.getByTestId('strip-player-name').fill('Kowalski');
  await page.getByTestId('strip-player-name').press('Enter');
  await page.getByTestId('strip-done').click();
  await expect(page.getByRole('button', { name: /71 Kowalski/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('strip-close').click();
  await expect(strip).toBeHidden();
  await expect(page.getByTestId('motion-step-0')).toBeVisible();
});

test('print mode keeps the rail, and the strip works there without resizing the board', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-squad-strip-print');
  await openBoard(page, 'default');
  const board = boardViewport(page);
  await page.keyboard.press('w');
  await expect(page.getByTestId('board-rail')).toBeVisible();
  const before = await size(page);
  await page.getByTestId('rail-formations').click();
  await expect(page.getByTestId('squad-strip')).toBeVisible();
  await page.getByTestId('focus-formation-4-4-2').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Zastosuj' }).click();
  await expect(board).toHaveAttribute('data-selected-count', '0');
  expect(await size(page)).toEqual(before);
  await page.keyboard.press('f');
  await expect(page.getByTestId('squad-strip')).toBeVisible();
  await page.getByTestId('strip-close').click();
  await expect(page.getByTestId('focus-dock')).toBeVisible();
});

test('a kit saved as my own is at hand on another board', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-my-kit');
  await openBoard(page, 'default');
  await page.getByTestId('rail-squad').click();
  await page.getByTestId('strip-kit').click();
  await expect(page.getByTestId('strip-kit-mine')).toHaveCount(0);
  await page.getByTestId('strip-kit-navy-skyblue').click();
  await page.getByTestId('strip-kit-save').click();
  await expect(page.getByTestId('strip-kit-mine')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('strip-kit-save')).toHaveCount(0);

  await openBoard(page, 'default');
  await page.getByTestId('rail-squad').click();
  await page.getByTestId('strip-kit').click();
  await page.getByTestId('focus-team-away').click();
  await page.getByTestId('strip-kit-mine').click();
  await expect(page.getByTestId('strip-kit-mine')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('strip-kit-navy-skyblue')).toHaveAttribute('aria-pressed', 'true');
});
