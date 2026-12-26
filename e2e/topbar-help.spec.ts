import { expect, test } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test('"?" is on the top bar from a portrait tablet up, and nothing leaves the bar', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-topbar-help');
  await openBoard(page, 'default');
  for (const width of [768, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const help = page.getByTestId('topbar-help');
    await expect(help, `at ${width}px`).toBeVisible();
    const box = (await help.boundingBox())!;
    expect(box.width, `at ${width}px`).toBe(44);
    expect(box.height, `at ${width}px`).toBe(44);
    const off = await help.evaluate((node) => {
      const buttons = Array.from(node.closest('header')!.querySelectorAll('button'))
        .filter((button) => button.getClientRects().length);
      const boxes = buttons.map((button) => ({ button, box: button.getBoundingClientRect() }));
      return boxes.filter(({ box }) => box.right > window.innerWidth + 0.5 || box.left < -0.5
        || Math.abs(box.top + box.height / 2 - node.getBoundingClientRect().top - 22) > 8)
        .map(({ button }) => button.getAttribute('data-testid') ?? button.textContent);
    });
    expect(off, `at ${width}px`).toEqual([]);
  }
});
