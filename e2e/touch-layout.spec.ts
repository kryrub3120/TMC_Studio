import { test, expect, type Locator } from "@playwright/test";
import { useCloudUser, boardViewport } from "./cloud-board";

test.use({ hasTouch: true });
async function checkLabels(menu: Locator) {
  await expect(menu).toBeVisible();
  expect(
    await menu.evaluate((root) =>
      Array.from(root.querySelectorAll("button"))
        .filter((button) => {
          const range = document.createRange();
          range.selectNodeContents(button);
          const text = range.getBoundingClientRect();
          const bounds = button.getBoundingClientRect();
          return (
            bounds.height < 44 ||
            bounds.width < 44 ||
            text.left < bounds.left + 4 ||
            text.right > bounds.right - 4
          );
        })
        .map((button) => button.textContent),
    ),
  ).toEqual([]);
}

for (const [lang, label] of [
  ["pl", "Swoi"],
  ["es", "Local"],
  ["en", "Home"],
]) {
  test("touch labels fit in " + lang, async ({ page }) => {
    await page.setViewportSize({ width: 834, height: 1194 });
    await useCloudUser(page, "dev-e2e-layout");
    await page.goto("/board?lang=" + lang);
    await page.getByTestId("touch-exit-focus").tap();
    const board = boardViewport(page);
    await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
    await expect(board).toBeVisible();
    // Keyboard shortcuts are of no use to a finger, and the zoom stays off the pitch.
    await expect(page.getByTestId("shortcut-trigger")).toBeHidden();
    await expect(page.getByTestId("zoom-widget")).toBeVisible();
    const box = (await board.boundingBox())!;
    const x = Math.round(box.x + box.width / 2),
      y = Math.round(box.y + box.height / 2);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    const tools = page.getByTestId("touch-tools");
    await expect(page.getByTestId("touch-home")).toHaveText(label, {
      timeout: 3000,
    });
    await checkLabels(tools);
    await expect(tools.locator("button svg")).toHaveCount(10);
    await page.getByTestId("touch-equipment").tap();
    await expect(tools.locator("button svg")).toHaveCount(7);
    await checkLabels(tools);
    await page.getByTestId("touch-equipment-back").tap();
    await page.getByTestId("touch-home").tap();
    await page.evaluate(
      () =>
        new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await page.touchscreen.tap(x, y);
    await expect(page.getByTestId("touch-pass")).toBeVisible();
    await checkLabels(tools);
    await page.setViewportSize({ width: 1194, height: 834 });
    await checkLabels(tools);
  });
}
