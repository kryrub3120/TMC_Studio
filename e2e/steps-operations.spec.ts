/**
 * E2E: step operations survive save and reload (launch stage E2, P0).
 *
 * Adding, deleting and renaming a step must be saved on their own, without
 * any other edit on the board, and the board must come back on reload with
 * the same steps. Playback: pause, resume and loop.
 */

import { test, expect, type Page } from '@playwright/test';
import {
  boardViewport,
  clearBoard,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  openBoard,
  pressAndExpectCount,
  useCloudUser,
} from './cloud-board';

async function expectSteps(page: Page, count: number, index: number) {
  const viewport = boardViewport(page);
  await expect(viewport).toHaveAttribute('data-step-count', String(count));
  await expect(viewport).toHaveAttribute('data-step-index', String(index));
}

/** One player on step 1, then empty-handed step additions only. */
async function boardWithOnePlayer(page: Page, userId: string) {
  await useCloudUser(page, userId);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await expectSavedAfterEdit(page);
}

test.describe('Step operations', () => {
  test('adding a step is saved without any other edit', async ({ page }) => {
    const userId = 'dev-e2e-steps-add';
    await boardWithOnePlayer(page, userId);

    await page.locator('[data-tip="Dodaj krok"]').click();
    await expectSteps(page, 2, 1);
    await expectSavedAfterEdit(page);
    expect((await expectSingleCloudProject(page, userId)).document.steps).toHaveLength(2);

    await page.reload();
    await expectSteps(page, 2, 0);
  });

  test('deleting a step is saved and the remaining steps keep their content', async ({ page }) => {
    const userId = 'dev-e2e-steps-delete';
    await boardWithOnePlayer(page, userId);

    // Step 2 gets a ball, step 3 a second player: 1 / 2 / 3 elements.
    await page.keyboard.press('n');
    await pressAndExpectCount(page, 'b', 2);
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    await pressAndExpectCount(page, 'p', 3);
    await page.keyboard.press('Escape');
    await expectSteps(page, 3, 2);
    await expectSavedAfterEdit(page);

    // Delete the middle step with the − of the bar.
    await page.keyboard.press('ArrowLeft');
    await expectSteps(page, 3, 1);
    await page.getByTestId('motion-remove').click();
    // Nothing is lost by a slip of the hand: the board asks first.
    const question = page.getByRole('alertdialog', { name: 'Usuń krok' });
    await question.getByRole('button', { name: 'Anuluj' }).click();
    await expectSteps(page, 3, 1);
    await page.keyboard.press('x');
    await question.getByRole('button', { name: 'Usuń krok' }).click();
    await expectSteps(page, 2, 1);
    await expectSavedAfterEdit(page);

    const steps = (await expectSingleCloudProject(page, userId)).document.steps;
    expect(steps.map((step) => step.elements.length)).toEqual([1, 3]);

    await page.reload();
    await expectSteps(page, 2, 0);
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
    await page.keyboard.press('ArrowRight');
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '3');
  });

  test('renaming a step is saved', async ({ page }) => {
    const userId = 'dev-e2e-steps-rename';
    await boardWithOnePlayer(page, userId);
    await page.keyboard.press('n');
    await expectSteps(page, 2, 1);
    await expectSavedAfterEdit(page);

    // Two clicks on a step name it.
    await page.getByTestId('motion-step-1').dblclick();
    const input = page.getByTestId('motion-caption-input');
    await input.fill('Pressing');
    await input.press('Enter');
    await expect(page.getByRole('button', { name: 'Krok 2: Pressing', exact: true })).toBeVisible();
    await expectSavedAfterEdit(page);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Krok 2: Pressing', exact: true })).toBeVisible();
  });

  /** Steps with 1 / 2 / 3 elements (player, + ball, + player); ends on step 3. */
  async function threeSteps(page: Page, userId: string) {
    await boardWithOnePlayer(page, userId);
    await page.keyboard.press('n');
    await pressAndExpectCount(page, 'b', 2);
    await page.keyboard.press('Escape');
    await page.keyboard.press('n');
    await pressAndExpectCount(page, 'p', 3);
    await page.keyboard.press('Escape');
    await expectSteps(page, 3, 2);
    await expectSavedAfterEdit(page);
  }

  /** Element count of every step, read by walking the numbered steps. */
  async function elementCounts(page: Page, total: number) {
    const counts: string[] = [];
    for (let i = 0; i < total; i += 1) {
      if (await boardViewport(page).getAttribute('data-step-index') !== String(i)) await page.getByTestId(`motion-step-${i}`).click();
      await expect(boardViewport(page)).toHaveAttribute('data-step-index', String(i));
      counts.push((await boardViewport(page).getAttribute('data-element-count')) ?? '');
    }
    return counts;
  }

  test('duplicating a step copies its content and survives reload', async ({ page }) => {
    const userId = 'dev-e2e-steps-duplicate';
    await threeSteps(page, userId);

    await page.getByTestId('motion-step-1').click();
    await page.getByTestId('step-options').click();
    await page.getByTestId('step-duplicate').click();
    await expectSteps(page, 4, 2);
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
    await expectSavedAfterEdit(page);

    await page.reload();
    await expectSteps(page, 4, 0);
    expect(await elementCounts(page, 4)).toEqual(['1', '2', '2', '3']);
  });

  test('reordering steps with Alt+arrows and drag and drop survives reload', async ({ page }) => {
    const userId = 'dev-e2e-steps-reorder';
    await threeSteps(page, userId);

    // Keyboard: move step 3 to the front.
    const chip3 = page.getByTestId('motion-step-2');
    await chip3.focus();
    await page.keyboard.press('Alt+ArrowLeft');
    await page.getByTestId('motion-step-1').focus();
    await page.keyboard.press('Alt+ArrowLeft');
    await expectSteps(page, 3, 0);
    await expectSavedAfterEdit(page);
    expect(await elementCounts(page, 3)).toEqual(['3', '1', '2']);

    // Drag and drop: move the first step to the end.
    await page.getByTestId('motion-step-0').dragTo(page.getByTestId('motion-step-2'));
    await expect(boardViewport(page)).toHaveAttribute('data-step-count', '3');
    await expectSavedAfterEdit(page);

    await page.reload();
    expect(await elementCounts(page, 3)).toEqual(['1', '2', '3']);
  });

  test('playback can be paused and loops back to step 1', async ({ page }) => {
    await boardWithOnePlayer(page, 'dev-e2e-steps-playback');
    await page.keyboard.press('n');
    await page.keyboard.press('n');
    await expectSteps(page, 3, 2);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expectSteps(page, 3, 0);

    const viewport = boardViewport(page);
    await page.locator('[data-tip="Odtwórz"]').click();
    await expect(viewport).toHaveAttribute('data-playing', 'true');
    await expect(viewport).toHaveAttribute('data-step-index', '1');
    await page.locator('[data-tip="Pauza"]').click();
    await expect(viewport).toHaveAttribute('data-playing', 'false');
    const pausedAt = await viewport.getAttribute('data-step-index');
    await page.waitForTimeout(1500);
    await expect(viewport).toHaveAttribute('data-step-index', pausedAt ?? '1');

    await page.getByTestId('step-options').click();
    await page.getByTestId('step-loop').click();
    await page.keyboard.press('Escape');
    await page.locator('[data-tip="Odtwórz"]').click();
    await expect(viewport).toHaveAttribute('data-step-index', '2');
    await expect(viewport).toHaveAttribute('data-step-index', '0', { timeout: 15_000 });
    await expect(viewport).toHaveAttribute('data-playing', 'true');
    await page.locator('[data-tip="Pauza"]').click();
    await expect(viewport).toHaveAttribute('data-playing', 'false');
  });

  test('step duration sets the playback speed and is remembered', async ({ page }) => {
    await boardWithOnePlayer(page, 'dev-e2e-steps-speed');
    await page.keyboard.press('n');
    await expectSteps(page, 2, 1);
    await page.keyboard.press('ArrowLeft');
    await expectSteps(page, 2, 0);
    const viewport = boardViewport(page);

    /** Milliseconds from Play until the board shows step 2. */
    const timeToNextStep = async () => {
      await page.locator('[data-tip="Odtwórz"]').click();
      const start = Date.now();
      await expect(viewport).toHaveAttribute('data-step-index', '1', { timeout: 5000 });
      const elapsed = Date.now() - start;
      await expect(viewport).toHaveAttribute('data-playing', 'false', { timeout: 5000 });
      await page.keyboard.press('ArrowLeft');
      await expectSteps(page, 2, 0);
      return elapsed;
    };

    const duration = page.getByTestId('step-duration');
    const options = page.getByTestId('step-options');
    await options.click();
    await duration.click();
    await page.getByTestId('step-duration-panel').getByRole('button', { name: '0,6 s' }).click();
    await page.keyboard.press('Escape');
    await options.click();
    await expect(page.getByTestId('step-options-panel')).toBeHidden();
    const fast = await timeToNextStep();

    // Any other time comes from the slider.
    await options.click();
    await duration.click();
    await page.getByTestId('step-duration-range').fill('1.2');
    await page.keyboard.press('Escape');
    await options.click();
    const slow = await timeToNextStep();
    await options.click();
    await page.getByTestId('playback-speed').click();
    await page.getByTestId('playback-speed').click();
    await expect(page.getByTestId('playback-speed')).toHaveText('Tempo odtwarzania 2×');
    await options.click();
    const twice = await timeToNextStep();

    expect(fast).toBeLessThan(1000);
    expect(slow).toBeGreaterThanOrEqual(1100);
    expect(slow - fast).toBeGreaterThan(400);
    expect(slow - twice).toBeGreaterThan(400);

    await page.reload();
    await options.click();
    await expect(page.getByTestId('step-duration')).toHaveText('1,2 s');
  });

  test('one step can have a time of its own', async ({ page }) => {
    await boardWithOnePlayer(page, 'dev-e2e-steps-own-time');
    await page.keyboard.press('n');
    await expectSteps(page, 2, 1);
    const options = page.getByTestId('step-options');
    const duration = page.getByTestId('step-duration');

    await options.click();
    await duration.click();
    await page.getByTestId('step-duration-own').click();
    await page.getByTestId('step-duration-panel').getByRole('button', { name: '3 s' }).click();
    await expect(duration).toHaveText('3 s');
    await page.keyboard.press('Escape');
    await options.click();

    // The first step is the set-up: only the common time there, and it did not change.
    await page.keyboard.press('ArrowLeft');
    await expectSteps(page, 2, 0);
    await options.click();
    await expect(duration).toHaveText('Auto');
    await duration.click();
    await expect(page.getByTestId('step-duration-own')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await options.click();

    const viewport = boardViewport(page);
    await page.locator('[data-tip="Odtwórz"]').click();
    const start = Date.now();
    await expect(viewport).toHaveAttribute('data-step-index', '1', { timeout: 8000 });
    expect(Date.now() - start).toBeGreaterThan(2500);

    await page.reload();
    await expect(viewport).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await options.click();
    await expect(duration).toHaveText('3 s');
    await duration.click();
    await page.getByTestId('step-duration-reset').click();
    await expect(duration).toHaveText('Auto');
  });

  test('every one of twelve steps can be reached with the mouse', async ({ page }) => {
    await boardWithOnePlayer(page, 'dev-e2e-steps-many');
    for (let i = 2; i <= 12; i += 1) {
      await page.keyboard.press('n');
      await expectSteps(page, i, i - 1);
    }
    /** Is the whole number inside the strip, so nothing covers it? */
    const seen = (index: number) => page.getByTestId(`motion-step-${index}`).evaluate((chip) => {
      const box = chip.getBoundingClientRect();
      const strip = document.querySelector('[data-testid="step-strip"]')!.getBoundingClientRect();
      return box.left >= strip.left - 1 && box.right <= strip.right + 1;
    });
    await expect.poll(() => seen(11)).toBe(true);
    expect(await seen(0)).toBe(false);
    for (let i = 11; i > 0; i -= 1) {
      await page.getByTestId('strip-prev').click();
      await expectSteps(page, 12, i - 1);
    }
    await expect.poll(() => seen(0)).toBe(true);
    await expectSteps(page, 12, 0);
  });
});
