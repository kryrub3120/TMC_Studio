import {
  test,
  expect,
  type Page,
  type Locator,
  type CDPSession,
} from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

async function openInk(page: Page) {
  await useCloudUser(page, "dev-e2e-toolbar-tap");
  await openBoard(page, 'default');
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-ink")).toBeVisible();
  return board;
}

async function center(locator: Locator) {
  const box = (await locator.boundingBox())!;
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  return { x, y };
}

function touch(
  input: CDPSession,
  type: "touchStart" | "touchEnd",
  touchPoints: { x: number; y: number; id: number }[],
) {
  return input.send("Input.dispatchTouchEvent", { type, touchPoints });
}

test("second finger on another toolbar button does not cancel or double the first tap", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP touch input");
  const board = await openInk(page);
  const marker = page.getByRole("button", { name: "Marker", exact: true });
  const pen = page.getByTestId("ink-pen");
  await expect(marker).toHaveAttribute("aria-pressed", "false");
  await expect(pen).toHaveAttribute("aria-pressed", "false");
  const markerAt = await center(marker);
  const penAt = await center(pen);
  const input = await page.context().newCDPSession(page);

  // First finger lands on Marker, the second one joins on the pen button.
  await touch(input, "touchStart", [{ ...markerAt, id: 1 }]);
  await touch(input, "touchStart", [
    { ...markerAt, id: 1 },
    { ...penAt, id: 2 },
  ]);
  // Lift the second finger first, then the first one.
  await touch(input, "touchEnd", [{ ...penAt, id: 2 }]);
  await touch(input, "touchEnd", [{ ...markerAt, id: 1 }]);

  await expect(marker).toHaveAttribute("aria-pressed", "true");
  await expect(pen).toHaveAttribute("aria-pressed", "false");
  await expect(board).toHaveAttribute("data-element-count", "0");
});
