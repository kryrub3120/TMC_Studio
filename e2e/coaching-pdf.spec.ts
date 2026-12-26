/**
 * E2E: exercise PDF with Polish text that does not fit on one page
 * (launch stage E2, P0). Long text must be carried over to more pages.
 */

import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openBoard, useCloudUser } from './cloud-board';

// The headless shell has no PDF viewer, which "Print" needs.
test.use({ channel: 'chromium' });

const POLISH = 'Zażółć gęślą jaźń — ćwiczenie łączące pressing, przejście i wykończenie. ';

test('a long exercise with Polish text exports to a multi-page PDF', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await useCloudUser(page, 'dev-e2e-coaching-pdf');
  await page.addInitScript(() => {
    localStorage.setItem('tmc-exercise-guide-seen', '1');
    localStorage.setItem('tmc-session-guide-seen', '1');
  });
  await openBoard(page);

  await page.getByRole('button', { name: 'Otwórz projekty' }).click();
  await expect(page.locator('[data-tour="projects-panel"]')).toBeVisible();
  await page.getByTestId('library-new').click();
  await page.getByTestId('create-exercise-project').click();
  await expect(page.getByTestId('exercise-workspace')).toBeVisible();

  const name = page.getByLabel('Nazwa ćwiczenia').first();
  await name.fill('Łódź — gra pozycyjna');
  await name.press('Enter');
  await page.getByLabel('Treść ćwiczenia').fill(POLISH.repeat(60));
  await page.getByLabel('Organizacja').fill(POLISH.repeat(25));
  await page.getByLabel('Kluczowe wskazówki').fill(POLISH.repeat(25));

  const downloadPromise = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByRole('button', { name: 'Pobierz PDF' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  const path = testInfo.outputPath('long-exercise.pdf');
  await download.saveAs(path);

  const pdf = (await readFile(path)).toString('latin1');
  const pages = pdf.match(/\/Type\s*\/Page(?!s)/g) ?? [];
  expect(pages.length).toBeGreaterThanOrEqual(2);

  // The card of an exercise is real text in embedded fonts, with a link on every page.
  expect(pdf).toContain('/Identity-H');
  expect(pdf.match(/\/URI \(https:\/\/tmcstudio\.app\)/g)).toHaveLength(pages.length);

  // "Print" opens the print window with the same PDF.
  await page.getByRole('button', { name: 'Drukuj' }).click();
  await expect(page.locator('iframe#tmc-print-frame')).toHaveAttribute('src', /^blob:/);
});
