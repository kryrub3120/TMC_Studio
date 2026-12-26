/**
 * E2E: the left menu opens one list at the bottom (graphics, exercises, plans or
 * all of them), and the plan list starts plans and opens them beside the board.
 */

import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, readCloudProjects, useCloudUser } from './cloud-board';

const USER = 'dev-e2e-konspekt-menu';
test.use({ hasTouch: false, viewport: { width: 1440, height: 900 } });

type Stored = { name: string; document: { projectType?: string; sessionPlanDetails?: { date: string } } };

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, USER);
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('each menu entry lists its own kind, closes on a second click and leaves the plan bar in place', async ({ page }) => {
  const strip = page.getByTestId('library-strip');
  await page.getByTestId('rail-session').click();
  await page.getByTestId('create-session-project').click();
  const plan = page.getByTestId('rail-form-session');
  await expect(plan).toBeVisible();

  for (const [entry, type] of [['graphic', 'graphic'], ['exercise', 'exercise'], ['session', 'session'], ['library', 'all']]) {
    await page.getByTestId('rail-' + entry).click();
    await expect(strip.getByTestId('library-title')).toHaveAttribute('data-type', type);
    await expect(strip.locator('[data-testid^="create-"]')).toHaveCount(type === 'all' ? 3 : 1);
    const kinds = await strip.getByTestId('project-badge').evaluateAll(nodes => nodes.map(node => (node as HTMLElement).dataset.kind));
    if (type !== 'all') expect(kinds.filter(kind => (kind === 'animation' || kind === 'board' ? 'graphic' : kind) !== type)).toEqual([]);
  }
  await page.getByTestId('rail-library').click();
  await expect(strip).toBeHidden();
  await expect(plan).toBeVisible();
});

test('1, 2, 3 switch the list and do not place a formation', async ({ page }) => {
  const count = await boardViewport(page).getAttribute('data-element-count');
  const title = page.getByTestId('library-title');
  await page.getByTestId('rail-library').click();
  for (const [key, type] of [['1', 'graphic'], ['2', 'exercise'], ['3', 'session']]) {
    await page.keyboard.press(key);
    await expect(title).toHaveAttribute('data-type', type);
  }
  await page.keyboard.press('k');
  await expect(page.getByTestId('plan-calendar')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('plan-calendar')).toBeHidden();
  await expect(page.getByTestId('library-strip')).toBeVisible();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', count!);
});

test('an empty day starts one plan on that date, and its card opens it beside the board', async ({ page }) => {
  const date = await page.evaluate(() => {
    const day = new Date();
    day.setDate(day.getDate() + 3);
    return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map(n => String(n).padStart(2, '0')).join('-');
  });
  const elements = await boardViewport(page).getAttribute('data-element-count');
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-calendar').click();
  const calendar = page.getByTestId('plan-calendar');
  // Three days ahead may fall in the next month.
  if (!(await calendar.locator(`[data-date="${date}"]`).isVisible())) await calendar.getByRole('button', { name: 'Następny miesiąc' }).click();
  await calendar.locator(`[data-date="${date}"]`).click();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', elements!);
  const plans = async () => (await readCloudProjects(page, USER) as unknown as Stored[])
    .filter(project => project.document.projectType === 'session').map(project => project.document.sessionPlanDetails?.date);
  await expect.poll(plans).toEqual([date]);

  await page.getByRole('button', { name: 'Zamknij panel' }).last().click();
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-card').first().getByRole('button').first().click();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', elements!);
  expect(await plans()).toEqual([date]);
});
