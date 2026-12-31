/**
 * E2E: from the home page to the file and to the payment.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, useCloudUser } from './cloud-board';

async function visitor(page: Page, language = 'pl') {
  await page.addInitScript((language) => {
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', language);
    if (!localStorage.getItem('tmc-ui-settings')) {
      localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
    }
  }, language);
}

const stored = (page: Page) => page.evaluate(() => localStorage.getItem('tmc-studio-board'));
const limit = (page: Page) => page.getByRole('dialog', { name: 'Masz już akcję na tablicy' });

for (const [save, pressed] of [['film2d', 'flat'], ['film25', 'tilted']] as const) {
  test(`"save video" on the home page opens saving with ${save} chosen`, async ({ page }) => {
    await visitor(page);
    await page.goto(`/import/demo/500-300?lang=pl&save=${save}`);
    await expect(page.getByTestId('show')).toHaveAttribute('data-sheet', 'export');
    await expect(page).toHaveURL(/\/board$/);
    await expect(page.getByTestId('show-do-save')).toContainText(pressed === 'flat' ? 'Dalej: darmowe konto' : 'Dalej: Pro za 29 zł');
  });
}

for (const width of [390, 844]) {
  test(`saving the demo keeps everything on a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 390 });
    await visitor(page);
    await page.goto('/import/demo/500-300?lang=pl&save=film25');
    await expect(page.getByTestId('show')).toHaveAttribute('data-sheet', 'export');
    const outside = await page.locator('.tmc-share-body *').evaluateAll((nodes, width) =>
      nodes.filter((node) => node.getBoundingClientRect().right > width + 1).length, width);
    expect(outside).toBe(0);
  });
}

test('the untouched demo does not take the guest place, also after a reload', async ({ page }) => {
  await visitor(page);
  await page.goto('/import/demo/500-300?lang=pl');
  await expect.poll(() => stored(page)).not.toBeNull();
  await page.reload();
  await expect(boardViewport(page)).toBeVisible();
  await page.goto('/import/demo/450-420?lang=pl');
  await expect.poll(async () => JSON.parse((await stored(page))!).steps.length).toBe(9);
  await expect(limit(page)).toHaveCount(0);
});

test('a guest never loses their own board without saying yes', async ({ page }) => {
  await visitor(page);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await expect.poll(() => stored(page)).not.toBeNull();
  const before = await stored(page);

  await page.goto('/import/demo/450-420?lang=pl&save=film2d');
  await expect(limit(page)).toBeVisible();
  await expect(limit(page).getByRole('button', { name: 'Załóż darmowe konto i zachowaj obie' })).toBeVisible();

  const question = page.getByRole('alertdialog', { name: 'Zastąpić obecną grafikę?' });
  await limit(page).getByRole('button', { name: 'Zastąp ją nową' }).click();
  await question.getByRole('button', { name: 'Anuluj' }).click();
  expect(await stored(page)).toBe(before);

  await limit(page).getByRole('button', { name: 'Zastąp ją nową' }).click();
  await question.getByRole('button', { name: 'Zastąp', exact: true }).click();
  // Replaced, and what was asked for on the home page follows.
  await expect(page.getByTestId('show')).toHaveAttribute('data-sheet', 'export');
  expect(JSON.parse((await stored(page))!).steps).toHaveLength(9);
});

test('a link to buy opens one window with the chosen plan', async ({ page }) => {
  await visitor(page);
  await page.goto('/board?upgrade=pro');
  const window = page.getByTestId('plan-window');
  await expect(window.getByRole('heading', { name: 'TMC Studio Pro' })).toBeVisible();
  await expect(window.getByRole('button', { name: /29 zł/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(window.getByRole('button', { name: 'Kontynuuj z Google' })).toBeVisible();
  await expect(window.getByRole('textbox')).toBeVisible();
  await expect(window).toContainText('Rezygnujesz w każdej chwili. Pro działa do końca opłaconego okresu.');
  await window.getByRole('button', { name: 'Porównaj plany' }).click();
  await expect(page.getByRole('dialog', { name: 'Wybierz, jak chcesz używać TMC Studio' })).toBeVisible();
});

test('signed in with a chosen plan, the payment starts once', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-sale-once', 'free');
  await page.addInitScript(() => {
    if (sessionStorage.getItem('tmc-e2e-intent')) return;
    sessionStorage.setItem('tmc-e2e-intent', '1');
    localStorage.setItem('tmc-plan-intent', JSON.stringify({ plan: 'pro', cycle: 'yearly', at: Date.now() }));
  });
  const asked: string[] = [];
  await page.route('**/.netlify/functions/create-checkout', async (route) => {
    asked.push(route.request().postDataJSON().priceId);
    await route.fulfill({ json: { url: '/board?checkout=cancelled' } });
  });
  // The way back from Stripe is a page load of its own: reloading during it would be aborted.
  const back = page.waitForEvent('framenavigated', (frame) => frame.url().endsWith('checkout=cancelled'));
  await page.goto('/board');
  await expect.poll(() => asked).toEqual(['price_1U3JblANogcZdSR3PsBkwsqJ']);
  await back;
  await expect(boardViewport(page)).toBeVisible();
  await page.reload();
  await expect(boardViewport(page)).toBeVisible();
  expect(asked).toHaveLength(1);
});

test('signed in, a link to buy shows the plan with a button to the payment', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-sale-link', 'free');
  await page.goto('/board?upgrade=team&cycle=yearly');
  const window = page.getByTestId('plan-window');
  await expect(window.getByRole('button', { name: 'Przejdź do płatności' })).toBeVisible();
  await expect(window.getByRole('textbox')).toHaveCount(0);
});

for (const plan of ['guest', 'free'] as const) {
  test(`${plan}: the tenth step is added, the eleventh is not`, async ({ page }) => {
    if (plan === 'free') await useCloudUser(page, 'dev-e2e-sale-steps', 'free');
    else await visitor(page);
    await openBoard(page);
    await clearBoard(page);
    await pressAndExpectCount(page, 'p', 1);
    await page.keyboard.press('Escape');
    for (let count = 2; count <= 10; count++) {
      await page.keyboard.press('n');
      await expect(boardViewport(page)).toHaveAttribute('data-step-count', String(count));
    }
    const refused = () => (plan === 'guest' ? page.getByTestId('plan-window') : page.getByRole('dialog', { name: 'Osiągnięto limit planu Free' }));
    // The keyboard and the button on the motion bar.
    for (const add of [() => page.keyboard.press('n'), () => page.getByTestId('motion-add').click()]) {
      await add();
      await expect(refused()).toBeVisible();
    // The word must fit any number: not "10 kroki".
    if (plan === 'free') await expect(refused()).toContainText('Utworzone kroki: 10.');
      await expect(boardViewport(page)).toHaveAttribute('data-step-count', '10');
      await page.keyboard.press('Escape');
      await expect(refused()).toHaveCount(0);
    }
  });
}
