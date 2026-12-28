/**
 * E2E: the left menu opens the lists of graphics, drills and session plans under
 * the pitch, with "new" first, a calendar for the plans and keys 1 2 3, N and K.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBoard, readCloudProjects, useCloudUser } from './cloud-board';

test.use({ viewport: { width: 1440, height: 900 } });

const USER_ID = 'dev-e2e-konspekt-lists';

async function start(page: Page) {
  await useCloudUser(page, USER_ID);
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
}

test('each list shows its own kind, and the keys switch between them', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await page.getByTestId('rail-session').click();
  await expect(strip.getByRole('heading', { name: 'Moje sesje' })).toBeVisible();
  await expect(strip.getByTestId('library-new')).toHaveText('+ Nowa sesja');
  await page.keyboard.press('1');
  await expect(strip.getByRole('heading', { name: 'Grafiki' })).toBeVisible();
  await expect(page.getByTestId('rail-graphics')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('2');
  await expect(strip.getByRole('heading', { name: 'Ćwiczenia' })).toBeVisible();
  await page.keyboard.press('3');
  await page.keyboard.press('k');
  await expect(strip.getByTestId('library-calendar-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(strip.getByTestId('library-calendar-panel')).toBeHidden();
  await expect(strip).toBeVisible();
  // The same menu entry again closes its list.
  await page.getByTestId('rail-session').click();
  await expect(strip).toBeHidden();
});

test('a day picked in the calendar starts a plan for it, and picking it again opens the same one', async ({ page }) => {
  await start(page);
  const day = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 3);
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  });
  type Stored = { document: { projectType?: string; sessionPlanDetails?: { date: string } } };
  const plans = async () => (await readCloudProjects(page, USER_ID) as unknown as Stored[])
    .filter((project) => project.document.projectType === 'session');
  const pick = async () => {
    await page.getByTestId('rail-session').click();
    await page.getByTestId('library-calendar').click();
    const cell = page.locator(`[data-date="${day}"]`);
    if (!(await cell.isVisible())) await page.getByTestId('plan-calendar').getByRole('button', { name: 'Następny miesiąc' }).click();
    await cell.click();
  };
  await pick();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  await expect.poll(async () => (await plans()).map((p) => p.document.sessionPlanDetails?.date)).toEqual([day]);
  await pick();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  expect(await plans()).toHaveLength(1);
});

test('name and date are on the bar, and a date typed in the name goes to the calendar', async ({ page }) => {
  await start(page);
  await page.keyboard.press('Shift+T');
  const bar = page.getByTestId('rail-form-session');
  await page.keyboard.press('Shift+W');
  const name = bar.getByTestId('plan-name');
  await expect(name).toHaveValue('Trening');
  await name.fill('Pressing 28.12.2027');
  await name.press('Enter');
  await expect(bar.getByTestId('plan-day')).toContainText('28 grudnia 2027');
  const back = () => bar.getByTestId('coaching-popover').getByRole('button', { name: 'Zamknij' }).click();
  await back();
  await expect(bar.getByTestId('plan-title')).toHaveText('Pressing');
  type Stored = { name: string; document: { projectType?: string; sessionPlanDetails?: { date: string } } };
  const plans = async () => (await readCloudProjects(page, USER_ID) as unknown as Stored[])
    .filter((project) => project.document.projectType === 'session')
    .map((project) => [project.name, project.document.sessionPlanDetails?.date]);
  await expect.poll(plans).toEqual([['Pressing', '2027-12-28']]);
  await expect(bar.getByTestId('plan-status')).toHaveText('Sesja zapisana');
  // Another free day takes the same plan with it.
  await page.keyboard.press('Shift+W');
  await bar.getByRole('button', { name: 'Jutro' }).click();
  await expect.poll(async () => (await plans()).length).toBe(1);
  await expect.poll(async () => (await plans())[0][1]).not.toBe('2027-12-28');
  await back();
  await expect(bar.getByTestId('plan-title')).toHaveText('Pressing');
});

test('a new plan asks for its day, with the first free one already picked', async ({ page }) => {
  await start(page);
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-strip').getByTestId('library-new').click();
  const dialog = page.getByTestId('new-plan-day');
  const suggested = await dialog.locator('[data-date][aria-pressed="true"]').getAttribute('data-date');
  expect(suggested).toBeTruthy();
  // Another day than the suggested one, in the month that is shown.
  const other = dialog.locator('[data-date][aria-pressed="false"]').nth(20);
  const day = await other.getAttribute('data-date');
  await other.click();
  await page.getByTestId('new-plan-create').click();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
  await expect.poll(async () => (await readCloudProjects(page, USER_ID) as unknown as { document: { projectType?: string; sessionPlanDetails?: { date: string } } }[])
    .filter((project) => project.document.projectType === 'session')
    .map((project) => project.document.sessionPlanDetails?.date)).toEqual([day]);
});
