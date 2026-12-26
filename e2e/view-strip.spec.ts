import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, useCloudUser } from './cloud-board';

/** Shapes Konva really draws, to see that a switch hides what it names. */
const shapes = (page: Page) => page.evaluate(() => {
  type Node = { isVisible: () => boolean };
  const konva = (window as unknown as { Konva: { stages: Array<{ find: (s: string) => Node[] }> } }).Konva;
  return konva.stages[0].find('Shape').filter((node) => node.isVisible()).length;
});

/** Every screen the button has to work on: the editor, Focus, and both on the print sheet. */
const SCREENS = [
  { name: 'computer', viewport: { width: 1366, height: 768 }, hasTouch: false },
  { name: 'ipad', viewport: { width: 834, height: 1194 }, hasTouch: true },
  { name: 'phone', viewport: { width: 390, height: 844 }, hasTouch: true },
];

for (const screen of SCREENS) {
  test.describe(screen.name, () => {
    test.use({ viewport: screen.viewport, hasTouch: screen.hasTouch });

    test('the view strip hides and shows, in the editor, Focus and print', async ({ page }, info) => {
      await useCloudUser(page, 'dev-e2e-view-' + screen.name);
      await openBoard(page);
      await clearBoard(page);
      await page.keyboard.press('k');
      await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
      await page.keyboard.press('Escape');

      const button = page.getByTestId('view-button');
      const strip = page.getByTestId('view-strip');
      // A phone keeps the button among the pitch choices.
      const reach = async () => {
        const pitch = page.getByTestId('phone-pitch');
        if (await pitch.isVisible()) await pitch.click();
      };
      const roundTrip = async (label: string) => {
        await reach();
        await expect(button).toHaveText('Widok');
        const all = await shapes(page);
        await button.click();
        await expect(strip).toBeVisible();
        await page.getByTestId('view-equipment').click();
        await expect.poll(() => shapes(page)).toBeLessThan(all);
        await page.screenshot({ path: info.outputPath(`${label}.png`) });
        await page.getByTestId('view-close').click();
        await reach();
        await expect(button).toHaveText('Ukryte');
        await button.click();
        await page.getByTestId('view-show-all').click();
        await expect.poll(() => shapes(page)).toBe(all);
        await page.keyboard.press('Escape');
        await expect(strip).toBeHidden();
      };

      await roundTrip('editor');
      // An upright phone keeps Focus in the menu.
      if (await page.getByTestId('phone-menu').isVisible()) {
        await page.getByTestId('phone-menu').click();
        await page.getByTestId('phone-menu-focus').click();
      } else await page.getByTestId('touch-enter-focus').click();
      await roundTrip('focus');
      await page.keyboard.press('w');
      await roundTrip('focus-print');
      await page.getByTestId('touch-exit-focus').click();
      await roundTrip('print');
    });
  });
}
