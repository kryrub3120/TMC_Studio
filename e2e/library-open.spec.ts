import { expect, test } from '@playwright/test';
import { boardViewport, openBoard, readCloudProjects, useCloudUser } from './cloud-board';

test.use({ viewport: { width: 1440, height: 900 } });

test('a saved exercise opens on the pitch with its bar, and the form under Details', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-library-open');
  await openBoard(page, 'default');
  await page.getByTestId('rail-library').click();
  await page.getByTestId('library-new').click();
  await page.getByTestId('create-exercise-project').click();
  // A new exercise still starts in its form, with the first-run guide over it.
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await page.getByRole('button', { name: 'Wróć do tablicy' }).click();
  await expect(boardViewport(page)).toBeVisible();

  await page.getByTestId('rail-library').click();
  const card = page.getByTestId('library-card').filter({ has: page.locator('[data-kind=exercise]') });
  await card.getByRole('button').first().dblclick();
  await expect(boardViewport(page)).toBeVisible();
  await expect(page.getByTestId('rail-exercise')).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(page.getByTestId('rail-exercise')).toHaveAttribute('aria-pressed', 'true');

  await page.getByTestId('rail-library').click();
  await card.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Szczegóły' }).click();
  await expect(page.getByLabel('Treść ćwiczenia')).toBeVisible();
});

test('an exercise made from a graphic keeps the look of its texts', async ({ page }) => {
  const user = 'dev-e2e-library-look';
  await useCloudUser(page, user);
  await openBoard(page, 'default');
  await page.keyboard.press('t');
  await expect(page.getByTestId('text-toolbar')).toBeVisible();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.mouse.click(800, 448, { button: 'right' });
  await page.getByTestId('touch-color').click();
  await page.getByTestId('caption-color-2').click();
  const looks = async () => (await readCloudProjects(page, user) as unknown as
    Array<{ document: { projectType?: string; captionStyle?: { color?: string } } }>)
    .map(({ document }) => [document.projectType ?? 'graphic', document.captionStyle?.color]);
  await expect.poll(looks, { timeout: 15_000 }).toEqual([['graphic', '#75efd0']]);

  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.getByTestId('rail-library').click();
  await page.getByTestId('library-new').click();
  await page.getByTestId('create-exercise-project').click();
  await expect.poll(async () => (await looks()).sort(), { timeout: 15_000 })
    .toEqual([['exercise', '#75efd0'], ['graphic', '#75efd0']]);
});
