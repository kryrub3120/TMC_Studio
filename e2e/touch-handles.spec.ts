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
      await page
        .getByTestId("touch-tools")
        .getByRole("button", { name: "Podanie" })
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
