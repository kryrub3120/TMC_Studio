import { expect, test } from "@playwright/test";
import { stat } from "node:fs/promises";

// The headless shell has no PDF viewer, which "Print" needs.
test.use({ channel: 'chromium' });

test.describe("Coaching library workflow", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("tmc-cookie-consent", JSON.stringify({ analytics: false, ts: "e2e" }));
      localStorage.setItem("tmc-language", "pl");
      localStorage.setItem("tmc-studio-dev-cloud-user", "dev-library-workflow-v2");
      if (sessionStorage.getItem("tmc-library-test-initialized") !== "1") {
        localStorage.removeItem("tmc-studio-dev-cloud-projects-dev-library-workflow-v2");
        localStorage.removeItem("tmc-studio-dev-cloud-folders-dev-library-workflow-v2");
        localStorage.removeItem("tmc-studio-board");
        sessionStorage.setItem("tmc-library-test-initialized", "1");
      }
      localStorage.setItem(
        "tmc-auth",
        JSON.stringify({
          state: {
            isInitialized: true,
            isMockUser: true,
            isAuthenticated: true,
            isPro: true,
            isTeam: false,
            user: {
              id: "dev-library-workflow-v2",
              email: "library@tmcstudio.test",
              full_name: "Library Coach",
              subscription_tier: "pro",
            },
          },
          version: 0,
        }),
      );
      localStorage.setItem(
        "tmc-ui-settings",
        JSON.stringify({
          state: { tutorialCompleted: true, clubWelcomeSeen: true },
          version: 0,
        }),
      );
      localStorage.setItem("tmc-exercise-guide-seen", "1");
      localStorage.setItem("tmc-session-guide-seen", "1");
    });
    await page.goto("/board");
    await page.waitForLoadState("networkidle");
  });

  test("opens dedicated exercise and session editors and persists a complete plan", async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const openLibrary = async () => {
      const workspaceButton = page.getByRole("button", { name: "Biblioteka" });
      if (await workspaceButton.isVisible().catch(() => false)) await workspaceButton.click();
      else await page.locator('[data-tour="projects"] button').first().click();
      await expect(page.locator('[data-tour="projects-panel"]')).toBeVisible();
      // On the board the strip opens first; this test walks through the full library.
      const expand = page.getByTestId("library-expand");
      if (await expand.isVisible()) await expand.click();
    };

    await openLibrary();
    await page.getByTestId("library-tutorial-open").click();
    const libraryGuide = page.getByTestId("library-tutorial");
    await expect(libraryGuide).toContainText("Narysuj grafikę");
    await libraryGuide.getByRole("button", { name: "Dalej" }).click();
    await expect(libraryGuide).toContainText("Zbuduj ćwiczenie");
    await libraryGuide.getByRole("button", { name: "Dalej" }).click();
    await expect(libraryGuide).toContainText("Ułóż sesję");
    await libraryGuide.getByRole("button", { name: "Gotowe" }).click();

    await page.getByTestId("create-graphic-project").click();
    await expect(page.locator('[data-tour="projects-panel"]')).toBeHidden();
    await page.keyboard.press("b");
    await page.waitForTimeout(2300);

    await openLibrary();
    await expect(page.getByTestId("recent-projects")).toBeVisible();
    await page.getByTestId("library-type-exercise").click();
    await page.getByTestId("create-exercise-project").click();
    await expect(page.locator('[data-tour="projects-panel"]')).toBeHidden();
    await expect(page.getByTestId("exercise-workspace")).toBeVisible();
    await page.getByRole("button", { name: "Szybki przewodnik" }).click();
    await expect(page.getByRole("heading", { name: "Stwórz kompletne ćwiczenie" })).toBeVisible();
    await page.getByRole("button", { name: "Zaczynamy" }).click();

    await expect(page.getByTestId("exercise-graphic-picker")).toBeVisible();
    await expect(page.getByTestId("exercise-graphic-option").first()).toHaveAttribute("aria-pressed", "true");

    const copiedElementTypes = await page.evaluate(() => {
      const document = JSON.parse(localStorage.getItem("tmc-studio-board") ?? "{}");
      return document.steps?.[0]?.elements?.map((element: { type: string }) => element.type) ?? [];
    });
    expect(copiedElementTypes).toContain("ball");

    await page.getByLabel("Czas łącznie (min)").fill("20");
    await page.getByLabel("Serie").fill("2");
    await page.getByLabel("Praca (min)").fill("7");
    await page.getByLabel("Przerwa (min)").fill("1");
    await expect(page.getByText("2 × 7 min + 1 min · 15 min", { exact: true })).toBeVisible();
    await page.getByLabel("Liczba zawodników").fill("8 + 2 neutralnych");
    await page.getByLabel("Kategoria / faza").fill("Gra pozycyjna");
    await page.getByLabel("Cel treningowy").fill("Skanowanie i zmiana centrum gry");
    await page.getByLabel("Treść ćwiczenia").fill("Gra 4v4 z dwoma neutralnymi. Punkt po zmianie strony.");
    await page.getByLabel("Organizacja").fill("Pole 30x25 m, dwa zespoły po czterech.");
    await page.getByLabel("Kluczowe wskazówki").fill("Skanowanie przed przyjęciem.");
    await page.getByLabel("Progresja / regresja").fill("Maksymalnie dwa kontakty.");
    await page.getByLabel("Sprzęt").fill("8 stożków, piłki, znaczniki.");
    const exerciseName = page.getByLabel("Nazwa ćwiczenia").first();
    await exerciseName.fill("Pressing 4v4");
    await exerciseName.press("Enter");
    await expect(page.getByRole("button", { name: "Pobierz PDF" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Drukuj" })).toBeVisible();

    await page.evaluate(() => {
      // "Print" prints the PDF from a hidden frame, not the page.
      Object.defineProperty(HTMLIFrameElement.prototype, "contentWindow", {
        configurable: true,
        get: () => ({ focus() {}, print() { document.documentElement.dataset.exercisePrintCalled = "true"; } }),
      });
    });
    await page.getByRole("button", { name: "Drukuj" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-exercise-print-called", "true");

    const exerciseDownloadPromise = page.waitForEvent("download", {
      timeout: 30_000,
    });
    await page.getByRole("button", { name: "Pobierz PDF" }).click();
    const exerciseDownload = await exerciseDownloadPromise;
    expect(exerciseDownload.suggestedFilename()).toBe("Pressing-4v4.pdf");
    const exercisePdfPath = testInfo.outputPath("exercise.pdf");
    await exerciseDownload.saveAs(exercisePdfPath);
    expect((await stat(exercisePdfPath)).size).toBeGreaterThan(10_000);
    const firstExerciseId = await page.getByTestId("exercise-workspace").getAttribute("data-project-id");

    await openLibrary();
    await page.getByTestId("library-type-exercise").click();
    await page.getByTestId("create-exercise-project").click();
    await expect(page.locator('[data-tour="projects-panel"]')).toBeHidden();
    await expect(page.getByTestId("exercise-workspace")).toBeVisible();
    await expect(page.getByTestId("exercise-workspace")).not.toHaveAttribute("data-project-id", firstExerciseId ?? "");
    await page.getByLabel("Czas łącznie (min)").fill("10");

    await openLibrary();
    await page.getByTestId("library-type-session").click();
    await page.getByTestId("create-session-project").click();
    await page.getByTestId("new-plan-create").click();
    await expect(page.locator('[data-tour="projects-panel"]')).toBeHidden();
    // A new plan opens in place of the pitch, with its bar under it.
    const sheet = page.getByTestId("plan-sheet");
    await expect(sheet).toBeVisible();
    await expect(page.getByRole("button", { name: "Pobierz PDF" })).toBeVisible();
    await page.getByTestId("plan-head").click();
    const popover = page.getByTestId("coaching-popover");
    const sessionName = popover.getByTestId("plan-name");
    await expect(sessionName).toHaveValue("Trening");
    // A date typed in the name sets the day and leaves the name.
    await sessionName.fill("MD +2 — wysoki pressing 12.08.2026");
    await sessionName.press("Enter");
    await expect(popover.getByTestId("plan-day")).toContainText("12 sierpnia 2026");
    await expect(sessionName).toHaveValue("MD +2 — wysoki pressing");
    await popover.getByLabel("Dzień mikrocyklu").fill("MD +2");
    await popover.getByLabel("Miejsce").fill("Siechnice");
    await popover.getByLabel("Godzina").fill("10:00");
    await popover.getByRole("button", { name: "Zamknij" }).click();

    await page.getByTestId("plan-add").click();
    const panel = page.getByTestId("coaching-panel");
    await panel.getByTestId("plan-source").first().click();
    await panel.getByTestId("plan-source").nth(1).click();
    await panel.getByRole("button", { name: "Zamknij" }).click();
    await expect(sheet.getByTestId("plan-row")).toHaveCount(2);
    await sheet.getByLabel("Notatka do tego ćwiczenia").first().fill("Rozgrzewka z piłką.");

    await page.getByTestId("coaching-more").click();
    await panel.getByLabel("Inne osoby").fill("MH, MHA, KR");
    await panel.getByLabel("Cele sesji").fill("Obrona wysoka i budowanie gry.");
    await panel.getByLabel("Sprzęt i przygotowanie").fill("Bramki, piłki, GPS.");
    await panel.getByRole("button", { name: "Zamknij" }).click();

    await sheet.locator("summary", { hasText: "Kadra" }).click();
    await sheet.getByRole("button", { name: /Dodaj grupę pozycyjną/ }).click();
    await sheet.getByPlaceholder("Jeden zawodnik w wierszu").fill("Nowak\nKowalski");
    await sheet.locator("summary", { hasText: "Organizacja pracy sztabu" }).click();
    await sheet.getByRole("button", { name: /Dodaj członka sztabu/ }).click();
    await sheet.locator("tbody input").first().fill("KR");
    await expect(page.getByTestId("plan-status")).toHaveAttribute("data-status", "saved", { timeout: 15_000 });

    await page.evaluate(() => {
      // "Print" prints the PDF from a hidden frame, not the page.
      Object.defineProperty(HTMLIFrameElement.prototype, "contentWindow", {
        configurable: true,
        get: () => ({ focus() {}, print() { document.documentElement.dataset.printCalled = "true"; } }),
      });
    });
    await sheet.getByTestId("plan-print").click();
    const printWindow = page.getByTestId("session-pdf");
    await printWindow.getByTestId("pdf-print").click();
    await expect(page.locator("html")).toHaveAttribute("data-print-called", "true");
    await printWindow.getByRole("button", { name: "Zamknij" }).click();

    const downloadPromise = page.waitForEvent("download", { timeout: 30_000 });
    await page.getByTestId("rail-pdf").click();
    await printWindow.getByTestId("pdf-save").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("MD-2-wysoki-pressing, 12.08.2026.pdf");
    const sessionPdfPath = testInfo.outputPath("session.pdf");
    await download.saveAs(sessionPdfPath);
    expect((await stat(sessionPdfPath)).size).toBeGreaterThan(10_000);
    await printWindow.getByRole("button", { name: "Zamknij" }).click();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("heading", { name: "MD +2 — wysoki pressing" })).toBeVisible();
    await expect(sheet).toContainText("Siechnice");
    await expect(sheet.getByTestId("plan-row")).toHaveCount(2);
    await expect(sheet.getByLabel("Notatka do tego ćwiczenia").first()).toHaveValue("Rozgrzewka z piłką.");
    await sheet.locator("summary", { hasText: "Kadra" }).click();
    await expect(sheet.getByPlaceholder("Jeden zawodnik w wierszu")).toHaveValue("Nowak\nKowalski");
    await page.getByTestId("coaching-more").click();
    await expect(panel.getByLabel("Sprzęt i przygotowanie")).toHaveValue("Bramki, piłki, GPS.");
    await panel.getByRole("button", { name: "Zamknij" }).click();

    await page.setViewportSize({ width: 390, height: 844 });
    // A phone has no whole-session sheet: the panel is the screen.
    await expect(page.getByTestId("rail-form-session").getByTestId("plan-row")).toHaveCount(2);
    await expect(sheet).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

    await page.setViewportSize({ width: 1440, height: 900 });
    await openLibrary();
    await page.getByTestId("library-type-all").click();
    await page.getByRole("button", { name: /Nieposegregowane/ }).click();
    const projectCards = page.locator('[data-tour="projects-panel"] main article');
    const beforeBulkDelete = await projectCards.count();
    await projectCards.nth(0).getByRole("button", { name: /Zaznacz / }).click();
    await projectCards.nth(1).getByRole("button", { name: /Zaznacz / }).click();
    await expect(page.getByTestId("bulk-project-actions")).toContainText("Zaznaczono: 2");
    await page.getByRole("button", { name: "Usuń zaznaczone" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Usuń zaznaczone" }).click();
    await expect(projectCards).toHaveCount(beforeBulkDelete - 2);
  });
});
