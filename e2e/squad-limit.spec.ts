/** E2E: a full squad says which limit was reached, without a pointer to hover with. */
import { expect, test, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

async function fill(page: Page, count: number) {
  await openBoard(page);
  await page.getByTestId('rail-squad').click();
  await page.getByTestId('strip-paste').click();
  await page.getByTestId('strip-bulk').fill(Array.from({ length: count }, (_, i) => `${i + 1} Zawodnik ${i + 1}`).join('\n'));
  await page.getByTestId('strip-bulk-add').click();
}

const message = (page: Page) => page.getByTestId('strip-popover').getByRole('status');

test('Free: 11 players in the whole squad', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-squad-free', 'free');
  await fill(page, 11);
  await page.getByTestId('strip-add').click();
  await expect(message(page)).toHaveText('Plan Free: do 11 zawodników w składzie. Pro i Team: 35 na drużynę.');
  // Another team has nobody, yet the squad is full.
  await page.getByTestId('focus-team-away').click();
  await page.getByTestId('strip-paste').click();
  await expect(message(page)).toContainText('do 11 zawodników');
});

test('Pro: 35 players in a team', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-squad-pro', 'pro');
  await fill(page, 35);
  await page.getByTestId('strip-add').click();
  await expect(message(page)).toHaveText('Ta drużyna ma już 35 zawodników. To limit na drużynę.');
});
