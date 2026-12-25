import { expect, test } from "@playwright/test";

test.describe("Public routing", () => {
  test("unknown route renders a useful 404 page", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");

    await expect(
      page.getByRole("heading", {
        name: /Page not found|Nie znaleziono strony/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Open the board|Otwórz tablicę/i }),
    ).toHaveAttribute("href", "/board");
  });

  test("/download leads to the board until the desktop app ships", async ({
    page,
  }) => {
    await page.goto("/download");

    await expect(page).toHaveURL(/\/board/);
  });

  test("legacy /app URL keeps checkout query parameters", async ({ page }) => {
    await page.goto("/app?upgrade=team&cycle=yearly");

    await expect(page).toHaveURL(/\/board/);
    await expect(
      page.getByRole("dialog", { name: /choose|wybierz/i }),
    ).toContainText("$290");
  });

  test("localized public routes keep language in internal links", async ({
    page,
  }) => {
    await page.goto("/pl/");

    await expect(
      page.getByRole("heading", { name: /Twoja taktyka/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Cennik" }).first(),
    ).toHaveAttribute("href", "/pl/pricing/");

    await page.goto("/es/pricing/");
    await expect(
      page.getByRole("heading", {
        name: /Elige cómo quieres usar TMC Studio/i,
      }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("formation template opens an editable preset on the board", async ({
    page,
  }) => {
    await page.goto("/templates/4-2-3-1-formation/");
    await expect(
      page.getByRole("heading", { name: /4-2-3-1 formation/i }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Use this formation" }).click();

    await expect(page).toHaveURL(/\/board$/);
    await expect(page.getByTestId("board-viewport")).toHaveAttribute(
      "data-home-player-count",
      "11",
    );
  });
});

test.describe('Legal pages', () => {
  test('privacy policy lists every service that processes user data', async ({ page }) => {
    // Keep in sync with the services the app actually calls (see PR notes).
    const processors = ['Supabase', 'Netlify', 'Stripe', 'Sentry', 'Postmark', 'Google', 'Plausible'];
    for (const lang of ['', '/pl', '/es']) {
      await page.goto(`${lang}/privacy`);
      const list = page.locator('main');
      for (const name of processors) {
        await expect(list.getByRole('listitem').filter({ hasText: name }).first(), `${name} on ${lang || '/'}privacy`).toBeVisible();
      }
    }
  });
});
