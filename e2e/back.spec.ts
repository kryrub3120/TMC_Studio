/** Back in the browser closes one thing at a time and never drops the coach out of the app. */
import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-back');
  // A page before the app, as when the coach comes from a content site.
  await page.goto('/about:blank-before').catch(() => {});
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
  // The first click of a visit: from now on the browser keeps what the app adds.
  await page.mouse.click(700, 300);
});

const back = (page: Page) => page.evaluate(() => window.history.back());
const length = (page: Page) => page.evaluate(() => window.history.length);
const onBoard = (page: Page) => expect(page).toHaveURL(/\/board/);

test('on the bare board back asks first, and a second back leaves', async ({ page }) => {
  await back(page);
  await expect(page.getByTestId('exit-prompt')).toBeVisible();
  await onBoard(page);
  await page.getByTestId('exit-stay').click();
  await expect(page.getByTestId('exit-prompt')).toBeHidden();
  await page.mouse.click(700, 300);
  await back(page);
  await expect(page.getByTestId('exit-prompt')).toBeVisible();
  await back(page);
  await expect(page).not.toHaveURL(/\/board/);
});

test('Escape on the question means stay', async ({ page }) => {
  await back(page);
  await expect(page.getByTestId('exit-prompt')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('exit-prompt')).toBeHidden();
});

const layers: Array<{ name: string; open: (page: Page) => Promise<void>; shown: string }> = [
  { name: 'the panel of the rail', open: (p) => p.getByTestId('rail-add').click(), shown: '[data-testid="board-panel"]' },
  { name: 'the account panel', open: (p) => p.getByTestId('topbar-user-button').click(), shown: '[data-testid="settings-modal"], [data-tour="settings-modal"]' },
  { name: 'the 2.5D show', open: (p) => p.getByTestId('view-tilted').click(), shown: '[data-testid="show"]' },
  { name: 'the full library', open: (p) => p.getByTestId('rail-library').click(), shown: '[data-testid="library-strip"], [data-testid="projects-drawer"]' },
];

for (const layer of layers) {
  test(`back and Escape close ${layer.name}`, async ({ page }) => {
    const shown = page.locator(layer.shown).first();
    await layer.open(page);
    await expect(shown).toBeVisible();
    await back(page);
    await expect(shown).toBeHidden();
    await onBoard(page);
    await expect(page.getByTestId('exit-prompt')).toBeHidden();
    await layer.open(page);
    await expect(shown).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shown).toBeHidden();
    await onBoard(page);
  });
}

test('the window over the show closes before the show', async ({ page }) => {
  await page.getByTestId('view-tilted').click();
  const show = page.getByTestId('show');
  await page.getByTestId('show-save').click();
  await expect(show).toHaveAttribute('data-sheet', 'export');
  await back(page);
  await expect(show).not.toHaveAttribute('data-sheet', 'export');
  await expect(show).toBeVisible();
  await back(page);
  await expect(show).toBeHidden();
  await back(page);
  await expect(page.getByTestId('exit-prompt')).toBeVisible();
  await onBoard(page);
});

test('opening and closing ten times leaves no entries behind', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.keyboard.press('Escape');
  const start = await length(page);
  for (let i = 0; i < 10; i++) {
    await page.getByTestId('rail-add').click();
    await expect(page.getByTestId('board-panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('board-panel')).toBeHidden();
  }
  expect(await length(page)).toBeLessThanOrEqual(start + 1);
});

test('back still closes what is open after a reload', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.reload();
  await expect(page.getByTestId('board-rail')).toBeVisible();
  await page.mouse.click(700, 300);
  await page.getByTestId('rail-add').click();
  await back(page);
  await expect(page.getByTestId('board-panel')).toBeHidden();
  await onBoard(page);
});
