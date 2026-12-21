import { test, expect } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  expectSavedAfterEdit,
  readCloudProjects,
  pressAndExpectCount,
} from "./cloud-board";
test("undo after autosave persists without another edit", async ({ page }) => {
  const id = "dev-e2e-undo-save";
  await useCloudUser(page, id);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, "p", 1);
  await pressAndExpectCount(page, "b", 2);
  await expectSavedAfterEdit(page);
  const count = async () =>
    (await readCloudProjects(page, id))[0]?.document.steps[0].elements.length;
  await expect.poll(count).toBe(2);
  await pressAndExpectCount(page, "Control+z", 1);
  await expect.poll(count, { timeout: 8500 }).toBe(1);
  await pressAndExpectCount(page, "Control+Shift+z", 2);
  await expect.poll(count, { timeout: 8500 }).toBe(2);
});
