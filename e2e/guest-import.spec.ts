import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { boardViewport, clearBoard, openBoard, pressAndExpectCount, readCloudProjects } from './cloud-board';

const sources = [
  { domain: 'rondopedia.com', library: 'rondo', prefix: 'R' },
  { domain: 'throwinpedia.com', library: 'throwin', prefix: 'A' },
] as const;
const profiles = ['fresh guest', 'guest with two steps', 'free'] as const;
const user = 'dev-free-user';

async function setup(page: Page, free: boolean) {
  await page.addInitScript(
    ({ free, user }) => {
      localStorage.setItem('tmc-language', 'pl');
      localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
      localStorage.setItem(
        'tmc-ui-settings',
        JSON.stringify({
          state: { tutorialCompleted: true, clubWelcomeSeen: true },
          version: 0,
        }),
      );
      localStorage.setItem('tmc-exercise-guide-seen', '1');
      // Without Supabase, contentClient needs devCloud even for anonymous reads.
      // Only Free gets an authenticated session (fixtures.devLogin is DEV-only in the UI).
      localStorage.setItem('tmc-studio-dev-cloud-user', free ? user : 'guest-content');
      if (free && !localStorage.getItem('tmc-auth')) {
        localStorage.setItem(
          'tmc-auth',
          JSON.stringify({
            state: {
              isInitialized: true,
              isMockUser: true,
              isAuthenticated: true,
              isPro: false,
              isTeam: false,
              user: {
                id: user,
                email: 'dev-free@tmcstudio.test',
                full_name: 'Test Free User',
                subscription_tier: 'free',
              },
            },
            version: 0,
          }),
        );
      }
    },
    { free, user },
  );
}

async function localDocument(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board') ?? 'null'));
}

async function guestWork(page: Page) {
  await openBoard(page);
  await page.waitForLoadState('load');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await page.keyboard.press('n');
  await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
  await pressAndExpectCount(page, 'b', 2);
  // No manual save. Wait for the guest's local recovery copy before leaving the tab.
  await expect
    .poll(async () =>
      (await localDocument(page))?.steps.map((step: { elements: unknown[] }) => step.elements.length),
    )
    .toEqual([1, 2]);
  return localDocument(page);
}

async function serveDrill(page: Page, library: string, code: string, premium: boolean) {
  const tables: Record<string, unknown[]> = {
    drills: [
      {
        id: 'g1',
        library,
        code,
        access: premium ? 'premium' : 'free',
        main_goal: 'possession',
        extra_goals: [],
        rondo_details: library === 'rondo' ? { format: '4v2', players: 6 } : null,
        throwin_details: library === 'throwin' ? { players_in_action: 3, solution_type: 'long' } : null,
      },
    ],
    drill_translations: [{ locale: 'pl', title: 'G1', summary: code }],
    // RLS hides the Premium content row from both guests and Free.
    drill_contents: premium ? [] : [{ description: 'G1' }],
  };
  await page.route('http://127.0.0.1:54321/rest/v1/**', (route) => {
    const url = new URL(route.request().url());
    const table = url.pathname.split('/').pop()!;
    if (table === 'drills') expect(url.searchParams.get('code')).toBe('eq.' + code);
    return route.fulfill({ json: tables[table] ?? [] });
  });
}

async function dismissLimit(page: Page) {
  const limit = page.getByRole('heading', { name: 'Osiągnięto limit trybu Guest' });
  await expect(limit).toBeVisible();
  await expect(page.getByText('1 / 1', { exact: true })).toBeVisible();
  // The modal's X has no accessible name.
  await limit.locator('../..').getByRole('button').first().click();
  await expect(limit).toBeHidden();
}

for (const { domain, library, prefix } of sources) {
  for (const profile of profiles) {
    for (const access of ['free', 'premium']) {
      test(`${domain} · ${profile} · ${access}`, async ({ page }) => {
        const signedIn = profile === 'free';
        const premium = access === 'premium';
        const code = prefix + (premium ? '-002' : '-001');
        await setup(page, signedIn);
        await serveDrill(page, library, code, premium);
        // Each case has a fresh Playwright context. Keep the first guest visit on the import URL.
        if (profile === 'guest with two steps') await guestWork(page);
        const state = await page.context().storageState();
        const raw = state.origins
          .flatMap((origin) => origin.localStorage)
          .find((entry) => entry.name === 'tmc-studio-board');
        const before = JSON.parse(raw?.value ?? 'null');
        await page.goto(`/import/drill/${code.toLowerCase()}?lang=pl&utm_source=${domain}`);
        await expect(page).toHaveURL(/\/board$/);
        const limit = page.getByRole('heading', { name: 'Osiągnięto limit trybu Guest' });
        const exercise = page.getByLabel('Treść ćwiczenia');
        const freshImport = !premium && profile === 'fresh guest';
        let imported = false;
        if (premium) {
          await expect(
            page.getByText('To ćwiczenie Premium. Zaloguj się w TMC Studio kontem, które ma dostęp.'),
          ).toBeVisible();
        } else if (signedIn) {
          await expect(exercise).toHaveValue(code + '\n\nG1');
          await expect
            .poll(async () => (await readCloudProjects(page, user)).map((p) => p.name))
            .toEqual([code + ' G1']);
          const saved = await readCloudProjects(page, user);
          const local = await localDocument(page);
          expect(local).toEqual(before);
          await page.reload();
          await expect(boardViewport(page)).toBeVisible();
          expect(await localDocument(page)).toEqual(local);
          expect(await readCloudProjects(page, user)).toEqual(saved);
          if (!(await exercise.isVisible())) {
            await page.getByTitle('Otwórz projekty').click();
            await page.getByTestId('library-type-exercise').click();
            await page
              .getByText(code + ' G1', { exact: true })
              .first()
              .click();
          }
          await expect(exercise).toHaveValue(code + '\n\nG1');
          return;
        } else {
          await expect(limit.or(exercise)).toBeVisible();
          imported = await exercise.isVisible();
          if (freshImport && imported) await expect(exercise).toHaveValue(code + '\n\nG1');
          else await dismissLimit(page);
        }
        if (!imported) {
          expect(await localDocument(page)).toEqual(before);
          await page.reload();
          await expect(boardViewport(page)).toHaveAttribute('data-step-count', before ? '2' : '1');
          expect(await localDocument(page)).toEqual(before);
          expect(await readCloudProjects(page, signedIn ? user : 'guest-content')).toEqual([]);
        }
        if (freshImport) {
          // G1: only the confirmed 1/1 outcome is expected to fail, never the data checks above.
          test.fail(true, 'G1: demo counts as 1/1 on a fresh guest board');
          expect(imported, 'Fresh guest should see the imported exercise instead of 1/1').toBe(true);
        }
      });
    }
  }
}

// Control: navigate away before the 2 s local autosave, with and without a drill.
for (const source of [...sources, null]) {
  for (const premium of source ? [false, true] : [false]) {
    const name = source ? source.domain + (premium ? ' Premium' : ' free') : 'reload only';
    test(`unsaved edit on step 2 · ${name}`, async ({ page }) => {
      await setup(page, false);
      const code = source ? source.prefix + (premium ? '-002' : '-001') : '';
      if (source) await serveDrill(page, source.library, code, premium);
      const before = await guestWork(page);
      await pressAndExpectCount(page, 'p', 3);
      await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
      expect(await localDocument(page)).toEqual(before);
      if (source) {
        await page.goto(`/import/drill/${code.toLowerCase()}?lang=pl&utm_source=${source.domain}`);
        await expect(page).toHaveURL(/\/board$/);
        if (premium) await expect(page.getByText(/^To ćwiczenie Premium\./)).toBeVisible();
        else await dismissLimit(page);
      } else {
        await page.reload();
      }
      await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
      const after = await localDocument(page);
      expect(after.steps[0]).toEqual(before.steps[0]);
      expect(after.steps[1].elements.slice(0, 2)).toEqual(before.steps[1].elements);
      await page.reload();
      await expect(boardViewport(page)).toHaveAttribute('data-step-count', '2');
      expect(await localDocument(page)).toEqual(after);
      await page.keyboard.press('ArrowRight');
      await expect(boardViewport(page)).toHaveAttribute('data-step-index', '1');
      await expect(boardViewport(page)).toHaveAttribute(
        'data-element-count',
        String(after.steps[1].elements.length),
      );
      expect([2, 3]).toContain(after.steps[1].elements.length);
      test.fail(true, 'G1: leaving before autosave loses the last player on step 2');
      expect(after.steps[1].elements).toHaveLength(3);
    });
  }
}
