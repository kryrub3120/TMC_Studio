/**
 * E2E: a deleted project waits in Trash, Undo and Restore bring it back, and
 * a board still on the pitch never writes into Trash. Also "+ This graphic".
 */

import { expect, test, type Page } from '@playwright/test';
import { clearBoard, expectSavedAfterEdit, openBoard, pressAndExpectCount, readCloudProjects, useCloudUser } from './cloud-board';

type Trashable = { id: string; deleted_at?: string | null; document: { steps: Array<{ elements: unknown[] }>; sessionPlanDetails?: { exercises: unknown[] } } };
const stored = async (page: Page, user: string) => (await readCloudProjects(page, user)) as unknown as Trashable[];

async function savedGraphic(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await expectSavedAfterEdit(page);
}

async function removeCurrent(page: Page) {
  await page.getByTestId('library-trash').click();
  await page.getByRole('button', { name: 'Usuń', exact: true }).click();
}

test('delete, Undo, restore and delete forever', async ({ page }) => {
  const user = 'dev-e2e-trash';
  await savedGraphic(page, user);
  await page.getByTestId('rail-graphics').click();
  await expect(page.getByTestId('library-card')).toHaveCount(1);

  await removeCurrent(page);
  await expect(page.getByTestId('library-card')).toHaveCount(0);
  await page.getByTestId('toast-action').click();
  await expect(page.getByTestId('library-card')).toHaveCount(1);

  await removeCurrent(page);
  await expect(page.getByTestId('library-card')).toHaveCount(0);
  await page.getByTestId('library-trash-open').click();
  await expect(page.getByTestId('trash-card')).toContainText('Zostało dni: 7');
  await page.getByTestId('trash-restore').click();
  await expect(page.getByTestId('trash-card')).toHaveCount(0);
  await page.getByTestId('trash-back').click();
  await expect(page.getByTestId('library-card')).toHaveCount(1);

  await page.getByTestId('library-card').locator('button').first().click();
  await removeCurrent(page);
  await page.getByTestId('library-trash-open').click();
  await page.getByTestId('trash-delete').click();
  await page.getByRole('button', { name: 'Usuń na zawsze', exact: true }).last().click();
  await expect.poll(async () => (await stored(page, user)).length).toBe(0);
});

test('a board deleted while on the pitch leaves it and takes no place on Free', async ({ page }) => {
  const user = 'dev-e2e-trash-open';
  await useCloudUser(page, user, 'free');
  await openBoard(page);
  const live = async () => (await stored(page, user)).filter((project) => !project.deleted_at).length;
  for (const count of [1, 2, 3]) {
    // A new board closes the library.
    if (!await page.getByTestId('library-new').isVisible()) await page.getByTestId('rail-graphics').click();
    await page.getByTestId('library-new').click();
    await expect.poll(live, { timeout: 15_000 }).toBe(count);
  }
  if (!await page.getByTestId('library-new').isVisible()) await page.getByTestId('rail-graphics').click();

  await removeCurrent(page);
  await expect(page.getByTestId('library-card')).toHaveCount(2);
  await page.getByTestId('library-close').click();
  const onPitch = Number(await page.getByTestId('board-viewport').getAttribute('data-element-count'));
  await pressAndExpectCount(page, 'p', onPitch + 1);
  await page.keyboard.press('Escape');
  await expectSavedAfterEdit(page);
  // The edit went into another graphic; the one in Trash was not copied.
  expect((await stored(page, user)).length).toBe(3);

  await page.reload();
  await page.getByTestId('rail-graphics').click();
  await page.getByTestId('library-trash-open').click();
  await page.getByTestId('trash-restore').click();
  await expect.poll(live, { timeout: 15_000 }).toBe(3);
  expect((await stored(page, user)).length).toBe(3);
});

test('deleting the only graphic leaves an empty board that is not saved', async ({ page }) => {
  const user = 'dev-e2e-trash-only';
  await savedGraphic(page, user);
  await page.getByTestId('rail-graphics').click();
  await removeCurrent(page);
  await expect(page.getByTestId('library-card')).toHaveCount(0);
  await page.reload();
  await page.getByTestId('rail-graphics').click();
  await page.getByTestId('library-trash-open').click();
  await page.getByTestId('trash-restore').click();
  await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '1');
  expect((await stored(page, user)).length).toBe(1);
});

test('"+ This graphic" adds the graphic on the pitch to a training', async ({ page }) => {
  const user = 'dev-e2e-add-graphic';
  await savedGraphic(page, user);
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-new').click();
  await page.getByTestId('new-plan-create').click();
  await expect.poll(async () => (await stored(page, user)).length, { timeout: 15_000 }).toBe(2);
  // Back to the graphic, then to the list of trainings.
  await page.getByTestId('rail-graphics').click();
  await page.getByTestId('library-card').locator('button').first().dblclick();
  await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '1');
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-add-graphic').click();
  await expect.poll(async () => (await stored(page, user))
    .map((project) => project.document.sessionPlanDetails?.exercises.length).filter((count) => count !== undefined),
  { timeout: 15_000 }).toEqual([1]);
});

test('a training restored onto a taken day asks for another one', async ({ page }) => {
  const user = 'dev-e2e-trash-day';
  await useCloudUser(page, user);
  await openBoard(page);
  const plans = async () => (await stored(page, user)).filter((project) => !project.deleted_at && project.document.sessionPlanDetails);
  const newPlan = async (count: number) => {
    await page.getByTestId('library-new').click();
    await page.getByTestId('new-plan-create').click();
    await expect.poll(async () => (await plans()).length, { timeout: 15_000 }).toBe(count);
  };
  await page.getByTestId('rail-session').click();
  await newPlan(1);
  // Into Trash behind the app's back, as from another device.
  await page.evaluate((id) => {
    const key = `tmc-studio-dev-cloud-projects-${id}`;
    const list = JSON.parse(localStorage.getItem(key)!);
    for (const project of list) if (project.document.projectType === 'session') project.deleted_at = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify(list));
    localStorage.removeItem('tmc-studio-cloud-project');
    localStorage.removeItem('tmc-studio-board');
  }, user);
  await page.reload();
  await page.getByTestId('rail-session').click();
  await newPlan(1);
  await page.reload();
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-trash-open').click();
  await page.getByTestId('trash-restore').click();
  await expect(page.getByTestId('new-plan-day')).toBeVisible();
  await page.getByTestId('new-plan-create').click();
  await expect.poll(async () => (await plans()).length).toBe(2);
  const days = (await plans()).map((project) => (project.document.sessionPlanDetails as unknown as { date: string }).date);
  expect(new Set(days).size).toBe(2);
});

test('on a phone, Trash is at the end of the full library', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const user = 'dev-e2e-trash-phone';
  await useCloudUser(page, user);
  await page.addInitScript((id) => {
    const key = `tmc-studio-dev-cloud-projects-${id}`;
    if (localStorage.getItem(key)) return;
    const now = new Date().toISOString();
    const document = { version: '1.0', name: 'Stary pressing', createdAt: now, updatedAt: now, currentStepIndex: 0, steps: [{ id: 's1', name: 'Step 1', duration: 0.8, elements: [] }] };
    localStorage.setItem(key, JSON.stringify([{ id: 'p1', user_id: id, name: 'Stary pressing', document, created_at: now, updated_at: now, deleted_at: now, folder_id: null, tags: [] }]));
  }, user);
  await page.goto('/board');
  await page.getByTestId('phone-menu').click();
  await page.getByTestId('phone-menu-library').click();
  await page.getByTestId('library-trash-open').click();
  await expect(page.getByTestId('trash-card')).toContainText('Stary pressing');
  await page.screenshot({ path: '/tmp/shots/trash-phone.png' });
});
