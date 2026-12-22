import { test, expect } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

test("player More menu edits name and number without board shortcuts", async ({
  page,
}) => {
  await useCloudUser(page, "dev-e2e-touch-form");
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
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
  await expect(page.getByTestId("touch-pass")).toBeVisible();
  const tools = page.getByTestId("touch-tools");
  await tools
    .getByRole("button", { name: "Więcej", exact: true })
    .tap({ timeout: 3000 });
  const number = tools.getByTestId("touch-number-value");
  const plus = tools.getByTestId("touch-number-plus");
  const name = tools.locator('input[name="label"]');
  await expect(tools).toHaveAccessibleName("Narzędzia zawodnika");
  await expect(
    tools.getByRole("button", { name: "Pomniejsz zawodnika" }),
  ).toBeVisible();
  await expect(
    tools.getByRole("button", { name: "Powiększ zawodnika" }),
  ).toBeVisible();
  await expect(number).toBeVisible();
  await expect(number).toHaveText("–");
  await expect(name).toBeVisible();

  // Every letter below is also a board shortcut: n adds a step, a/t/b/z/p
  // add or select elements/tools, w toggles print mode, g toggles the grid.
  await name.tap();
  const typed = "Natan Bzwt Gp";
  await name.pressSequentially(typed, { delay: 10 });
  await expect(name).toHaveValue(typed);
  await expect(name).toBeFocused();
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-step-count", "1");
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await expect(tools).toBeVisible();

  // Backspace edits the text instead of deleting the selected player.
  await name.press("Backspace");
  await expect(name).toHaveValue(typed.slice(0, -1));
  await expect(board).toHaveAttribute("data-element-count", "1");

  for (let i = 0; i < 11; i += 1) await plus.tap({ timeout: 3000 });
  await expect(number).toHaveText("11");
  await tools.getByTestId("touch-number-minus").tap();
  await expect(number).toHaveText("10");
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-step-count", "1");

  await tools
    .getByRole("button", { name: "Zapisz", exact: true })
    .tap({ timeout: 3000 });
  await expect(name).toHaveCount(0);

  // Reopen the More menu to confirm both fields were saved on the player.
  await tools
    .getByRole("button", { name: "Więcej", exact: true })
    .tap({ timeout: 3000 });
  await expect(tools.locator('input[name="label"]')).toHaveValue(
    typed.slice(0, -1),
  );
  await expect(tools.getByTestId("touch-number-value")).toHaveText("10");
  await name.press("Escape");
  await expect(tools).toHaveCount(0);
});
