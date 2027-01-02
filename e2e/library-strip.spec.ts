/**
 * E2E: the project strip under the pitch. The board stays visible, a click shows
 * the project on it, and a right click or "···" opens a radial menu.
 */

import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

const USER_ID = 'dev-e2e-library-strip';

function project(id: string, name: string, x: number, pitchSettings?: { primaryColor: string; lineColor: string }) {
  const now = new Date().toISOString();
  return {
    id, user_id: USER_ID, name, description: null,
    document: {
      version: '1.0.0', name, createdAt: now, updatedAt: now, currentStepIndex: 0,
      steps: [{ id: `${id}-s1`, name: '', duration: 0.8, elements: [
        { id: `${id}-p`, type: 'player', team: 'home', number: 1, position: { x, y: 300 } },
      ] }],
      pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
      ...(pitchSettings && { pitchSettings }),
    },
    thumbnail_url: null, is_public: false, is_template: false, version: 1,
    created_at: now, updated_at: now, folder_id: null, tags: [], is_favorite: false, is_pinned: false, position: 0,
  };
}

const HALL = { primaryColor: '#c98f55', lineColor: '#ffffff' };

async function start(page: Page) {
  await useCloudUser(page, USER_ID);
  await page.addInitScript(({ id, projects }) => {
    const key = `tmc-studio-dev-cloud-projects-${id}`;
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(projects));
  }, { id: USER_ID, projects: [project('p-press', 'Pressing wysoki', 200), project('p-warm', 'Rozgrzewka', 700, HALL)] });
  await openBoard(page);
  await page.getByRole('button', { name: 'Otwórz projekty' }).click();
  await expect(page.getByTestId('library-strip')).toBeVisible();
}

const stored = (page: Page) => page.evaluate(
  (id) => JSON.parse(localStorage.getItem(`tmc-studio-dev-cloud-projects-${id}`) ?? '[]') as Array<{ id: string; name: string; document: { name: string } }>,
  USER_ID,
);

for (const viewport of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 820, height: 1180 }]) {
  test(`strip sits under the whole pitch and stays open at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    const strip = page.getByTestId('library-strip');

    await strip.getByText('Rozgrzewka').click();
    await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board') ?? '{}').name)).toBe('Rozgrzewka');
    await expect(strip).toBeVisible();

    const stripBox = (await strip.boundingBox())!;
    const canvasBox = (await page.locator('.konvajs-content').first().boundingBox())!;
    expect(canvasBox.y + canvasBox.height).toBeLessThanOrEqual(stripBox.y + 1);
    expect(stripBox.y + stripBox.height).toBeLessThanOrEqual(viewport.height + 1);

    await strip.getByTestId('library-close').click();
    await expect(strip).toBeHidden();
  });
}

test('Escape closes the strip, but not while its menu is open', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await strip.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('library-wheel')).toBeHidden();
  await expect(strip).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(strip).toBeHidden();
});

test('Escape in the delete question closes the question, not the strip', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await strip.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).click();
  await page.getByTestId('library-wheel').getByRole('menuitem', { name: 'Usuń' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await expect(strip).toBeVisible();
  await expect(strip.getByText('Rozgrzewka')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(strip).toBeHidden();
});

test('a small picture has the surface of its board', async ({ page }) => {
  await start(page);
  const picture = page.getByTestId('library-card').filter({ hasText: 'Rozgrzewka' }).getByTestId('mini-pitch');
  await expect(picture).toHaveCSS('background-color', 'rgb(201, 143, 85)');
});

test('a phone lying down gets the full library, not the strip', async ({ page }) => {
  await useCloudUser(page, USER_ID);
  await page.setViewportSize({ width: 844, height: 390 });
  await openBoard(page);
  await page.keyboard.press('ControlOrMeta+p');
  await expect(page.locator('[data-tour="projects-panel"]')).toBeVisible();
  await expect(page.getByTestId('library-strip')).toHaveCount(0);
});

test('radial menu renames, copies nothing by accident and deletes after a confirmation', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  const wheel = page.getByTestId('library-wheel');

  await strip.getByText('Rozgrzewka').click({ button: 'right' });
  await expect(wheel.getByRole('menuitem')).toHaveCount(6);
  await expect(wheel).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(wheel).toBeHidden();

  await strip.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).click();
  await wheel.getByRole('menuitem', { name: 'Nazwa' }).click();
  await page.getByLabel('Nazwa projektu').fill('Rozgrzewka z piłką');
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await expect.poll(async () => {
    const row = (await stored(page)).find((item) => item.id === 'p-warm')!;
    return [row.name, row.document.name];
  }).toEqual(['Rozgrzewka z piłką', 'Rozgrzewka z piłką']);

  await strip.getByRole('button', { name: 'Akcje projektu Pressing wysoki' }).click();
  await wheel.getByRole('menuitem', { name: 'Usuń' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Usuń', exact: true }).click();
  await expect(strip.getByText('Pressing wysoki')).toHaveCount(0);
});

test('a change made just before picking another project is saved', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await strip.getByText('Pressing wysoki').click();
  await expect(strip.locator('[aria-current="true"]')).toContainText('Pressing wysoki');
  await page.keyboard.press('b');
  await strip.getByText('Rozgrzewka').click();
  await expect(strip.locator('[aria-current="true"]')).toContainText('Rozgrzewka');
  const rows = await page.evaluate(
    (id) => JSON.parse(localStorage.getItem(`tmc-studio-dev-cloud-projects-${id}`) ?? '[]') as Array<{ id: string; document: { steps: Array<{ elements: Array<{ type: string }> }> } }>,
    USER_ID,
  );
  expect(rows.find((row) => row.id === 'p-press')!.document.steps[0].elements.map((element) => element.type)).toContain('ball');
});

test('duplicating another project saves the open board first', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await strip.getByText('Pressing wysoki').click();
  await expect(strip.locator('[aria-current="true"]')).toContainText('Pressing wysoki');
  await page.keyboard.press('b');
  await strip.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).click();
  await page.getByTestId('library-wheel').getByRole('menuitem', { name: 'Powiel' }).click();
  await expect.poll(async () => (await stored(page)).length).toBe(3);
  const press = (await stored(page)).find((row) => row.id === 'p-press')! as unknown as { document: { steps: Array<{ elements: Array<{ type: string }> }> } };
  expect(press.document.steps[0].elements.map((element) => element.type)).toContain('ball');
});

test('a long press opens the radial menu without opening the project', async ({ page }) => {
  await start(page);
  const card = page.getByTestId('library-card').filter({ hasText: 'Rozgrzewka' });
  const box = (await card.boundingBox())!;
  const at = { pointerType: 'touch', clientX: box.x + 40, clientY: box.y + 40 };
  await card.dispatchEvent('pointerdown', at);
  await expect(page.getByTestId('library-wheel')).toBeVisible();
  await card.dispatchEvent('pointerup', at);
  await card.locator('button').first().dispatchEvent('click');
  await expect(page.getByTestId('library-strip').locator('[aria-current="true"]')).toHaveCount(0);
});

test('strip is available in print mode', async ({ page }) => {
  await start(page);
  await page.getByTestId('library-close').click();
  await page.getByTestId('rail-pitch').click();
  await page.getByRole('button', { name: /druk/i }).first().click();
  await page.keyboard.press('ControlOrMeta+p');
  await expect(page.getByTestId('library-strip')).toBeVisible();
  await expect(page.getByTestId('library-strip').getByText('Rozgrzewka')).toBeVisible();
});

test('the library and the other strips are never open together', async ({ page }) => {
  await start(page);
  const library = page.getByTestId('library-strip');
  const squad = page.getByTestId('squad-strip');
  const view = page.getByTestId('view-strip');

  await page.getByTestId('rail-squad').click();
  await expect(squad).toBeVisible();
  await expect(library).toBeHidden();

  await page.getByTestId('rail-library').click();
  await expect(library).toBeVisible();
  await expect(squad).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(library).toBeHidden();
  await expect(squad).toBeHidden();

  await page.getByTestId('view-button').click();
  await expect(view).toBeVisible();
  await page.getByTestId('rail-library').click();
  await expect(library).toBeVisible();
  await expect(view).toBeHidden();
  await library.getByTestId('library-close').click();
  await expect(view).toBeHidden();

  // The shortcuts list and the library close each other too.
  await page.getByTestId('rail-library').click();
  await page.keyboard.press('?');
  await expect(library).toBeHidden();
});

test('the picked project has a red trash on its picture, which asks first', async ({ page }) => {
  await start(page);
  const strip = page.getByTestId('library-strip');
  await expect(strip.getByTestId('library-trash')).toHaveCount(0);
  await strip.getByText('Pressing wysoki').click();
  await strip.getByTestId('library-trash').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Anuluj' }).click();
  await expect(strip.getByText('Pressing wysoki')).toBeVisible();
  await strip.getByTestId('library-trash').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Usuń', exact: true }).click();
  await expect(strip.getByText('Pressing wysoki')).toHaveCount(0);
});
