import { test, expect, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";
import { fingerDrag, nextFrame } from "./board-touch-helpers";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

async function drawStroke(page: Page, marker: boolean, keepOpen = false) {
  await openBoard(page, "default");
  const board = boardViewport(page);
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  // Two quick taps on the empty pitch open the field menu; "Rysuj" opens ink.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-ink")).toBeVisible();
  if (marker) {
    const button = page.getByRole("button", {
      name: "Marker",
      exact: true,
    });
    await button.tap({ timeout: 3000 });
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  const input = await page.context().newCDPSession(page);
  await fingerDrag(input, { x, y }, 140, 0);
  await expect(board).toHaveAttribute("data-element-count", "1");
  if (keepOpen) return { board, x, y };
  await page
    .getByRole("button", { name: "Gotowe", exact: true })
    .tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-ink")).toHaveCount(0);
  // Closing ink leaves the new stroke selected. Clear it so the tap beside
  // the line has to select the stroke on its own.
  await page.keyboard.press("Escape");
  await expect(board).toHaveAttribute("data-selected-count", "0");
  await expect(page.getByTestId("touch-delete")).toHaveCount(0);
  await nextFrame(page);
  return { board, x, y };
}

for (const item of [
  { name: "thin ink line", userId: "dev-e2e-ink-delete-pen", marker: false },
  { name: "active ink", userId: "dev-e2e-ink-active", marker: false, active: true },
  { name: "marker", userId: "dev-e2e-ink-delete-marker", marker: true },
]) {
  test(`${item.name} is selected 6px beside the line, deleted with the touch trash and restored by undo`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "CDP touch input");
    await useCloudUser(page, item.userId);
    const { board, x, y } = await drawStroke(page, item.marker, item.active);
    // The horizontal stroke runs along y from x to x + 140.
    await page.touchscreen.tap(x + 70, y + 6);
    await expect(board).toHaveAttribute("data-selected-count", "1");
    const trash = page.getByTestId("touch-delete");
    await expect(trash).toBeVisible();
    await expect(trash).toHaveAccessibleName("Usuń");
    await trash.tap({ timeout: 3000 });
    await expect(board).toHaveAttribute("data-element-count", "0");
    await expect(board).toHaveAttribute("data-selected-count", "0");
    await page.getByTestId("focus-undo").tap();
    await expect(board).toHaveAttribute("data-element-count", "1");
  });
}
