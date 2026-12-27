import { expect, test, type Page, type Route } from "@playwright/test";

/**
 * "Otwórz w TMC Studio" from Rondopedia / Throwinpedia (C5-6).
 * The build has no Supabase env, so the dev test login reads content from the local
 * Supabase address; these tests answer those PostgREST requests.
 */
const USER = "dev-content-import";

type Tables = Record<string, unknown[]>;

async function serveContent(page: Page, tables: Tables) {
  await page.route("http://127.0.0.1:54321/rest/v1/**", async (route: Route) => {
    const url = new URL(route.request().url());
    const table = url.pathname.split("/").pop() ?? "";
    const rows = tables[table] ?? [];
    const wantsObject = (route.request().headers()["accept"] ?? "").includes("vnd.pgrst.object");
    if (!wantsObject) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rows) });
      return;
    }
    if (rows.length !== 1) {
      await route.fulfill({
        status: 406,
        contentType: "application/json",
        body: JSON.stringify({ code: "PGRST116", details: `The result contains ${rows.length} rows`, hint: null, message: "JSON object requested, multiple (or no) rows returned" }),
      });
      return;
    }
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(rows[0]) });
  });
}

const drill = {
  id: "11111111-1111-4111-8111-111111111111",
  code: "R-001",
  library: "rondo",
  access: "free",
  main_goal: "possession",
  extra_goals: [],
  rondo_details: { format: "4v2", rondo_type: "positional", players: 6, work_min: 2, rest_min: 1, sets: 4 },
  throwin_details: null,
};

const free: Tables = {
  drills: [drill],
  drill_translations: [{ locale: "pl", title: "Dziadek 4v2", summary: "Czterech na bokach, dwóch w środku.", area: "10×10 m", equipment: "1 piłka, 4 pachołki" }],
  drill_contents: [{
    description: "Czterech utrzymuje piłkę, dwóch odbiera.",
    setup: null,
    coaching_points: ["Otwarta postawa"],
    easier: ["Pole 12×12 m"],
    harder: ["Dwa kontakty"],
    variants: [],
  }],
  drill_assets: [{ board_document: null }],
  dictionary_terms: [
    { list: "rondo_goal", code: "possession", label_pl: "Utrzymanie piłki", label_en: "Keeping possession", label_es: "Conservación" },
    { list: "rondo_type", code: "positional", label_pl: "Pozycyjne", label_en: "Positional", label_es: "Posicional" },
  ],
};

test.describe("Open a drill from the content sites in TMC Studio", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((user) => {
      if (sessionStorage.getItem("tmc-content-import-initialized") === "1") return;
      sessionStorage.setItem("tmc-content-import-initialized", "1");
      localStorage.clear();
      localStorage.setItem("tmc-cookie-consent", JSON.stringify({ analytics: false, ts: "e2e" }));
      localStorage.setItem("tmc-language", "pl");
      localStorage.setItem("tmc-studio-dev-cloud-user", user);
      localStorage.setItem("tmc-auth", JSON.stringify({
        state: {
          isInitialized: true, isMockUser: true, isAuthenticated: true, isPro: false, isTeam: false,
          user: { id: user, email: "import@tmcstudio.test", full_name: "Import Coach", subscription_tier: "free" },
        },
        version: 0,
      }));
      localStorage.setItem("tmc-ui-settings", JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
    }, USER);
  });

  test("a free rondo opens as an exercise project with its coaching fields", async ({ page }) => {
    await serveContent(page, free);
    await page.goto("/import/drill/r-001?lang=pl&utm_source=rondopedia");

    await expect(page).toHaveURL(/\/board$/);
    await expect(page.getByLabel("Liczba zawodników")).toHaveValue("4v2 (zawodnicy: 6)");
    await expect(page.getByRole("heading", { name: "Stwórz kompletne ćwiczenie" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Rysuj na tablicy" })).toHaveCount(1);
    await expect(page.getByLabel("Kategoria / faza")).toHaveValue("Pozycyjne");
    await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
    await expect(page.getByLabel("Treść ćwiczenia")).toHaveValue(/Czterech utrzymuje piłkę/);
    await expect(page.getByLabel("Kluczowe wskazówki")).toHaveValue("• Otwarta postawa");
    await expect(page.getByLabel("Czas łącznie (min)")).toHaveValue("11");

    await expect.poll(async () => page.evaluate((user) => {
      const projects = JSON.parse(localStorage.getItem(`tmc-studio-dev-cloud-projects-${user}`) ?? "[]");
      return projects.map((project: { name: string; document: { projectType?: string } }) => `${project.name}|${project.document.projectType}`);
    }, USER)).toContain("R-001 Dziadek 4v2|exercise");

  });

  test("a coach can go back to the drill page on Rondopedia", async ({ page }) => {
    await serveContent(page, free);
    await page.goto("/import/drill/r-001?lang=pl&utm_source=rondopedia.com", { referer: "https://rondopedia.com/pl/rondo/r-001/" });

    await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
    const back = page.getByRole("link", { name: "Powrót na stronę Rondopedia" });
    await expect(back).toHaveAttribute("href", "https://rondopedia.com/pl/rondo/r-001/");

    await page.goto("/board");
    await expect(page.getByTestId("content-site-return").first()).toHaveAttribute("href", "https://rondopedia.com/pl/rondo/r-001/");
  });

  test("\"Edit in TMC Studio\" leads back to its drill page when the site sends only its origin", async ({ page }) => {
    await serveContent(page, free);
    await page.goto("/import/drill/r-001?lang=pl&utm_source=rondopedia.com&from=%2Fpl%2Fronda%2Fdziadek%2F", { referer: "https://rondopedia.com/" });

    await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
    await expect(page.getByTestId("content-site-return").first()).toHaveAttribute("href", "https://rondopedia.com/pl/ronda/dziadek/");
  });

  for (const withDiagram of [false, true]) {
    test(`the exercise editor fits a 390 px phone without sideways scrolling (${withDiagram ? "diagram" : "empty"})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await serveContent(page, withDiagram ? {
        ...free,
        drill_assets: [{ board_document: {
          version: "1.0", name: "Rondo", pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
          playerOrientationSettings: { enabled: true, showArms: true, showVision: true, zoomThreshold: 40 },
          steps: [{ id: "setup", elements: [
            { id: "p", type: "player", team: "home", position: { x: 500, y: 300 }, number: 7, orientation: 90 },
          ] }],
        } }],
      } : free);
      await page.goto("/import/drill/r-001?lang=pl&utm_source=rondopedia.com");

      if (withDiagram) {
        const board = page.getByTestId("board-viewport");
        await expect(board).toHaveAttribute("data-element-count", "1");
        await expect(board.locator("canvas").first()).toBeVisible();
        // An upright phone keeps the way back in the menu.
        await page.getByTestId("phone-menu").click();
        await expect(page.getByTestId("phone-menu-back")).toBeVisible();
        await page.getByTestId("phone-menu-close").click();
        await page.getByRole("button", { name: "Zakończ edycję grafiki" }).click();
      }
      await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
      await expect(page.getByTestId("content-site-return")).toBeVisible();
      // Two bare "←" next to each other were ambiguous on a phone: the site keeps its name.
      await expect(page.getByTestId("content-site-return")).toContainText("Rondopedia", { useInnerText: true });
      await expect(page.getByText("Szybki start", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Rysuj na tablicy" })).toHaveCount(1);
      if (withDiagram) {
        await expect(page.getByTestId("exercise-graphic-picker")).toHaveCount(0);
        const image = page.locator("[data-exercise-preview] img");
        await expect(image).toBeVisible();
        const svg = decodeURIComponent(await image.getAttribute("src") ?? "");
        expect(svg).toContain('viewBox="360 160 280 280"');
        expect(svg).toContain('fill-opacity=".28"');
      }
      const header = await page.locator("header").first().evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(header).toBeLessThanOrEqual(0);
      const overflow = await page.evaluate(() => {
        const wide = [...document.querySelectorAll<HTMLElement>("main, main *")]
          .filter((element) => element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflowX !== "hidden"
            && element.clientWidth > 0)
          .map((element) => `${element.tagName.toLowerCase()}.${element.className}`.slice(0, 120));
        const outside = [...document.querySelectorAll<HTMLElement>("main button, main h1, main img, main svg, main canvas")]
          .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
          .map((element) => `${element.tagName.toLowerCase()} ${element.textContent?.trim().slice(0, 40) ?? ""}`);
        return { page: document.documentElement.scrollWidth - window.innerWidth, wide, outside };
      });
      expect(overflow).toEqual({ page: 0, wide: [], outside: [] });
    });
  }

  test("a Premium rondo without access does not create a project", async ({ page }) => {
    await serveContent(page, {
      ...free,
      drills: [{ ...drill, access: "premium" }],
      drill_contents: [],
      drill_assets: [],
    });
    await page.goto("/import/drill/r-001?lang=pl");

    await expect(page.getByRole("heading", { name: "To ćwiczenie jest w Rondopedia Premium" })).toBeVisible();
    await expect(page.getByText("Zaloguj się kontem z dostępem")).toBeVisible();
    await expect(page.getByRole("link", { name: "Zobacz Premium" })).toHaveAttribute("href", "https://rondopedia.com/pl/premium/");
    await expect(page.getByRole("dialog", { name: "Zaloguj się" })).toHaveCount(0);
    await expect(page).toHaveURL(/\/board$/);
    const names = await page.evaluate((user) => {
      const projects = JSON.parse(localStorage.getItem(`tmc-studio-dev-cloud-projects-${user}`) ?? "[]");
      return projects.map((project: { name: string }) => project.name);
    }, USER);
    expect(names).not.toContain("R-001 Dziadek 4v2");
  });

  test("a saved training plan opens as a session with its drills", async ({ page }) => {
    await serveContent(page, {
      ...free,
      training_plans: [{
        id: "22222222-2222-4222-8222-222222222222", name: "Wtorek U12", plan_date: "2026-12-15", goal: "possession",
        notes: "Boisko B", library: "rondo",
        training_plan_items: [
          { position: 1, minutes: 12, notes: "Dwa kontakty", custom_title: null, drill_id: drill.id },
          { position: 2, minutes: 20, notes: null, custom_title: "Gra 7v7", drill_id: null },
        ],
      }],
      drills: [{ id: drill.id, code: "R-001", drill_translations: [{ locale: "pl", title: "Dziadek 4v2" }], drill_assets: null }],
    });
    await page.goto("/import/plan/22222222-2222-4222-8222-222222222222?lang=pl");

    await expect(page).toHaveURL(/\/board$/);
    const rows = page.getByTestId("plan-sheet").getByTestId("plan-row");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("R-001 Dziadek 4v2");
    await expect(rows.nth(1)).toContainText("Gra 7v7");
    await expect.poll(async () => page.evaluate((user) => {
      const projects = JSON.parse(localStorage.getItem(`tmc-studio-dev-cloud-projects-${user}`) ?? "[]");
      return projects
        .filter((project: { document: { projectType?: string } }) => project.document.projectType === "session")
        .map((project: { name: string; document: { sessionPlanDetails?: { exercises: unknown[] } } }) =>
          `${project.name}|${project.document.sessionPlanDetails?.exercises.length}`);
    }, USER)).toContain("Wtorek U12|2");
  });
});

test("a guest opening a training plan is asked to sign in", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("tmc-cookie-consent", JSON.stringify({ analytics: false, ts: "e2e" }));
    localStorage.setItem("tmc-language", "pl");
    localStorage.setItem("tmc-ui-settings", JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
  await page.goto("/import/plan/22222222-2222-4222-8222-222222222222?lang=pl");
  await expect(page.getByText("Zaloguj się w TMC Studio tym samym kontem, żeby otworzyć plan treningu.")).toBeVisible();
  await expect(page).toHaveURL(/\/board$/);
  expect(await page.evaluate(() => localStorage.getItem("tmc-content-import"))).toContain("22222222-2222-4222-8222-222222222222");
});

test("a guest opening a Premium throw-in sees the library and can resume after sign-in", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("tmc-studio-dev-cloud-user", "guest-content");
    localStorage.setItem("tmc-cookie-consent", JSON.stringify({ analytics: false, ts: "e2e" }));
    localStorage.setItem("tmc-language", "pl");
    localStorage.setItem("tmc-ui-settings", JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
  await serveContent(page, {
    drills: [{ ...drill, code: "A-001", library: "throwin", access: "premium", rondo_details: null }],
    drill_translations: free.drill_translations,
  });
  await page.goto("/import/drill/a-001?lang=pl");
  await expect(page.getByRole("heading", { name: "To ćwiczenie jest w Throwinpedia Premium" })).toBeVisible();
  await expect(page.getByText("Zaloguj się kontem z dostępem")).toBeVisible();
  await expect(page.getByRole("link", { name: "Zobacz Premium" })).toHaveAttribute("href", "https://throwinpedia.com/pl/premium/");
  expect(await page.evaluate(() => localStorage.getItem("tmc-content-import"))).toContain("A-001");
});

test("a guest's imported drill does not bring back the guide after a reload (CX-1)", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("tmc-content-import-initialized") === "1") return;
    sessionStorage.setItem("tmc-content-import-initialized", "1");
    localStorage.clear();
    localStorage.setItem("tmc-studio-dev-cloud-user", "guest-content");
    localStorage.setItem("tmc-cookie-consent", JSON.stringify({ analytics: false, ts: "e2e" }));
    localStorage.setItem("tmc-language", "pl");
    localStorage.setItem("tmc-ui-settings", JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true }, version: 0 }));
  });
  await serveContent(page, free);
  await page.goto("/import/drill/r-001?lang=pl&utm_source=rondopedia");
  await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
  // Guests keep their work in the local recovery copy; wait for it before reloading.
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem("tmc-studio-board") ?? "null")?.projectType)).toBe("exercise");

  await page.reload();
  await expect(page.getByLabel("Cel treningowy")).toHaveValue("Utrzymanie piłki");
  const guide = page.getByRole("heading", { name: "Stwórz kompletne ćwiczenie" });
  await expect(page.getByText("Szybki start", { exact: true })).toHaveCount(0);
  await expect(guide).toHaveCount(0);
  await page.getByRole("button", { name: "Szybki przewodnik" }).click();
  await expect(guide).toBeVisible();
});
