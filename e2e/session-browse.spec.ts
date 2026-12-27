/** E2E: looking through a training session: one click per exercise, on the pitch, and nothing lost. */
import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, readCloudProjects, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

const USER = 'dev-e2e-session-browse';

interface Stored {
  id: string;
  document: {
    projectType?: string;
    steps: { elements: { id: string; type: string }[] }[];
    sessionPlanDetails?: { exercises: { projectId: string; durationMinutes: number; notes?: string }[] };
  };
}

const read = async (page: Page) => await readCloudProjects(page, USER) as unknown as Stored[];
const plan = async (page: Page) => (await read(page)).find(project => project.document.projectType === 'session')
  ?.document.sessionPlanDetails?.exercises ?? [];
const players = async (page: Page, id: string) => (await read(page)).find(project => project.id === id)!
  .document.steps[0].elements.filter(element => element.type === 'player').length;
const count = (page: Page) => boardViewport(page).getAttribute('data-element-count');

/** Two boards with a different number of players, both in today's session. */
async function sessionOfTwo(page: Page) {
  await useCloudUser(page, USER);
  await openBoard(page, 'default');
  await page.keyboard.press('Shift+T');
  await page.keyboard.press('Shift+E');
  await page.getByTestId('plan-source').first().click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: 'Zamknij' }).click();
  await expect.poll(async () => (await plan(page)).length).toBe(1);
  // A second board, seeded beside the first with one player less, and put into the plan.
  await page.evaluate(user => {
    const key = `tmc-studio-dev-cloud-projects-${user}`;
    const projects = JSON.parse(localStorage.getItem(key)!);
    const board = projects.find((project: { document: { projectType?: string } }) => project.document.projectType !== 'session');
    const session = projects.find((project: { document: { projectType?: string } }) => project.document.projectType === 'session');
    const second = structuredClone(board);
    second.id = 'second-board';
    second.name = second.document.name = 'Drugie';
    second.document.projectType = 'exercise';
    second.document.steps[0].elements = second.document.steps[0].elements.slice(1);
    session.document.sessionPlanDetails.exercises.push({ id: 'entry-2', projectId: 'second-board', name: 'Drugie', durationMinutes: 10, notes: '' });
    localStorage.setItem(key, JSON.stringify([second, ...projects]));
  }, USER);
  await page.reload();
  await expect(page.getByTestId('rail-form-session').getByTestId('plan-item')).toHaveCount(2);
}

test('one click shows an exercise, a change stays in it, and Delete on the pitch takes a player', async ({ page }) => {
  await sessionOfTwo(page);
  const rows = page.getByTestId('plan-item');
  const [first, second] = (await plan(page)).map(item => item.projectId);
  const before = [await players(page, first), await players(page, second)];
  expect(before[0]).toBe(before[1] + 1);

  await rows.nth(1).click();
  await expect(rows.nth(1)).toHaveAttribute('aria-current', 'true');
  const onSecond = Number(await count(page));
  await rows.first().click();
  await expect.poll(async () => Number(await count(page))).toBe(onSecond + 1);
  // The plan is still the session's, whatever board is under it.
  await expect(rows).toHaveCount(2);

  // The row has the focus; choosing a player takes it away, so Delete removes the player only.
  await rows.nth(1).click();
  await expect.poll(async () => Number(await count(page))).toBe(onSecond);
  await boardViewport(page).click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.press('Delete');
  await expect(rows).toHaveCount(2);
  await expect.poll(async () => Number(await count(page))).toBeLessThan(onSecond);
  // Straight on to the other one: the change is saved where it was made, and only there.
  await rows.first().click();
  await expect.poll(async () => await players(page, second)).toBe(0);
  expect(await players(page, first)).toBe(before[0]);
  expect((await plan(page)).map(item => item.projectId)).toEqual([first, second]);
});

test('minutes stay in the session, and a removed exercise comes back where it was', async ({ page }) => {
  await sessionOfTwo(page);
  const rows = page.getByTestId('plan-item');
  await rows.nth(1).click();
  const edit = page.getByTestId('plan-item-edit');
  await edit.getByRole('spinbutton').fill('22');
  await edit.getByRole('textbox', { name: 'Notatka do tego ćwiczenia' }).fill('Dwa kontakty');
  await rows.first().click();
  await expect.poll(async () => (await plan(page))[1]?.durationMinutes).toBe(22);

  await rows.nth(1).click();
  await edit.getByTestId('plan-remove').click();
  await expect(rows).toHaveCount(1);
  await expect(page.getByTestId('plan-removed')).toContainText('Ćwiczenie zostaje w bibliotece.');
  await page.getByTestId('plan-removed').getByRole('button', { name: 'Cofnij' }).click();
  await expect(rows).toHaveCount(2);
  await expect.poll(async () => (await plan(page))[1]?.notes).toBe('Dwa kontakty');

  await page.reload();
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toHaveAttribute('data-minutes', '22');
  await page.screenshot({ path: 'test-results/session-desktop.png' });
});

test('the settings of a chosen player take the place of the plan and the pitch does not move', async ({ page }) => {
  await sessionOfTwo(page);
  await page.getByTestId('plan-item').first().click();
  await page.keyboard.press('i');
  const box = await boardViewport(page).boundingBox();
  await boardViewport(page).click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ControlOrMeta+a');
  await expect(page.getByTestId('session-back')).toBeVisible();
  await expect(page.getByTestId('rail-form-session')).toBeHidden();
  await expect.poll(() => boardViewport(page).boundingBox()).toEqual(box);
  await page.getByTestId('session-back').click();
  await expect(page.getByTestId('rail-form-session')).toBeVisible();
});

test.describe('phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test('a tap opens the exercise, the drawing goes on the pitch and leads back', async ({ page }) => {
    await sessionOfTwo(page);
    const rows = page.getByTestId('plan-item');
    await rows.nth(1).click();
    const detail = page.getByTestId('session-detail');
    await expect(detail).toContainText('2 z 2');
    await page.screenshot({ path: 'test-results/session-phone-detail.png' });
    await detail.getByRole('button', { name: 'Poprzednie' }).click();
    await expect(detail).toContainText('1 z 2');
    await detail.getByTestId('plan-edit-drawing').click();
    await expect(page.getByTestId('rail-form-session')).toBeHidden();
    await expect(boardViewport(page)).toBeVisible();
    await page.getByTestId('plan-back').click();
    await expect(detail).toContainText('1 z 2');
    await detail.getByRole('button', { name: 'Zamknij' }).click();
    await page.screenshot({ path: 'test-results/session-phone-list.png' });
    await expect(rows).toHaveCount(2);
  });
});

for (const [name, size] of [['tablet-upright', { width: 834, height: 1194 }], ['tablet-lying', { width: 1194, height: 834 }], ['phone-lying', { width: 844, height: 390 }], ['laptop', { width: 1366, height: 768 }]] as const) {
  test.describe(name, () => {
    test.use({ viewport: size });
    test(`the session fits ${name}`, async ({ page }) => {
      // The session is made on a screen that has its keys, then the screen is turned to the one under test.
      await page.setViewportSize({ width: 1440, height: 900 });
      await sessionOfTwo(page);
      await page.setViewportSize(size);
      await page.getByTestId('plan-item').nth(1).click();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `test-results/session-${name}.png` });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}
