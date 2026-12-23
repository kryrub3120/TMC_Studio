import { test, expect } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  expectSingleCloudProject,
  expectSavedAfterEdit,
  type StoredPosition,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

for (const mode of ["touch", "mouse"]) {
  test(
    mode + " reshapes a pass without moving its origin",
    async ({ page, browserName }) => {
      test.skip(browserName !== "chromium", "Touch input via CDP");
      const user = "dev-e2e-handles";
      await useCloudUser(page, user);
      await openBoard(page);
      const board = boardViewport(page);
      await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
      await clearBoard(page);
      const box = (await board.boundingBox())!;
      const x = Math.round(box.x + box.width * 0.3);
      const y = Math.round(box.y + box.height / 2);
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
      await page.getByTestId("touch-arrows").tap();
      await page
        .getByTestId("touch-tools")
        .getByRole("menuitem", { name: "Podanie" })
        .tap();
      await page.touchscreen.tap(x + 240, y);
      await expect(board).toHaveAttribute("data-element-count", "1");
      await expectSavedAfterEdit(page);
      const read = async () =>
        (await expectSingleCloudProject(page, user)).document.steps[0]
          .elements[0] as unknown as {
          startPoint: StoredPosition;
          endPoint: StoredPosition;
          curveControl?: StoredPosition;
        };
      const before = await read();
      const scale = 240 / (before.endPoint.x - before.startPoint.x);
      const input = await page.context().newCDPSession(page);
      const drag = async (
        from: number,
        dx: number,
        dy: number,
        cancel = false,
      ) => {
        if (mode === "mouse") {
          await page.mouse.move(from, y);
          await page.mouse.down();
          await page.mouse.move(from + dx, y + dy, { steps: 4 });
          await page.mouse.up();
          return;
        }
        // Start outside the painted circle but inside the 44px touch target.
        await input.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x: from, y: y + 15 }],
        });
        await input.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: from + dx, y: y + 15 + dy }],
        });
        await input.send("Input.dispatchTouchEvent", {
          type: cancel ? "touchCancel" : "touchEnd",
          touchPoints: [],
        });
      };
      if (mode === "touch") await drag(x, 0, 60, true);
      await drag(x + 240, 80, 0);
      await expectSavedAfterEdit(page);
      const extended = await read();
      expect(extended.startPoint).toEqual(before.startPoint);
      expect((extended.endPoint.x - before.endPoint.x) * scale).toBeCloseTo(
        80,
        0,
      );
      await drag(x + 160, 0, -50);
      await expectSavedAfterEdit(page);
      const bent = await read();
      expect(bent.startPoint).toEqual(before.startPoint);
      expect(bent.endPoint).toEqual(extended.endPoint);
      expect(
        (bent.curveControl!.y -
          (extended.startPoint.y + extended.endPoint.y) / 2) *
          scale,
      ).toBeCloseTo(-100, 0);
    },
  );
}

test("dragging the start of a selected pass leaves its player in place", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP touch input");
  const user = "dev-e2e-pass-start";
  await useCloudUser(page, user);
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.3);
  const y = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-home").tap();
  await expectSavedAfterEdit(page);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-pass").tap();
  await page.touchscreen.tap(x + 240, y);
  await expectSavedAfterEdit(page);
  const read = async () => {
    const { elements } = (await expectSingleCloudProject(page, user)).document
      .steps[0];
    const player = elements.find((e) => e.type === "player")!;
    const pass = elements.find((e) => e.type === "arrow") as unknown as {
      startPoint: StoredPosition;
      endPoint: StoredPosition;
    };
    return { player, pass };
  };
  const before = await read();
  expect(before.pass.startPoint).toEqual(before.player.position);
  const input = await page.context().newCDPSession(page);
  await input.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (const dy of [20, 50, 80])
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y + dy }],
    });
  await input.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expectSavedAfterEdit(page);
  const after = await read();
  expect(after.player).toEqual(before.player);
  expect(after.pass.endPoint).toEqual(before.pass.endPoint);
  expect(after.pass.startPoint.x).toBeCloseTo(before.pass.startPoint.x);
  // The player snaps to the grid, so derive the scale from the fitted
  // pitch rather than the distance between the original two taps.
  const scale = Math.min((box.width - 16) / 1130, (box.height - 16) / 760);
  expect(
    (after.pass.startPoint.y - before.pass.startPoint.y) * scale,
  ).toBeCloseTo(80, 0);
  await page.keyboard.press("Control+z");
  await expectSavedAfterEdit(page);
  expect(await read()).toEqual(before);
});
