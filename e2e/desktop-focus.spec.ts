import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, readCloudProjects, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

/** The exercise fields of the graphic on the pitch: the list of drills, then "describe this board". */
async function openExerciseBar(page: Page) {
  await page.getByTestId('rail-exercise').click();
  await page.getByTestId('library-describe').click();
}

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-desktop-focus');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('the formations strip and second step survive a Focus round trip', async ({ page }) => {
  const viewport = boardViewport(page);
  await expect(viewport).toHaveAttribute('data-step-count', '1');
  await page.keyboard.press('n');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await page.getByTestId('rail-formations').click();
  const strip = page.getByTestId('squad-strip');
  await strip.getByTestId('focus-team-away').click();
  await page.keyboard.press('f');
  await expect(page.getByTestId('board-rail')).toBeHidden();
  await expect(strip.getByTestId('focus-team-away')).toHaveAttribute('aria-pressed', 'true');
  await strip.getByTestId('strip-close').click();
  await expect(page.getByTestId('focus-dock')).toBeVisible();
  await expect(page.getByTestId('motion-step-1')).toBeVisible();
  await page.getByTestId('focus-open-formations').click();
  await expect(strip.getByTestId('focus-team-away')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('touch-exit-focus').click();
  await expect(strip).toHaveAttribute('data-mode', 'forms');
  await expect(viewport).toHaveAttribute('data-step-count', '2');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
});

test('the last explicit mode survives reload in both directions', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('board-rail')).toBeVisible();
  // Leaving Focus drops its history entry a moment later; a reload before that is cancelled.
  await expect.poll(() => page.evaluate(() => window.history.state?.tmcLayer)).toBe(1);
  await page.reload();
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('library shortcuts open the requested type, and the full library can still shrink', async ({ page }) => {
  for (const [type, menu, title] of [['session', 'session', 'Moje sesje'], ['exercise', 'exercise', 'Ćwiczenia'], ['graphic', 'graphics', 'Grafiki'], ['all', 'library', '']]) {
    await page.getByTestId('rail-' + menu).click();
    await expect(page.getByTestId('rail-' + menu)).toHaveAttribute('aria-pressed', 'true');
    const library = page.locator('[data-tour="projects-panel"]');
    if (title) await expect(library.getByRole('heading', { name: title })).toBeVisible();
    else await expect(library.getByTestId('library-type-all')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('library-expand').click();
    await expect(page.getByTestId('library-strip')).toBeHidden();
    await expect(library.getByTestId('library-type-' + type)).toHaveAttribute('aria-pressed', 'true');
    const width = (await library.boundingBox())!.width;
    await page.getByTestId('library-resize').click();
    await expect.poll(async () => (await library.boundingBox())?.width).toBeLessThan(width);
    await library.getByTestId('library-back').click();
    await expect(library).toBeHidden();
  }
});

test('pen opens Focus and returns to Add, the view switches and pitch remain reachable', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('rail-drawing').click();
  await expect(page.getByTestId('touch-exit-focus')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('rail-add')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('rail-layers')).toHaveCount(0);
  await page.getByTestId('view-button').click();
  await expect(page.getByTestId('view-strip')).toContainText('Goście');
  await page.getByTestId('view-close').click();
  await page.getByTestId('rail-pitch').click();
  await expect(page.locator('[data-board-id="half-2d"]')).toBeVisible();
});

test('the right button opens the pitch menu in Focus, Escape closes it and F leaves', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  const viewport = boardViewport(page);
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  const box = (await viewport.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.42, { button: 'right' });
  await expect(page.getByTestId('touch-home')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('touch-tools')).toBeHidden();
  await page.keyboard.press('f');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('the plan is its own project, fed from the board, and survives a reload', async ({ page }) => {
  await openExerciseBar(page);
  const form = page.getByTestId('rail-form-exercise');
  await form.getByRole('spinbutton').first().fill('16');
  await page.getByTestId('coaching-more').click();
  await page.getByTestId('coaching-panel').getByRole('button', { name: '+ Cel' }).click();
  await page.getByTestId('coaching-panel').locator('textarea').first().fill('Pressing');
  await page.getByTestId('rail-add-plan').click();
  const panel = page.getByTestId('rail-form-session');
  const rows = panel.getByTestId('plan-item');
  const popover = page.getByTestId('coaching-popover').or(page.getByTestId('coaching-panel'));
  const total = panel.getByTestId('plan-total');
  const edit = panel.getByTestId('plan-item-edit');
  await popover.getByRole('button', { name: 'Zamknij' }).click();
  await expect(total).toHaveText('16 min');
  // The plan is dated without anyone picking a day.
  await expect(panel.getByTestId('plan-date')).toContainText(/^(Dziś|Jutro), /);
  await panel.getByTestId('plan-add').click();
  await page.getByTestId('plan-source').first().click();
  await popover.getByRole('button', { name: 'Zamknij' }).click();
  await expect(rows).toHaveCount(2);
  await rows.last().locator('span.line-clamp-2').dblclick();
  await panel.getByRole('textbox', { name: 'Nazwa ćwiczenia' }).fill('Rondo');
  await panel.getByRole('textbox', { name: 'Nazwa ćwiczenia' }).press('Enter');
  await rows.last().click();
  await edit.getByRole('spinbutton').fill('9');
  await edit.getByRole('button', { name: 'Wcześniej w planie' }).click();
  await expect(total).toHaveText('25 min');
  await panel.getByTestId('coaching-more').click();
  await popover.getByRole('textbox', { name: 'Inne osoby' }).fill('Jan');
  await popover.getByRole('button', { name: 'Zamknij' }).click();
  type Stored = { document: { projectType?: string; sessionPlanDetails?: { date: string; staff: string; exercises: unknown[] } } };
  const plans = async () => (await readCloudProjects(page, 'dev-e2e-desktop-focus') as unknown as Stored[])
    .filter(project => project.document.projectType === 'session');
  await expect.poll(async () => (await plans())[0]?.document.sessionPlanDetails?.staff).toBe('Jan');
  // One plan for the day, and the board it was filled from has none of its own.
  expect(await plans()).toHaveLength(1);
  expect((await plans())[0].document.sessionPlanDetails?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  for (const project of await readCloudProjects(page, 'dev-e2e-desktop-focus') as unknown as Stored[]) {
    if (project.document.projectType !== 'session') expect(project.document.sessionPlanDetails).toBeUndefined();
  }
  await page.reload();
  await expect(page.getByTestId('board-rail')).toBeVisible();
  // The open session comes back after a reload of the tab.
  await expect(panel).toBeVisible();
  await expect(rows.first()).toHaveAttribute('data-minutes', '9');
  await expect(rows.first()).toContainText('Rondo');
  await rows.first().click();
  await edit.getByRole('button', { name: 'Usuń z sesji' }).click();
  await expect(total).toHaveText('16 min');
  await page.getByTestId('plan-removed').getByRole('button', { name: 'Cofnij' }).click();
  await expect(total).toHaveText('25 min');
  await panel.getByTestId('coaching-more').click();
  await expect(popover.getByRole('textbox', { name: 'Inne osoby' })).toHaveValue('Jan');
  await popover.getByRole('button', { name: 'Zamknij' }).click();
  await openExerciseBar(page);
  await page.getByTestId('rail-form-exercise').getByTestId('coaching-more').click();
  await expect(page.getByTestId('coaching-panel').locator('textarea').first()).toHaveValue('Pressing');
});

test('the session stays beside the strips of the bottom bar', async ({ page }) => {
  const plan = page.getByTestId('rail-form-session');
  await page.keyboard.press('Shift+T');
  await expect(plan).toBeVisible();
  await page.getByTestId('rail-squad').click();
  await expect(page.getByTestId('rail-squad')).toHaveAttribute('aria-pressed', 'true');
  await expect(plan).toBeVisible();
  // One step a press: the strip, then the session.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('rail-squad')).toHaveAttribute('aria-pressed', 'false');
  await expect(plan).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(plan).toBeHidden();
});

test('board settings, view switches and text are available', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('rail-text').click();
  await page.getByTestId('rail-pitch').click();
  await expect(page.getByTestId('panel-rotate')).toBeVisible();
  for (const id of ['rail-pitch-grid', 'view-arrows']) {
    if (id === 'view-arrows') await page.getByTestId('view-button').click();
    const toggle = page.getByTestId(id);
    const previous = await toggle.getAttribute('aria-pressed');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', String(previous !== 'true'));
  }
});

test('the session bar takes its date from the settings', async ({ page }) => {
  await page.getByTestId('topbar-user-button').click();
  await page.getByTestId('settings-section-trening').click();
  await page.getByRole('radio', { name: 'Pojutrze' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Shift+T');
  const expected = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 2);
    return date.toLocaleDateString('pl', { weekday: 'short', day: 'numeric', month: 'numeric' });
  });
  await expect(page.getByTestId('plan-date')).toContainText(expected);
});

test('Focus is as tall as the other buttons of the top bar, when signed in', async ({ page }) => {
  const height = async (id: string) => (await page.getByTestId(id).boundingBox())!.height;
  const share = await height('topbar-share');
  expect(await height('touch-enter-focus')).toBe(share);
  await page.screenshot({ path: 'test-results/topbar-signed-in.png', clip: { x: 683, y: 0, width: 683, height: 56 } });
});
