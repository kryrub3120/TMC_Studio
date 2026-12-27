import { test, expect, type Page } from '@playwright/test';
import { useCloudUser } from './cloud-board';

// The project name must stay readable and clickable on every wide screen. It shrank to 0px
// for coaches who came from a content site (the "back to the site" link) once the header filled up.
const NAME = 'Ejemplo: Saque de banda en el tercio medio – cambio de orientación rápido';
const LANGUAGES = ['en', 'pl', 'es'] as const;
const FROM_SITE = 'utm_source=defensopedia.com';

async function check(page: Page, widths: number[], label: string) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(async () => (await page.getByTestId('project-name').boundingBox())?.width ?? 0,
      { message: `${label} ${width}px name` }).toBeGreaterThanOrEqual(90);
    const layout = await page.evaluate(() => {
      const header = document.querySelector('header')!;
      const right = (id: string) => header.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect().right;
      const next = header.querySelector('[data-testid="view-switch"]');
      return {
        overflow: Math.max(header.scrollWidth, document.documentElement.scrollWidth) - window.innerWidth,
        focusRight: right('touch-enter-focus'),
        statusRight: right('save-status'),
        switchLeft: next ? next.getBoundingClientRect().left : Infinity,
      };
    });
    expect(layout.overflow, `${label} ${width}px scrolls sideways`).toBeLessThanOrEqual(0);
    expect(layout.focusRight, `${label} ${width}px Focus is off screen`).toBeLessThanOrEqual(width);
    expect(layout.statusRight, `${label} ${width}px left side runs under 2D/2.5D`).toBeLessThanOrEqual(layout.switchLeft);
  }
}

async function rename(page: Page) {
  await page.setViewportSize({ width: 1920, height: 900 });
  // A touch screen opens the board in Focus, without the header: leave it first.
  await expect(page.locator('canvas').first()).toBeVisible();
  const exit = page.getByTestId('touch-exit-focus');
  if (await exit.isVisible() || !(await page.getByTestId('project-name').isVisible())) await page.keyboard.press('f');
  await page.getByTestId('project-name').click();
  const input = page.locator('header input[type="text"]');
  await input.fill(NAME);
  await input.press('Enter');
  await expect(page.getByTestId('project-name')).toHaveText(NAME);
  await expect(page.getByTestId('content-site-return')).toBeVisible();
}

async function asGuest(page: Page, language: string) {
  await page.addInitScript(() => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
  await page.goto(`/board?lang=${language}&${FROM_SITE}`);
}

for (const language of LANGUAGES) {
  test(`mouse, guest, ${language}: the project name keeps at least 90px`, async ({ page }) => {
    await asGuest(page, language);
    await rename(page);
    await check(page, [1024, 1180, 1280, 1366, 1440, 1536, 1700], language);
  });

  test(`mouse, Pro, ${language}: the project name keeps at least 90px`, async ({ page }) => {
    await useCloudUser(page, `dev-e2e-topbar-${language}`);
    await page.goto(`/board?lang=${language}&${FROM_SITE}`);
    await rename(page);
    await check(page, [1024, 1180, 1280, 1366, 1440, 1536, 1700], language);
  });

  test.describe(`iPad ${language}`, () => {
    test.use({ hasTouch: true, isMobile: true });
    test('touch: the project name keeps at least 90px', async ({ page }) => {
      await asGuest(page, language);
      await rename(page);
      await check(page, [1024, 1180, 1366], `touch ${language}`);
    });
  });
}

// On a phone the name shares the one row with the menu, Save and Share.
test.describe('phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  for (const language of LANGUAGES) {
    for (const from of ['', `&${FROM_SITE}`]) {
      test(`guest, ${language}${from ? ', from a content site' : ''}: name and settings stay usable`, async ({ page }) => {
        await page.addInitScript(() => {
          localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
          localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
        });
        await page.goto(`/board?lang=${language}${from}`);
        const name = page.getByTestId('project-name');
        for (const width of [360, 390, 430]) {
          await page.setViewportSize({ width, height: 844 });
          await expect.poll(async () => (await name.boundingBox())?.width ?? 0, { message: `${width}px name` })
            .toBeGreaterThanOrEqual(60);
          for (const id of ['phone-menu', 'phone-save', 'topbar-share']) await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
          if (from) {
            await page.getByTestId('phone-menu').click();
            await expect(page.getByTestId('phone-menu-back')).toBeInViewport({ ratio: 1 });
            await page.getByTestId('phone-menu-close').click();
          }
          // Nothing in the header lies on top of anything else.
          const covered = await page.evaluate(() => {
            const controls = [...document.querySelectorAll('header button, header a')]
              .filter(el => el.getBoundingClientRect().width > 0);
            return controls.filter(el => {
              const box = el.getBoundingClientRect();
              const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
              return !top || !el.contains(top);
            }).map(el => el.getAttribute('title') ?? el.textContent);
          });
          expect(covered, `${width}px covered controls`).toEqual([]);
        }
      });
    }
  }
});
