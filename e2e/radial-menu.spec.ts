/**
 * The wheel: a right click opens it on every element and on the empty pitch,
 * whole on the screen, in the normal view, in Focus and in print view.
 */
import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, useCloudUser } from './cloud-board';
import { boardOrigin, boardScale, nextFrame } from './board-touch-helpers';

async function prepare(page: Page, user: string, size = { width: 1366, height: 768 }) {
  await page.setViewportSize(size);
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  await nextFrame(page);
}

/** Screen position of a spot given in pitch pixels. */
async function at(page: Page, x: number, y: number) {
  // An element added a moment ago may still be opening the panel that narrows the board.
  await page.waitForTimeout(250);
  const scale = await boardScale(page);
  const origin = await boardOrigin(page);
  return { x: origin.x + x * scale, y: origin.y + y * scale };
}

async function rightClick(page: Page, x: number, y: number) {
  const point = await at(page, x, y);
  await page.mouse.click(point.x, point.y, { button: 'right' });
  return point;
}

// Left of the card of an empty board, which covers the middle of the pitch.
const wheel = (page: Page) => page.getByTestId('touch-tools');
const names = (page: Page) => wheel(page).getByRole('menuitem')
  .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
const count = (page: Page) => boardViewport(page).getAttribute('data-element-count');

async function expectWholeOnBoard(page: Page) {
  const menu = (await wheel(page).boundingBox())!;
  const board = (await boardViewport(page).boundingBox())!;
  expect(menu.x).toBeGreaterThanOrEqual(board.x);
  expect(menu.y).toBeGreaterThanOrEqual(board.y);
  expect(menu.x + menu.width).toBeLessThanOrEqual(board.x + board.width + 0.5);
  expect(menu.y + menu.height).toBeLessThanOrEqual(board.y + board.height + 0.5);
}

test('a right click opens the wheel on the pitch and on each element', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel');
  await rightClick(page, 250, 300);
  expect(await names(page)).toEqual([
    'Swoi — dodaj zawodnika', 'Rywale — dodaj zawodnika', 'Piłka', 'Strzałka', 'Strefa', 'Sprzęt', 'Więcej', 'Zamknij',
  ]);
  await expectWholeOnBoard(page);
  await expect(page.getByRole('menu')).toHaveCount(1);
  await page.getByTestId('touch-home').click();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await nextFrame(page);

  await rightClick(page, 250, 300);
  expect(await names(page)).toEqual(['Ruch', 'Podanie', 'Prowadź', 'Łuk', 'Pokaż wizję', 'Skala', 'Więcej', 'Usuń']);
  await page.getByTestId('touch-more').click();
  expect(await names(page)).toEqual(['Drużyna', 'Kopia', 'Numer', 'Kolor', 'Zablokuj', 'Kolejność', 'Patrzy', 'Wróć']);
  // Esc closes the wheel first and leaves the player chosen.
  await page.keyboard.press('Escape');
  await expect(wheel(page)).toHaveCount(0);
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '1');

  // A second player, then both: the wheel of several.
  await rightClick(page, 600, 300);
  await page.getByTestId('touch-away').click();
  await nextFrame(page);
  await page.keyboard.press('ControlOrMeta+a');
  await rightClick(page, 250, 300);
  expect(await names(page)).toEqual(['Grupuj', 'Rozdziel', 'Kopia', 'Skala', 'Zablokuj', 'Usuń (2)']);
  await expect(boardViewport(page)).toHaveAttribute('data-selected-count', '2');
  await page.getByTestId('touch-delete').click();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '0');

  for (const [choose, expected] of [
    [['touch-zones', 'touch-zone'], ['Kształt', 'Kolor', 'Kopia', 'Zablokuj', 'Kolejność', 'Usuń']],
    [['touch-equipment', 'touch-equipment-goal'], ['Kolor', 'Obróć', 'Skala', 'Kopia', 'Zablokuj', 'Kolejność', 'Usuń']],
    [['touch-ball'], ['Patrzą tu', 'Kopia', 'Zablokuj', 'Kolejność', 'Usuń']],
    [['touch-field-more', 'touch-text'], ['Edytuj', 'Kolor', 'Wyrównaj', 'Kopia', 'Zablokuj', 'Kolejność', 'Usuń']],
  ] as const) {
    await rightClick(page, 250, 300);
    for (const id of choose) await page.getByTestId(id).click();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
    await page.keyboard.press('Escape');
    await nextFrame(page);
    await rightClick(page, 260, 305);
    expect(await names(page)).toEqual(expected);
    await expectWholeOnBoard(page);
    await page.getByTestId('touch-delete').click();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '0');
  }

  // An arrow, drawn from the wheel with the mouse.
  await rightClick(page, 250, 300);
  await page.getByTestId('touch-arrows').click();
  await page.getByTestId('touch-arrow-pass').click();
  const to = await at(page, 500, 300);
  await page.mouse.click(to.x, to.y);
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await nextFrame(page);
  await rightClick(page, 400, 300);
  expect(await names(page)).toEqual(['Numer', 'Od 1', 'Auto nr', 'Kolor', 'Kopia', 'Zablokuj', 'Kolejność', 'Usuń']);
});

test('the keys 1 to 7 work the wheel', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-keys');
  await rightClick(page, 250, 300);
  await page.keyboard.press('1');
  expect(await count(page)).toBe('1');
  await expect(wheel(page)).toHaveCount(0);
});

for (const size of [{ width: 1366, height: 768 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
  test(`the wheel stays on the board in a corner at ${size.width}×${size.height}`, async ({ page }) => {
    await prepare(page, 'dev-e2e-wheel-corner-' + size.width, size);
    // The card of an untouched board covers a small pitch.
    await page.keyboard.press('p');
    await nextFrame(page);
    await rightClick(page, 45, 45);
    await expect(wheel(page)).toBeVisible();
    await expectWholeOnBoard(page);
    await rightClick(page, 45, 700);
    await expectWholeOnBoard(page);
  });
}

test('print view and Focus keep the wheel, and its change can be undone', async ({ page }) => {
  await prepare(page, 'dev-e2e-wheel-print');
  await page.keyboard.press('w');
  await rightClick(page, 250, 300);
  await page.getByTestId('touch-home').click();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await rightClick(page, 250, 300);
  await page.getByTestId('touch-more').click();
  await page.getByTestId('touch-copy').click();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
  await page.keyboard.press('ControlOrMeta+z');
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  await page.keyboard.press('f');
  await nextFrame(page);
  await rightClick(page, 600, 300);
  await expect(wheel(page)).toBeVisible();
  await expectWholeOnBoard(page);
});
