import { test, expect, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

async function nextFrame(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

test("one-finger marquee selects two players and touch delete removes both until undo", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP touch input");
  await useCloudUser(page, "dev-e2e-touch-delete");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);

  const box = (await board.boundingBox())!;
  const y = Math.round(box.y + box.height / 2);
  const firstX = Math.round(box.x + box.width * 0.25);
  const secondX = Math.round(box.x + box.width * 0.65);

  // Two quick taps on empty pitch open the field menu; add a home player there.
  let players = 0;
  for (const x of [firstX, secondX]) {
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    await page.getByTestId("touch-home").tap({ timeout: 3000 });
    players += 1;
    await expect(board).toHaveAttribute("data-element-count", String(players));
    await expect(board).toHaveAttribute(
      "data-home-player-count",
      String(players),
    );
    await expect(page.getByTestId("touch-tools")).toHaveCount(0);
  }
  // Wait until Konva has painted the new players' hit regions.
  await nextFrame(page);

  const input = await page.context().newCDPSession(page);
  const start = {
    x: firstX - 110,
    y: y - 110,
    id: 1,
  };
  const end = {
    x: secondX + 110,
    y: y + 110,
    id: 1,
  };
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    touchPoints: Array<{ x: number; y: number; id?: number }>,
  ) => input.send("Input.dispatchTouchEvent", { type, touchPoints });

  await touch("touchStart", [start]);
  for (let step = 1; step <= 4; step++) {
    await touch("touchMove", [
      {
        x: start.x + ((end.x - start.x) * step) / 4,
        y: start.y + ((end.y - start.y) * step) / 4,
        id: 1,
      },
    ]);
  }
  await expect(board).toHaveAttribute("data-marquee-active", "true");
  await touch("touchEnd", []);
  await expect(board).toHaveAttribute("data-marquee-active", "false");
  await expect(board).toHaveAttribute("data-selected-count", "2");

  await expect(page.getByTestId("touch-delete")).toHaveText("2");
  await expect(page.getByTestId("touch-delete")).toBeVisible();
  const trash = (await page.getByTestId("touch-delete").boundingBox())!;
  expect(trash.x).toBeGreaterThan(firstX);
  expect(trash.x + trash.width).toBeLessThan(secondX);
  expect(trash.y).toBeGreaterThan(y + 20);
  expect(trash.y).toBeLessThan(y + 130);
  await page.getByTestId("touch-delete").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "0");
  await page.keyboard.press("Control+z");
  await expect(board).toHaveAttribute("data-element-count", "2");
  await expect(board).toHaveAttribute("data-home-player-count", "2");
});

for (const focus of [false, true])
  test(
    "player wheel deletes with one tap and keeps the keyboard closed, focus=" +
      focus,
    async ({ page }) => {
      await useCloudUser(page, "dev-e2e-radial");
      await openBoard(page);
      await clearBoard(page);
      const board = boardViewport(page);
      if (focus) {
        await page.getByTestId("touch-enter-focus").tap({ timeout: 3000 });
        await expect(board).toHaveAttribute("data-view-locked", "true");
        await expect(page.getByTestId("touch-exit-focus")).toBeVisible();
      }
      await nextFrame(page);
      const box = (await board.boundingBox())!;
      const x = Math.round(box.x + box.width * 0.3),
        y = Math.round(box.y + box.height * 0.5);
      const tap = () => page.touchscreen.tap(x, y);
      await tap();
      await tap();
      await page.getByTestId("touch-home").tap({ timeout: 3000 });
      await nextFrame(page);
      await tap();
      await tap();
      const menu = page.getByTestId("touch-tools");
      await expect(menu.getByTestId("touch-pass")).toBeVisible();
      await expect(page.locator('input[inputmode="numeric"]')).toHaveCount(0);
      await expect(board).toHaveAttribute("data-selected-count", "1");
      expect(await board.boundingBox()).toEqual(box);
      await expect(menu.getByTestId("touch-delete")).toHaveAccessibleName(
        "Usuń",
      );
      await menu.getByTestId("touch-delete").tap();
      await expect(board).toHaveAttribute("data-element-count", "0");
      if (focus) {
        await page.getByTestId("touch-exit-focus").tap();
        await expect(board).toHaveAttribute("data-view-locked", "false");
        await expect(page.getByTestId("touch-enter-focus")).toBeVisible();
      }
    },
  );

test("portrait focus mode keeps the corner menu reachable and the ball has its own trash button", async ({
  page,
}) => {
  await page.setViewportSize({ width: 834, height: 1194 });
  await useCloudUser(page, "dev-e2e-edge-delete");
  await openBoard(page);
  await clearBoard(page);
  const focusButton = page.getByTestId("touch-enter-focus");
  const buttonBox = (await focusButton.boundingBox())!;
  expect(buttonBox.x + buttonBox.width).toBeLessThanOrEqual(834);
  expect(buttonBox.x).toBeGreaterThan(700);
  await focusButton.tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-exit-focus")).toBeVisible();
  const board = boardViewport(page);
  await nextFrame(page);
  const box = (await board.boundingBox())!;
  const y = Math.round(box.y + box.height / 2);
  const tap = () => page.touchscreen.tap(110, y);
  for (const kind of ["Swoi", "Piłka"]) {
    await tap();
    await tap();
    await page
      .getByTestId("touch-tools")
      .getByRole("menuitem", { name: new RegExp(kind) })
      .tap({ timeout: 3000 });
    await nextFrame(page);
    await tap();
    if (kind === "Swoi") {
      const tools = page.getByTestId("touch-tools");
      await expect(tools).toBeInViewport({ ratio: 1 });
      await expect(tools.getByTestId("touch-pass")).toBeVisible();
    }
    const trash = page.getByTestId("touch-delete");
    await expect(trash).toBeInViewport({ ratio: 1 });
    await trash.tap();
    await expect(board).toHaveAttribute("data-element-count", "0");
  }
});
