/** Small fixes for a computer: keys, menus, the text toolbar and the bar of Focus. */
import { test, expect } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: false, viewport: { width: 1440, height: 820 } });

test.beforeEach(async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-desktop-fixes');
  await openBoard(page, 'default');
  await expect(page.getByTestId('board-rail')).toBeVisible();
});

test('V turns vision on and off like the button, and the buttons show their keys', async ({ page }) => {
  await page.keyboard.press('p');
  const vision = page.getByTestId('motion-vision');
  await expect(vision).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('v');
  await expect(vision).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('v');
  await expect(vision).toHaveAttribute('aria-pressed', 'false');
  await vision.hover();
  await expect(page.getByTestId('tooltip').locator('kbd')).toHaveText('V');
});

test('Option keys of a Mac add what the list of shortcuts says', async ({ page }) => {
  const viewport = boardViewport(page);
  const before = Number(await viewport.getAttribute('data-element-count'));
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'π', code: 'KeyP', altKey: true, bubbles: true })));
  await expect(viewport).toHaveAttribute('data-element-count', String(before + 1));
});

test('Escape closes the export menu', async ({ page }) => {
  await page.locator('[data-tour="export"]').click();
  await expect(page.locator('[data-tour="export-menu"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-tour="export-menu"]')).toBeHidden();
});

test('the toolbar of a text follows the board when a panel opens', async ({ page }) => {
  // The board fits itself to the window just after it appears.
  await expect.poll(() => boardViewport(page).evaluate((el) => Number(el.dataset.panY) !== 0)).toBe(true);
  const board = (await boardViewport(page).boundingBox())!;
  const at = { x: board.x + board.width / 2, y: board.y + board.height * 0.2 };
  await page.mouse.move(at.x, at.y);
  await page.keyboard.press('t');
  const toolbar = page.getByRole('button', { name: /Pogrub|Bold/i });
  // The new text takes clicks only once the canvas has drawn it.
  await expect(async () => {
    await page.mouse.click(at.x + 10, at.y + 8);
    await expect(toolbar).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Where the toolbar stands against the pitch, measured from the middle of the board.
  const off = async () => {
    const view = (await boardViewport(page).boundingBox())!;
    return (await toolbar.boundingBox())!.x - (view.x + view.width / 2);
  };
  await page.waitForTimeout(600);
  const [before, width] = [await off(), (await boardViewport(page).boundingBox())!.width];
  await page.keyboard.press('i');
  await expect.poll(async () => Math.abs((await boardViewport(page).boundingBox())!.width - width)).toBeGreaterThan(100);
  await expect.poll(async () => Math.abs(await off() - before)).toBeLessThan(20);
});

test('nothing in the top bar of Focus covers anything else', async ({ page }) => {
  await page.getByTestId('touch-enter-focus').click();
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  for (const width of [1024, 1200, 1280, 1366, 1440, 1536, 1600, 1920]) {
    await page.setViewportSize({ width, height: 820 });
    const overlaps = await page.evaluate(() => {
      const items = [...document.querySelectorAll<HTMLElement>('.coach-top button, .view-switch.in-focus, [data-testid=touch-exit-focus]')]
        .filter((node) => node.getClientRects().length);
      const found: string[] = [];
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => {
        if (a.contains(b) || b.contains(a)) return;
        const x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
        if (x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1) {
          found.push(`${a.dataset.testid ?? a.textContent} / ${b.dataset.testid ?? b.textContent}`);
        }
      }));
      // A button squeezed into less than its words also lies over its neighbour.
      for (const node of items) if (node.scrollWidth > node.clientWidth + 1) found.push(`squeezed ${node.textContent}`);
      return found;
    });
    expect(overlaps, `at ${width}px`).toEqual([]);
  }
});

test('what "Save PDF" says is seen above the presentation', async ({ page }) => {
  await page.locator('[data-tour="export"]').click();
  await page.locator('[data-tour="export-menu"] button').first().click();
  await page.getByRole('button', { name: /PDF/ }).first().click();
  await page.getByRole('button', { name: 'Zapisz PDF' }).click();
  const toast = page.getByText(/PDF wyeksportowany|Tworzę PDF/);
  await expect(toast).toBeVisible();
  const above = await toast.evaluate((node) => {
    const layer = (start: Element | null) => {
      for (let el = start; el; el = el.parentElement) {
        const z = Number(getComputedStyle(el).zIndex);
        if (!Number.isNaN(z)) return z;
      }
      return 0;
    };
    return layer(node) > layer(document.querySelector('.tmc-show'));
  });
  expect(above).toBe(true);
});

test('Ctrl+P in the presentation saves a PDF instead of printing its buttons', async ({ page }) => {
  await page.locator('[data-tour="export"]').click();
  await page.locator('[data-tour="export-menu"] button').first().click();
  await expect(page.getByTestId('show')).toBeVisible();
  await page.keyboard.press('Control+p');
  await expect(page.getByText(/PDF wyeksportowany|Tworzę PDF/)).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByTestId('show-share')).toBeHidden();
});
