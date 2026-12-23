import { test, expect, type Locator } from "@playwright/test";
import { openBoard, boardViewport, useCloudUser } from "./cloud-board";

test.use({ hasTouch: true });

async function expectTarget(button: Locator) {
  await expect(button).toBeVisible();
  const box = (await button.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await button.tap({ trial: true, timeout: 3000 });
}

for (const width of [834, 1194]) {
  test("touch controls and step actions at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 834 ? 1194 : 834 });
    await useCloudUser(page, "dev-e2e-touch-controls");
    await openBoard(page);
    const board = boardViewport(page);
    await expect(board).not.toHaveAttribute("data-pan-y", "0.00");
    await expectTarget(
      page.locator('[data-testid="zoom-widget"] button[aria-pressed]'),
    );
    await page.keyboard.press("n");
    await expect(board).toHaveAttribute("data-step-count", "2");
    await page.keyboard.press("p");
    await expectTarget(
      page
        .locator('[data-tour="timeline"] button')
        .filter({ has: page.locator("svg") })
        .first(),
    );
    await expectTarget(page.getByTestId("motion-step-0"));
    await expectTarget(page.getByTestId("motion-step-1"));
    await expectTarget(page.getByTestId("step-options"));
    await page.getByTestId("step-options").tap();
    await expectTarget(page.getByTestId("step-duplicate"));
    await page.getByTestId("step-duplicate").tap();
    await expect(board).toHaveAttribute("data-step-count", "3");
    for (let i = 0; i < 8; i++) await page.keyboard.press("n");
    await expect(board).toHaveAttribute("data-step-count", "11");
    const last = page.getByTestId("motion-step-10");
    await expect(last).toBeInViewport({
      ratio: 0.99,
    });
  });
}
