import { test, expect } from '@playwright/test';
import { boardViewport, expectSavedAfterEdit, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1366, height: 768 } });

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-desktop-focus');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('the expanded squad and second step survive a Focus round trip', async ({ page }) => {
  const viewport = boardViewport(page);
  await expect(viewport).toHaveAttribute('data-step-count', '1');
  await page.keyboard.press('n');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await page.getByTestId('rail-squad').click();
  const panel = page.getByTestId('board-panel');
  await expect(panel.getByTestId('focus-formations')).toBeVisible();
  await panel.getByTestId('focus-formations').click();
  await panel.getByTestId('focus-team-away').click();
  const width = (await panel.boundingBox())!.width;
  await page.getByTestId('panel-resize').click();
  await expect.poll(async () => (await panel.boundingBox())?.width).toBeGreaterThan(width);
  await page.keyboard.press('f');
  await expect(panel).toBeHidden();
  await expect(page.getByTestId('focus-dock')).toBeVisible();
  await expect(page.getByTestId('motion-step-1')).toBeVisible();
  await expect(viewport).toHaveAttribute('data-step-count', '2');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await page.getByTestId('touch-exit-focus').click();
  await expect(panel.getByTestId('focus-formations')).toBeVisible();
  await expect(panel.getByTestId('focus-formations')).toHaveAttribute('aria-pressed', 'true');
  await expect(panel.getByTestId('focus-team-away')).toHaveAttribute('aria-pressed', 'true');
  expect((await panel.boundingBox())!.width).toBeGreaterThan(width);
  await expect(viewport).toHaveAttribute('data-step-count', '2');
  await expect(viewport).toHaveAttribute('data-step-index', '1');
  await expect(page.getByTestId('step-chip-1')).toBeVisible();
});

test('the last explicit mode survives reload in both directions', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('board-rail')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('library shortcuts open the requested type, and the full library can still shrink', async ({ page }) => {
  for (const type of ['session', 'exercise', 'all']) {
    await page.getByTestId('rail-' + (type === 'all' ? 'library' : type)).click();
    if (type !== 'all') await page.getByTestId('rail-browse').click();
    const library = page.locator('[data-tour="projects-panel"]');
    await expect(library.getByTestId('library-type-' + type)).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('library-expand').click();
    await expect(page.getByTestId('library-strip')).toBeHidden();
    await expect(library.getByTestId('library-type-' + type)).toHaveAttribute('aria-pressed', 'true');
    const width = (await library.boundingBox())!.width;
    await page.getByTestId('library-resize').click();
    await expect.poll(async () => (await library.boundingBox())?.width).toBeLessThan(width);
    await library.locator('header button').first().click();
    await expect(library).toBeHidden();
  }
});

test('pen opens Focus and returns to Add, layers and pitch remain reachable', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('rail-drawing').click();
  await expect(page.getByTestId('touch-exit-focus')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByTestId('touch-exit-focus').click();
  await expect(page.getByTestId('rail-add')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('rail-layers').click();
  await expect(page.getByTestId('board-panel')).toContainText('Warstwy');
  await page.getByTestId('rail-pitch').click();
  await expect(page.locator('[data-board-id="half-2d"]')).toBeVisible();
});

test('mouse opens the pitch menu in Focus and F dismisses it with the bars', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  const viewport = boardViewport(page);
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  const box = (await viewport.boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height * 0.42);
  await expect(page.getByTestId('touch-home')).toBeVisible();
  await page.keyboard.press('f');
  await expect(page.getByTestId('touch-tools')).toBeHidden();
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('exercise and session share the board and survive a cloud reload', async ({ page }) => {
  await page.getByTestId('rail-exercise').click();
  const form = page.getByTestId('rail-form-exercise');
  await form.getByRole('spinbutton').first().fill('16');
  await form.locator('textarea').first().fill('Pressing');
  await page.getByTestId('rail-add-plan').click();
  const panel = page.getByTestId('rail-form-session');
  const rows = panel.getByTestId('plan-item');
  await expect(panel.getByTestId('plan-total')).toHaveText('16 min');
  await panel.getByRole('button', { name: /^\+/ }).click();
  await rows.last().getByRole('textbox').fill('Rondo');
  await rows.last().getByRole('spinbutton').fill('9');
  await rows.last().getByRole('button').first().click();
  await expect(panel.getByTestId('plan-total')).toHaveText('25 min');
  await panel.locator('textarea').first().fill('Jan');
  await expectSavedAfterEdit(page);
  const { document } = await expectSingleCloudProject(page, 'dev-e2e-desktop-focus');
  expect(document).not.toMatchObject({ projectType: 'session' });
  expect(JSON.stringify(document).split('"sessionPlanDetails"')).toHaveLength(2);
  await page.reload();
  await page.getByTestId('rail-session').click();
  await expect(rows.first().getByRole('textbox')).toHaveValue('Rondo');
  await expect(rows.first().getByRole('spinbutton')).toHaveValue('9');
  await expect(panel.locator('textarea').first()).toHaveValue('Jan');
  await rows.first().getByRole('button').last().click();
  await expect(panel.getByTestId('plan-total')).toHaveText('16 min');
  await page.getByTestId('rail-exercise').click();
  await expect(form.locator('textarea').first()).toHaveValue('Pressing');
});

test('board settings, layer visibility and text are available in the rail', async ({ page }) => {
  await page.getByTestId('rail-add').click();
  await page.getByTestId('rail-text').click();
  await page.getByTestId('rail-pitch').click();
  await expect(page.getByTestId('panel-rotate')).toBeVisible();
  for (const id of ['rail-pitch-grid', 'layers-arms', 'layers-vision']) {
    if (id === 'layers-arms') await page.getByTestId('rail-layers').click();
    const toggle = page.getByTestId(id);
    const previous = await toggle.getAttribute('aria-pressed');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', String(previous !== 'true'));
  }
});
