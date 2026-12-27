/**
 * E2E: every equipment type in the touch field menu lands on the board and
 * keeps its default values in the devCloud project.
 *
 * One test places all seven types from the "Sprzęt" submenu, waits for the
 * autosave and checks the stored elements: type, equipmentType, variant,
 * rotation, color, scale, snapped coordinates and their order on the pitch.
 */

import { test, expect, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  expectSavedAfterEdit,
  expectSingleCloudProject,
} from "./cloud-board";
import { settled } from "./board-touch-helpers";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

// Menu order in TouchTools, with the default color each type gets in @tmc/core.
const equipment = [
  { type: "goal", color: "#ffffff" },
  { type: "mannequin", color: "#fbbf24" },
  { type: "cone", color: "#f97316" },
  { type: "ladder", color: "#eab308" },
  { type: "hoop", color: "#ef4444" },
  { type: "hurdle", color: "#dc2626" },
  { type: "pole", color: "#f97316" },
] as const;

interface SavedEquipment {
  id: string;
  type: string;
  equipmentType: string;
  variant: string;
  rotation: number;
  color: string;
  scale: number;
  position: { x: number; y: number };
}

async function placeEquipment(page: Page, type: string, x: number, y: number) {
  // Two quick taps on empty pitch open the field menu.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-equipment").tap({ timeout: 3000 });
  await settled(page);
  await page.getByTestId("touch-equipment-" + type).tap({ timeout: 3000 });
}

test("field menu places all seven equipment types and saves their values", async ({
  page,
}) => {
  const userId = "dev-e2e-touch-kit";
  await useCloudUser(page, userId);
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  // Two rows keep every new item clear of the ones already on the pitch.
  const spots = [
    [0.2, 0.3],
    [0.4, 0.3],
    [0.6, 0.3],
    [0.8, 0.3],
    [0.3, 0.7],
    [0.5, 0.7],
    [0.7, 0.7],
  ].map(([fx, fy]) => ({
    x: Math.round(box.x + box.width * fx),
    y: Math.round(box.y + box.height * fy),
  }));

  for (const [index, item] of equipment.entries()) {
    await placeEquipment(page, item.type, spots[index].x, spots[index].y);
    await expect(board).toHaveAttribute(
      "data-element-count",
      String(index + 1),
    );
    await expect(page.getByTestId("touch-tools")).toHaveCount(0);
  }

  await expectSavedAfterEdit(page);
  const saved = await expectSingleCloudProject(page, userId);
  const elements = saved.document.steps[0]
    .elements as unknown as SavedEquipment[];
  expect(elements).toHaveLength(equipment.length);
  elements.forEach((element, index) => {
    expect(element).toMatchObject({
      type: "equipment",
      equipmentType: equipment[index].type,
      variant: "standard",
      rotation: 0,
      color: equipment[index].color,
      scale: 1,
    });
    // Coordinates come from snapToGrid with the default 10 px grid.
    expect(element.position.x % 10).toBe(0);
    expect(element.position.y % 10).toBe(0);
  });
  expect(new Set(elements.map((element) => element.id)).size).toBe(
    equipment.length,
  );

  // Each item lands where it was tapped: four in the upper row, three lower.
  const row1 = elements.slice(0, 4);
  const row2 = elements.slice(4);
  expect(new Set(row1.map((element) => element.position.y)).size).toBe(1);
  expect(new Set(row2.map((element) => element.position.y)).size).toBe(1);
  expect(row2[0].position.y).toBeGreaterThan(row1[0].position.y);
  for (const row of [row1, row2])
    for (let i = 1; i < row.length; i++)
      expect(row[i].position.x).toBeGreaterThan(row[i - 1].position.x);
});
