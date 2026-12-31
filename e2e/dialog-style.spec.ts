/** Every window over the board looks the same and closes the same way. */
import { test, expect, type Locator, type Page } from '@playwright/test';
import { boardViewport, openBoard, useCloudUser } from './cloud-board';

const USER = 'dev-e2e-dialog-style';
const SHOTS = process.env.DIALOG_SHOTS;
const PC = { width: 1440, height: 820 };
const PHONE = { width: 390, height: 844 };
test.use({ actionTimeout: 10_000 });

function project(id: string, name: string, projectType = 'graphic') {
  const now = new Date().toISOString();
  return {
    id, user_id: USER, name, description: null, thumbnail_url: null, is_public: false, is_template: false, version: 1,
    created_at: now, updated_at: now, folder_id: null, tags: ['U15'], is_favorite: false, is_pinned: false, position: 0,
    document: {
      version: '1.0.0', name, projectType, createdAt: now, updatedAt: now, currentStepIndex: 0,
      steps: [{ id: `${id}-s1`, name: '', duration: 0.8, elements: [] }],
      pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
    },
  };
}

async function start(page: Page, size: { width: number; height: number }, theme = 'dark') {
  await page.setViewportSize(size);
  await page.addInitScript(({ id, projects, theme }) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    sessionStorage.setItem('tmc-e2e-initialized', id);
    localStorage.setItem('tmc-session-guide-seen', '1');
    localStorage.setItem(`tmc-studio-dev-cloud-projects-${id}`, JSON.stringify(projects));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, theme, themeMode: theme }, version: 0 }));
  }, { id: USER, projects: [project('a', 'Pressing wysoki'), project('b', 'Rozgrzewka')], theme });
  await useCloudUser(page, USER);
  await openBoard(page, 'default');
}

async function library(page: Page) {
  if (page.viewportSize()!.width < 640) {
    await page.getByTestId('phone-menu').click();
    await page.getByTestId('phone-menu-panel').getByText(/^Biblioteka/).first().click();
  } else {
    await page.getByRole('button', { name: 'Otwórz projekty' }).click();
    await page.getByTestId('library-expand').click();
  }
  await expect(page.locator('[data-tour="projects-panel"]')).toBeVisible();
}

async function action(page: Page, item: RegExp) {
  await page.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).first().click();
  await page.getByRole('menuitem', { name: item }).click();
}

const windows: Record<string, { open: (page: Page) => Promise<void>; box: (page: Page) => Locator; question?: boolean; wideOnly?: boolean }> = {
  delete: {
    open: async (page) => { await library(page); await action(page, /Usuń/); },
    box: (page) => page.getByRole('alertdialog', { name: 'Usunąć „Rozgrzewka”?' }), question: true,
  },
  organize: {
    open: async (page) => { await library(page); await action(page, /Folder i tagi/); },
    box: (page) => page.getByTestId('organize-project-dialog'),
  },
  folder: {
    open: async (page) => { await library(page); await page.getByRole('button', { name: 'Nowy folder' }).first().click(); },
    box: (page) => page.getByRole('dialog', { name: 'Utwórz folder' }), wideOnly: true,
  },
  tutorial: {
    open: async (page) => { await library(page); await page.getByTestId('library-tutorial-open').first().click(); },
    box: (page) => page.getByTestId('library-tutorial'), wideOnly: true,
  },
  leave: {
    open: async (page) => {
      await boardViewport(page).click({ position: { x: 5, y: 5 } });
      await expect.poll(() => page.evaluate(() => window.history.state?.tmcLayer)).toBeGreaterThan(0);
      await page.goBack();
    },
    box: (page) => page.getByTestId('leave-prompt'), question: true,
  },
};

/** The shared look; `inCorner` as in close-corner.spec.ts. */
async function looksRight(page: Page, box: Locator, question?: boolean) {
  await expect(box).toBeVisible();
  await expect(box).toHaveCSS('border-top-left-radius', '20px');
  // Text without its own colour must take the theme's, not the page's black.
  const color = await box.getByRole('heading').first().evaluate((title) => getComputedStyle(title).color);
  await expect(box).toHaveCSS('color', color);
  const size = page.viewportSize()!;
  const frame = (await box.boundingBox())!;
  expect(frame.x).toBeGreaterThanOrEqual(0);
  expect(frame.x + frame.width).toBeLessThanOrEqual(size.width);
  expect(frame.y + frame.height).toBeLessThanOrEqual(size.height);
  const x = box.locator('[data-close]');
  if (question) {
    await expect(x).toHaveCount(0);
  } else {
    const corner = (await x.boundingBox())!;
    expect(corner.height).toBeGreaterThanOrEqual(48);
    expect(corner.y).toBeLessThanOrEqual(6);
    expect(size.width - corner.x - corner.width).toBeLessThanOrEqual(12);
    // The X never lies on the card.
    expect(corner.y + corner.height <= frame.y || corner.x >= frame.x + frame.width).toBe(true);
  }
  for (const button of await box.locator('button.min-h-\\[52px\\]').all()) {
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(52);
  }
  expect(await box.locator('button.min-h-\\[52px\\]').count()).toBeGreaterThan(0);
}

for (const [name, { open, box, question, wideOnly }] of Object.entries(windows)) {
  // The phone's library has no folder list and no "How does it work?".
  for (const size of wideOnly ? [PC] : [PC, PHONE]) {
    test(`${name} at ${size.width}: one look, Escape closes it`, async ({ page }) => {
      await start(page, size);
      await open(page);
      await looksRight(page, box(page), question);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size.width}.png` });
      await page.keyboard.press('Escape');
      await expect(box(page)).toHaveCount(0);
    });
  }
}

test('in the light theme the question is light, and the background cancels it', async ({ page }) => {
  await start(page, PC, 'light');
  await windows.delete.open(page);
  const box = windows.delete.box(page);
  await looksRight(page, box, true);
  await expect(box).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/delete-light.png` });
  await page.mouse.click(20, 400);
  await expect(box).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Akcje projektu Rozgrzewka' }).first()).toBeVisible();
});

test('back closes one window at a time', async ({ page }) => {
  await start(page, PC);
  await windows.organize.open(page);
  await expect(windows.organize.box(page)).toBeVisible();
  await page.goBack();
  await expect(windows.organize.box(page)).toHaveCount(0);
  await expect(page.locator('[data-tour="projects-panel"]')).toBeVisible();
});

test('typing in a window does not reach the board, and Enter saves the folder', async ({ page }) => {
  await start(page, PC);
  const count = await boardViewport(page).getAttribute('data-element-count');
  await windows.folder.open(page);
  const box = windows.folder.box(page);
  await expect(box.getByLabel('Nazwa folderu')).toBeFocused();
  await page.keyboard.type('pbz');
  await box.getByRole('button', { name: 'Czerwony' }).click();
  await expect(box.getByRole('button', { name: 'Czerwony' })).toHaveAttribute('aria-pressed', 'true');
  await box.getByLabel('Nazwa folderu').press('Enter');
  await expect(box).toHaveCount(0);
  await expect(page.getByText('pbz').first()).toBeVisible();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', count!);
});

for (const size of [PC, PHONE]) {
  test(`two versions of one text can be chosen over an open session at ${size.width}`, async ({ page }) => {
    await start(page, size);
    if (size === PHONE) {
      await page.getByTestId('phone-menu').click();
      await page.getByTestId('phone-menu-new-plan').click();
      const day = page.getByTestId('new-plan-day');
      await looksRight(page, day);
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/day-${size.width}.png` });
      await page.getByTestId('new-plan-create').click();
      await expect(day).toHaveCount(0);
    }
    await page.evaluate((userId) => {
      const saved = JSON.parse(localStorage.getItem('tmc-studio-shared-plan') ?? 'null') ?? { userId, picked: null, drafts: {} };
      localStorage.setItem('tmc-studio-shared-plan', JSON.stringify({
        ...saved, userId, clashes: [{ projectId: 'a', field: 'totalDistance', mine: '5 km', theirs: '6 km' }],
      }));
    }, USER);
    await page.reload();
    const box = page.getByTestId('clash');
    await looksRight(page, box, true);
    await expect(box).toContainText('Dystans całkowity (TD)');
    await page.keyboard.press('Escape');
    await expect(box).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/clash-${size.width}.png` });
    // On a phone it used to lie under the session: the button itself must be on top.
    const both = box.getByRole('button', { name: 'Zostaw obie' });
    expect(await both.evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    })).toBe(true);
    await box.getByRole('button', { name: 'Ta druga' }).click();
    await expect(box).toHaveCount(0);
  });
}

for (const size of [PC, { width: 820, height: 1180 }, PHONE]) {
  test(`the command search and the price list at ${size.width} close from the corner`, async ({ page }) => {
    await start(page, size);
    await page.keyboard.press('Control+k');
    const palette = page.getByTestId('command-palette');
    await expect(palette.getByRole('textbox')).toBeFocused();
    if (SHOTS) { await page.waitForTimeout(300); await page.screenshot({ path: `${SHOTS}/palette-${size.width}.png` }); }
    await palette.locator('[data-close]').click();
    await expect(palette).toHaveCount(0);

    await page.goto('/board?upgrade=pro');
    const plan = page.getByTestId('plan-window');
    await expect(plan).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/plan-${size.width}.png` });
    await plan.getByRole('button', { name: 'Porównaj plany' }).click();
    const prices = page.locator('[aria-labelledby="pricing-modal-title"]');
    await expect(prices).toBeVisible();
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/prices-${size.width}.png` });
    // Someone on Pro has one current plan, not two.
    await expect(prices.getByRole('button', { name: 'Aktualny plan' })).toHaveCount(1);
    await prices.locator('[data-close]').click();
    await expect(prices).toHaveCount(0);
  });
}
