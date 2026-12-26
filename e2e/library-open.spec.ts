import { expect, test } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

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
