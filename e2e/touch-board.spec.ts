import { test, expect } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";
test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });
for (const arrow of ["pass", "curve", "dribble", "run"])
  test(
    "touch: add player, draw and undo " + arrow,
    async ({ page, browserName }) => {
      await useCloudUser(page, "dev-e2e-touch");
      await openBoard(page);
      await expect(boardViewport(page)).not.toHaveAttribute(
        "data-pan-x",
        "0.00",
      );
      await clearBoard(page);
      const board = boardViewport(page);
      const box = (await board.boundingBox())!;
      const x = Math.round(box.x + box.width * 0.23),
        y = Math.round(box.y + box.height / 2);
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      await page.getByTestId("touch-home").tap({ timeout: 3000 });
      await expect(board).toHaveAttribute("data-element-count", "1");
      // Wait until Konva has painted the new player's hit region.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await page.touchscreen.tap(x, y);
      await page.getByTestId("touch-" + arrow).tap({ timeout: 3000 });
      if (browserName === "chromium" && arrow === "curve") {
        const input = await page.context().newCDPSession(page);
        await input.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y }],
        });
        await input.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: x + 120, y: y + 60 }],
        });
        await input.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } else await page.touchscreen.tap(x + 120, y + 60);
      await expect(board).toHaveAttribute("data-element-count", "2");
      await page.keyboard.press("Control+z");
      await expect(board).toHaveAttribute("data-element-count", "1");
    },
  );

test("hold for options, cancel a drawing with a second finger", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Multi-touch input via CDP");
  await useCloudUser(page, "dev-e2e-hold");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23),
    y = Math.round(box.y + box.height / 2);
  const input = await page.context().newCDPSession(page);
  const start = (touchPoints: { x: number; y: number }[]) =>
    input.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
  const end = () =>
    input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  async function hold() {
    await start([{ x, y }]);
    await page.waitForTimeout(550);
    await end();
  }
  await hold();
  await page.getByTestId("touch-home").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await hold();
  await expect(
    page.getByTestId("touch-tools").locator('input[name="number"]'),
  ).toBeVisible();
  await page.touchscreen.tap(x + 180, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-pass").tap({ timeout: 3000 });
  await start([{ x: x + 100, y }]);
  await start([
    { x: x + 100, y },
    { x: x + 150, y },
  ]);
  await end();
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(page.getByTestId("touch-draw")).toBeVisible();
});
