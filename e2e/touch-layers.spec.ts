import { test, expect, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

async function prepare(page: Page) {
  await useCloudUser(page, "dev-e2e-layers");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  const doubleTap = async () => {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  };
  return { board, x, y, doubleTap };
}

test("changing steps closes field tools and ink", async ({ page }) => {
  const { board, doubleTap } = await prepare(page);
  await page.keyboard.press("p");
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await expect(board).toHaveAttribute("data-step-index", "1");
  await doubleTap();
  const menu = page.getByTestId("touch-tools");
  await expect(menu).toBeVisible();
  await page.getByTestId("step-chip-0").getByRole("button").first().tap();
  await expect(board).toHaveAttribute("data-step-index", "0");
  await expect(menu).toHaveCount(0);
  await doubleTap();
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap();
  await expect(page.getByTestId("touch-ink")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(board).toHaveAttribute("data-step-index", "1");
  await expect(page.getByTestId("touch-ink")).toHaveCount(0);
});

test("double tap cannot edit the number of a locked player", async ({
  page,
}) => {
  const { board, doubleTap, x, y } = await prepare(page);
  await doubleTap();
  await page.getByTestId("touch-home").tap();
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await page.keyboard.press("Shift+l");
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      ),
  );
  await doubleTap();
  await expect(page.getByTestId("touch-delete")).toHaveCount(0);
  await page.mouse.dblclick(x, y);
  const number = page.locator('input[inputmode="numeric"][maxlength="2"]');
  await expect(number).toHaveCount(0);
  await page.keyboard.press("Shift+l");
  await doubleTap();
  await expect(page.getByTestId("touch-pass")).toBeVisible();
  await expect(number).toHaveCount(0);
  // A real mouse keeps its double-click shortcut on a hybrid device.
  await page.mouse.dblclick(x, y);
  await expect(number).toBeVisible();
});

test("an active drawing tool cannot add arrows during playback", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP input");
  const { board, x, y } = await prepare(page);
  await page.keyboard.press("p");
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await page.keyboard.press("ArrowLeft");
  await expect(board).toHaveAttribute("data-step-index", "0");
  await page.keyboard.press("a");
  await page.locator('[data-tip="Odtwórz"]').tap();
  await expect(board).toHaveAttribute("data-playing", "true");
  const input = await page.context().newCDPSession(page);
  await input.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  await input.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x + 140, y: y + 60 }],
  });
  await input.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(board).toHaveAttribute("data-playing", "true");
  expect(await board.getAttribute("data-element-count")).toBe("1");
});
