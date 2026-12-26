import { test, expect, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 1280, height: 712 } });

const box = async (page: Page, id: string) => (await page.getByTestId(id).boundingBox())!;
const pitch = async (page: Page) => (await page.locator('.board-page canvas').first().boundingBox())!;

// Android tablets: 10-11" in both directions and 8" lying. An 8" tablet held upright gets the phone layout.
for (const viewport of [{ width: 1280, height: 712 }, { width: 800, height: 1192 }, { width: 960, height: 512 }]) {
  test(`one set of bars on a ${viewport.width}x${viewport.height} tablet`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await useCloudUser(page, `dev-e2e-tablet-${viewport.width}`);
    await openBoard(page);
    await expect(page.getByTestId('board-rail')).toBeVisible();
    await expect(page.getByTestId('phone-bar')).toHaveCount(0);
    await expect(page.getByTestId('view-turn-rotate')).toBeVisible();
    const rail = await box(page, 'board-rail');
    const canvas = await pitch(page);
    expect(canvas.x).toBeGreaterThanOrEqual(rail.x + rail.width - 1);
    expect(canvas.x + canvas.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(canvas.y + canvas.height).toBeLessThanOrEqual(viewport.height + 1);
  });
}

test('an 8" tablet held upright (600x872) gets the phone layout', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 872 });
  await useCloudUser(page, 'dev-e2e-tablet-600');
  await openBoard(page);
  await expect(page.getByTestId('phone-bar')).toBeVisible();
  await expect(page.getByTestId('board-rail')).toHaveCount(0);
  const canvas = await pitch(page);
  const bar = await box(page, 'phone-bar');
  expect(canvas.y + canvas.height).toBeLessThanOrEqual(bar.y + 1);
});

// An iPad held upright, in Polish, with a long name: nothing in the header lies on anything else.
for (const who of ['guest', 'signed in'] as const) {
  for (const viewport of [{ width: 800, height: 1192 }, { width: 834, height: 1078 }]) {
    test(`the header keeps the board's name, ${who}, ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(() => localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' })));
      if (who === 'signed in') await useCloudUser(page, `dev-e2e-header-${viewport.width}`);
      await page.goto('/board?lang=pl');
      // A tablet starts in Focus; the header is the same there and outside it.
      await expect(page.getByTestId('touch-exit-focus')).toBeVisible();
      await page.getByTestId('project-name').tap();
      const input = page.locator('header input[type="text"]');
      await input.fill('Pressing po stracie piłki na połowie przeciwnika, wtorek');
      await input.press('Enter');
      for (const focus of [true, false]) {
        if (!focus) await page.getByTestId('touch-exit-focus').tap();
        expect((await box(page, 'project-name')).width).toBeGreaterThanOrEqual(90);
        const boxes = await page.locator('header button, header [data-testid=save-status]').filter({ visible: true })
          .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON() as DOMRect));
        for (const [i, a] of boxes.entries()) {
          expect(a.right).toBeLessThanOrEqual(viewport.width);
          for (const b of boxes.slice(i + 1)) {
            // The folder button reaches a little past its picture, and the switch holds its own two buttons.
            expect(Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2).toBe(false);
          }
        }
      }
    });
  }
}
