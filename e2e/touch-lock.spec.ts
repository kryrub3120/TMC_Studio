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

test("locked view blocks pinch zoom and after unlocking zoom works, selection and player count stay stable", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Multi-touch input via CDP");
  await useCloudUser(page, "dev-e2e-touch-lock");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23),
    y = Math.round(box.y + box.height / 2);

  // Place two home players with the touch menu.
  for (const offset of [0, 180]) {
    await page.touchscreen.tap(x + offset, y);
    await page.touchscreen.tap(x + offset, y);
    await page.getByTestId("touch-home").tap({ timeout: 3000 });
  }
  await expect(board).toHaveAttribute("data-home-player-count", "2");
  await expect(board).toHaveAttribute("data-element-count", "2");
  await nextFrame(page);

  // Tap the first player to select it.
  await page.touchscreen.tap(x, y);
  await expect(board).toHaveAttribute("data-selected-count", "1");

  const lockButton = page.locator(
    '[data-testid="zoom-widget"] button[aria-pressed]',
  );
  await lockButton.tap({ timeout: 3000 });
  await expect(lockButton).toHaveAttribute("aria-pressed", "true");

  const input = await page.context().newCDPSession(page);
  const pinch = async () => {
    const start = [
      { x: x - 80, y: y - 80, id: 1 },
      { x: x + 120, y: y + 120, id: 2 },
    ];
    await input.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: start,
    });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { x: x + 80, y: y + 80, id: 1 },
        { x: x + 320, y: y + 320, id: 2 },
      ],
    });
    await input.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  };

  await expect(board).toHaveAttribute("data-selected-count", "1");
  const checkFocus = async (priorLock: string) => {
    await page.getByTestId("touch-enter-focus").tap();
    await nextFrame(page);
    const view = () => board.evaluate(({ dataset }) => [
      dataset.userZoom, dataset.panX, dataset.panY,
    ]);
    // The zoom group also holds the view button, so pick − and + themselves.
    const buttons = page.getByTestId("bar-zoom").getByRole("button", { name: /Oddal|Przybliż|Zoom (in|out)/ });
    const initial = await view();
    // A tablet's Focus keeps the bar of the editor, so its buttons follow the coach's own lock.
    if (priorLock === "true") {
      await expect(buttons.last()).toBeDisabled();
      await pinch();
      await nextFrame(page);
      expect(await view()).toEqual(initial);
    } else {
      await buttons.last().tap();
      await nextFrame(page);
      const before = await view();
      expect(Number(before[0])).toBeGreaterThan(Number(initial[0]));
      await pinch();
      await nextFrame(page);
      expect(await view()).toEqual(before);
      await buttons.first().tap();
      await nextFrame(page);
      expect(await view()).toEqual(initial);
    }
    await page.getByTestId("touch-exit-focus").tap();
    await expect(lockButton).toHaveAttribute("aria-pressed", priorLock);
    await nextFrame(page);
  };
  await checkFocus("true");

  const lockedZoom = (await board.getAttribute("data-user-zoom"))!;
  await pinch();
  await expect(board).toHaveAttribute("data-user-zoom", lockedZoom);
  await expect(board).toHaveAttribute("data-home-player-count", "2");
  await expect(board).toHaveAttribute("data-element-count", "2");
  await expect(board).toHaveAttribute("data-selected-count", "1");

  // Unlock the view; pinch must zoom again without touching the selection.
  await lockButton.tap({ timeout: 3000 });
  await expect(lockButton).toHaveAttribute("aria-pressed", "false");
  await checkFocus("false");
  await pinch();
  await expect(board).not.toHaveAttribute("data-user-zoom", lockedZoom, {
    timeout: 2000,
  });
  await expect(board).toHaveAttribute("data-home-player-count", "2");
  await expect(board).toHaveAttribute("data-element-count", "2");
  await expect(board).toHaveAttribute("data-selected-count", "1");
});
