import { test, expect, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";
test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });
async function openTools(page: Page) {
  await useCloudUser(page, "dev-e2e-padink");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23),
    y = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  return { board, x, y };
}
test("touch equipment menu inserts a goal", async ({ page }) => {
  const { board } = await openTools(page);
  await page.getByTestId("touch-equipment").tap({ timeout: 3000 });
  await page.getByTestId("touch-equipment-goal").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
});
test("ink accepts consecutive strokes, ignores a finger in pen mode and cancels interrupted strokes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP pointer input");
  const { board, x, y } = await openTools(page);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  const input = await page.context().newCDPSession(page);
  const touch = async (cancel = false) => {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + 100, y: y + 50 }],
    });
    await input.send("Input.dispatchTouchEvent", {
      type: cancel ? "touchCancel" : "touchEnd",
      touchPoints: [],
    });
  };
  await touch(true);
  await expect(board).toHaveAttribute("data-element-count", "0");
  await touch();
  await touch();
  await expect(board).toHaveAttribute("data-element-count", "2");
  const pen = page.getByTestId("ink-pen");
  await pen.tap();
  // Wait for React to confirm the mode before injecting raw CDP events.
  await expect(pen).toHaveAttribute("aria-pressed", "true");
  await touch();
  await expect(board).toHaveAttribute("data-element-count", "2");
  for (const type of ["mousePressed", "mouseMoved", "mouseReleased"] as const) {
    await input.send("Input.dispatchMouseEvent", {
      type,
      pointerType: "pen",
      button: "left",
      buttons: type === "mouseReleased" ? 0 : 1,
      x: type === "mousePressed" ? x : x + 110,
      y: y + 80,
    });
  }
  await expect(board).toHaveAttribute("data-element-count", "3");
  await page.getByRole("button", { name: "Gotowe", exact: true }).tap();
  await expect(page.getByTestId("touch-ink")).toHaveCount(0);
});
test("two and three finger taps undo and redo, pinch never undoes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP touch input");
  const { board, x, y } = await openTools(page);
  await page.getByTestId("touch-home").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  const input = await page.context().newCDPSession(page);
  const points = [
    { x: x + 60, y: y - 215, id: 1 },
    { x: x + 60, y: y - 135, id: 2 },
    { x: x + 60, y: y - 55, id: 3 },
  ];
  async function chord(count: number, pinch = false) {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points.slice(0, count),
    });
    if (pinch)
      await input.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [points[0], { ...points[1], x: x + 235 }],
      });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await chord(2);
  await expect(board).toHaveAttribute("data-element-count", "0", {
    timeout: 2000,
  });
  await chord(3);
  await expect(board).toHaveAttribute("data-element-count", "1", {
    timeout: 2000,
  });
  await chord(2, true);
  await expect(board).not.toHaveAttribute("data-user-zoom", "1.000", {
    timeout: 2000,
  });
  await expect(board).toHaveAttribute("data-element-count", "1");
});
test("marker tool remains active through undo and redo", async ({ page }) => {
  const { board, x, y } = await openTools(page);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  await page
    .getByRole("button", { name: "Marker", exact: true })
    .tap({ timeout: 3000 });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 100, y + 30, { steps: 10 });
  await page.mouse.up();
  await expect(board).toHaveAttribute("data-element-count", "1");
  await page
    .getByTestId("board-viewport").getByRole("button", { name: "Cofnij", exact: true })
    .tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "0");
  await page
    .getByTestId("board-viewport").getByRole("button", { name: "Ponów", exact: true })
    .tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(page.getByTestId("touch-ink")).toBeVisible();
});

test("rotation keeps the input filter and marker, without double toggling taps", async ({
  page,
}) => {
  await openTools(page);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap();
  const pen = page.getByTestId("ink-pen");
  const marker = page.getByRole("button", { name: "Marker", exact: true });
  await pen.tap();
  await marker.tap();
  await page.setViewportSize({ width: 834, height: 1194 });
  await expect
    .poll(() =>
      page
        .getByTestId("touch-ink")
        .evaluate((canvas: HTMLCanvasElement) => canvas.height > canvas.width),
    )
    .toBe(true);
  await expect(pen).toHaveAttribute("aria-pressed", "true");
  await expect(marker).toHaveAttribute("aria-pressed", "true");
  await pen.tap();
  await expect(pen).toHaveAttribute("aria-pressed", "false");
  await pen.press("Space");
  await expect(pen).toHaveAttribute("aria-pressed", "true");
  await pen.click();
  await expect(pen).toHaveAttribute("aria-pressed", "false");
});
