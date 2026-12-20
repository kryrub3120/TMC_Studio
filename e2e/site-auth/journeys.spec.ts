import { expect, test, type Page } from "@playwright/test";

const email = "coach@example.org";
const user = { id: "coach", created_at: "2026-01-01T00:00:00Z", email };
const auth = "https://mock.supabase.co/auth/v1/";
const functions = "https://tmcstudio.app/.netlify/functions/";
const plan = { id: "11111111-1111-4111-8111-111111111111", name: "Saturday" };
const body = {
  description: "Free exercise",
  setup: "Setup",
  steps: [],
  roles: [],
  coaching_points: [],
  mistakes: [],
  easier: [],
  harder: [],
  variants: [],
};

test.beforeEach(async ({ page }) => {
  await page.route("https://fonts.googleapis.com/**", (r) => r.abort());
  await page.route(auth + "user", (r) => r.fulfill({ json: user }));
  await page.route(auth + "logout**", (r) => r.fulfill({ status: 204 }));
  await page.route(auth + "token**", (r) => {
    expect(r.request().postDataJSON()).toMatchObject({
      auth_code: "magic",
      code_verifier: expect.any(String),
    });
    return r.fulfill({
      json: {
        access_token: "mock-token",
        refresh_token: "refresh",
        expires_in: 3600,
        token_type: "bearer",
        user,
      },
    });
  });
});

async function login(page: Page, lang: string, destination: string) {
  const otp = page.waitForRequest(auth + "otp**");
  await page.route(auth + "otp**", (r) => r.fulfill({ json: {} }));
  await page.locator("input[type=email]").fill(email);
  await page.locator("form button[type=submit]").click();
  const request = await otp;
  expect(request.postDataJSON()).toMatchObject({
    email,
    data: { locale: lang },
    code_challenge: expect.any(String),
  });
  const callback = new URL(request.url()).searchParams.get("redirect_to");
  expect(callback).toBe(new URL("/auth/callback", destination).href);
  await expect(page.getByRole("status")).toBeVisible();
  await page.goto(callback + "?code=magic");
  await expect(page).toHaveURL(destination);
  await expect(
    page.locator('header a[href$="/account"]:visible').first(),
  ).toBeVisible();
}

for (const lang of ["pl", "en", "es"] as const) {
  const prefix = lang === "en" ? "" : "/" + lang;
  const reject = { pl: "Odrzucam", en: "Reject", es: "Rechazar" }[lang];
  test("store " + lang, async ({ page }) => {
    const root = "http://127.0.0.1:4375" + prefix;
    await page.route("https://mock.supabase.co/rest/v1/**", (r) =>
      r.fulfill({ json: [] }),
    );
    await page.goto(root + "/");
    await expect(page.locator("h1")).toBeVisible();
    await page.getByRole("button", { name: reject, exact: true }).click();
    const about = { pl: "o-mnie", en: "about", es: "sobre-mi" }[lang];
    await page
      .locator('a[href$="/' + about + '/"]:visible')
      .first()
      .click();
    await expect(page.locator("h1")).toContainText(/Krystian/i);
    await page.locator('header a[href*="/login"]:visible').first().click();
    await login(page, lang, root + "/account");
    await expect(page.getByText(email).first()).toBeVisible();
    const docs =
      lang === "pl"
        ? ["regulamin", "prywatnosc", "cookies", "zwroty", "dane-firmy"]
        : ["terms", "privacy", "cookies", "refunds", "company"];
    const titles = new Set<string>();
    for (const doc of docs) {
      await page.goto(
        root + (lang === "pl" ? "/prawne/" : "/legal/") + doc + "/",
      );
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      titles.add(
        await page.locator("article.legal-document h2").first().innerText(),
      );
    }
    expect(titles.size).toBe(5);
    await page.goto(root + "/404.html");
    await expect(page.getByText("404", { exact: true }).first()).toBeVisible();
  });

  for (const library of ["rondo", "throwin"]) {
    test(library + " " + lang, async ({ page }) => {
      const rondo = library === "rondo";
      const root = "http://127.0.0.1:" + (rondo ? 4373 : 4374) + prefix;
      const segment = (
        rondo
          ? { pl: "ronda", en: "rondos", es: "rondos" }
          : { pl: "auty", en: "throw-ins", es: "saques" }
      )[lang];
      const free = root + "/" + segment + "/sample/";
      const locked = root + "/" + segment + "/exclusive/";
      const code = rondo ? "R-001" : "A-001";
      const drill = {
        id: "sample",
        code,
        library,
        access: "free",
        ages: [],
        extraGoals: [],
        zone: rondo ? undefined : "high",
        details: rondo ? {} : { zone: "high" },
        labels: {},
        related: [],
        title: "Exercise " + code,
        slug: "sample",
      };
      for (const url of [free, locked]) {
        const premium = url === locked;
        const slug = premium ? "exclusive" : "sample";
        const data = {
          ...drill,
          id: slug,
          code: premium ? code.replace("001", "999") : code,
          access: premium ? "premium" : "free",
          slugs: { [lang]: slug },
          text: { slug, title: drill.title, summary: "Summary", tags: [] },
          full: premium ? null : { body, board: null, video: null },
        };
        await page.route(url, async (r) => {
          const response = await r.fetch();
          const payload = JSON.stringify({ name: "drill", data });
          await r.fulfill({
            response,
            body: (await response.text()).replace(
              "</head>",
              '<script type="application/json" id="site-page">' +
                payload +
                "</script></head>",
            ),
          });
        });
      }
      await page.route("**/data/index." + lang + ".json", (r) =>
        r.fulfill({ json: { drills: [drill], labels: {} } }),
      );
      const product = library + "_premium";
      let paid = false;
      let saved = false;
      const savePlan = rondo ? "save_training_plan" : "save_match_plan";
      let items: { drill_id: string }[] = [];
      await page.route("https://mock.supabase.co/rest/v1/**", (r) => {
        const req = r.request();
        const url = new URL(req.url());
        const table = url.pathname.split("/").pop();
        const post = req.method() === "POST";
        if (table === "saved_drills" && post)
          saved = req.postDataJSON().drill_id === drill.id;
        if (table === savePlan) {
          expect(req.postDataJSON().p_name).toBe(plan.name);
          items = req.postDataJSON().p_items;
          if (!rondo)
            expect(items[0]).toMatchObject({ zone: "high", signal: "Blue" });
        }
        const rows: Record<string, unknown> = {
          profiles: {
            subscription_tier: "free",
            stripe_customer_id: paid ? "cus_test" : null,
          },
          entitlements: paid
            ? [{ product, status: "active", billing_cycle: "monthly" }]
            : [],
          saved_drills: saved ? [{ drill_id: drill.id }] : [],
          training_plans: url.searchParams.has("id") ? plan : [],
          training_plan_items: items,
          [savePlan]: plan,
          has_library_access: paid,
          drill_contents:
            paid && url.searchParams.get("drill_id") === "eq.exclusive"
              ? [{ ...body, description: "Protected exercise" }]
              : [],
        };
        return r.fulfill({ json: rows[table!] ?? [] });
      });
      await page.goto(free);
      await page.getByRole("button", { name: reject, exact: true }).click();
      await expect(
        page.getByText(body.description, { exact: true }).first(),
      ).toBeVisible();
      const save = page
        .locator(".kit-drill-controls button[aria-pressed][aria-label]:visible")
        .first();
      await save.click();
      await page.locator('[role=status] a[href*="login"]').click();
      await login(page, lang, free);
      await save.click();
      await expect(save).toHaveAttribute("aria-pressed", "true");
      await expect.poll(() => saved).toBe(true);
      await page.locator(".kit-drill-controls button[aria-expanded]").click();
      await page.locator('.kit-drill-controls a[href*="/new?drill="]').click();
      await page.locator("input[required]").first().fill(plan.name);
      if (!rondo)
        await page
          .getByLabel(/Sygnał|Signal|Señal/i)
          .filter({ visible: true })
          .and(page.locator("input"))
          .fill("Blue");
      await page.locator("form button[type=submit]").click();
      await expect(page).toHaveURL(
        root + "/account/" + (rondo ? "plans" : "match-plans") + "/" + plan.id,
      );
      expect(items.map((i) => i.drill_id)).toEqual([drill.id]);
      await page.locator('a[href$="/print/plan/' + plan.id + '"]').click();
      await expect(page.locator(".print-a4-paper")).toContainText(drill.title);
      if (!rondo)
        await expect(page.locator(".print-a4-paper")).toContainText("Blue");
      await page.evaluate(() => {
        window.print = () => (document.body.dataset.printed = "yes");
      });
      await page.locator(".print-a4-toolbar button.kit-button-brand").click();
      await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(".print-a4-toolbar")).toBeHidden();
      await expect(page.locator(".print-a4-paper")).toBeVisible();
      await page.emulateMedia({ media: "screen" });
      await page.goto(free);
      await expect(save).toHaveAttribute("aria-pressed", "true");
      const studio =
        "https://tmcstudio.app/import/drill/" +
        code.toLowerCase() +
        "?lang=" +
        lang +
        "&utm_source=" +
        (rondo ? "rondopedia.com" : "throwinpedia.com") +
        "&from=" +
        encodeURIComponent(new URL(free).pathname);
      await page.route(studio, (r) =>
        r.fulfill({ contentType: "text/html", body: "Studio" }),
      );
      await page.locator('a[href*="/import/drill/"]:visible').first().click();
      await expect(page).toHaveURL(studio);
      await page.goto(locked);
      await expect(page.getByText("Protected exercise")).toHaveCount(0);
      await page.locator('a[href$="/premium/"]:visible').last().click();
      const pricing = root + "/premium/";
      await expect(page).toHaveURL(pricing);
      const successUrl = pricing + "?checkout=success&product=" + product;
      await page.route(functions + "create-checkout", (r) => {
        expect(r.request().headers().authorization).toBe("Bearer mock-token");
        expect(r.request().postDataJSON()).toMatchObject({
          product,
          locale: lang,
          successUrl,
          cancelUrl: pricing,
        });
        return r.fulfill({ json: { url: "https://checkout.stripe.com/test" } });
      });
      await page.route("https://checkout.stripe.com/test", (r) => {
        paid = true;
        return r.fulfill({ status: 302, headers: { location: successUrl } });
      });
      await page
        .locator("article")
        .filter({
          has: page.getByRole("heading", {
            name: rondo ? "Rondopedia Premium" : "Throwinpedia Premium",
            exact: true,
          }),
        })
        .getByRole("button")
        .first()
        .click();
      await expect(page).toHaveURL(successUrl);
      await expect(
        page
          .getByText(/Premium aktywne|Premium is active|Premium activo/i)
          .first(),
      ).toBeVisible();
      await page.goto(locked);
      await expect(
        page.getByText("Protected exercise", { exact: true }).first(),
      ).toBeVisible();
      await page.locator('header a[href$="/account"]:visible').first().click();
      await page.locator('a[href="#subscription"]').click();
      const account = root + "/account#subscription";
      await page.route(functions + "create-portal-session", (r) => {
        expect(r.request().postDataJSON()).toEqual({ returnUrl: account });
        return r.fulfill({ json: { url: "https://billing.stripe.com/test" } });
      });
      await page.route("https://billing.stripe.com/test", (r) =>
        r.fulfill({ body: "Portal" }),
      );
      await page.getByRole("button", { name: /Stripe/ }).click();
      await expect(page).toHaveURL("https://billing.stripe.com/test");
      await page.goto(account);
      await page.locator('a[href="#settings"]').click();
      const logout = page.waitForRequest(auth + "logout**");
      await page
        .getByRole("button", { name: /Sign out|Wyloguj się|Cerrar sesión/ })
        .click();
      await logout;
      await page.reload();
      await expect(
        page.locator('header a[href*="/login"]:visible').first(),
      ).toBeVisible();
    });
  }
}

for (const [port, title] of [[4373, "Plan treningu"], [4374, "Plan na mecz"]] as const) {
  test(`guest sees ${title} on the Polish account page (AV-4)`, async ({ page }) => {
    await page.goto(`http://127.0.0.1:${port}/pl/account/`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: title, exact: true })).toBeVisible();
    const benefits = main.getByRole("listitem");
    await expect(benefits).toHaveText([/Zapisz do 3 planów/, /A4/, /TMC Studio/]);
    for (const name of ["Załóż darmowe konto", "Zaloguj"]) {
      const link = main.getByRole("link", { name, exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "/pl/login?next=%2Fpl%2Faccount");
    }
  });
}

test("a guest on the match plan page learns what it is and can start free (UX-9)", async ({ page }) => {
  await page.goto("http://127.0.0.1:4374/pl/account/match-plans/new");
  await expect(page.locator("h1")).toHaveText("Plan na mecz");
  await expect(page.getByText(/po jednym schemacie autu na każdą strefę/)).toBeVisible();
  const start = page.locator("main").getByRole("link", { name: "Załóż darmowe konto" });
  await expect(start).toHaveAttribute("href", "/pl/login?next=%2Fpl%2Faccount%2Fmatch-plans%2Fnew");
  await expect(page.locator("main").getByRole("link", { name: "Zaloguj" })).toBeVisible();
});

// T2: zone buttons on the map filter the results; zone pages are separate links.
test("throwin home separates zone filters from zone pages (T2)", async ({ page }) => {
  const drill = (id: string, title: string, zone: string) => ({
    id, code: id, library: "throwin", slug: id, title, zone, access: "free", weight: 1,
    goal: "possession", type: "short_back", extraGoals: [], ages: [], labels: {}, related: [],
  });
  await page.route("**/data/index.pl.json", (r) =>
    r.fulfill({ json: { drills: [drill("a-high", "High throw", "high"), drill("a-low", "Low throw", "low")], labels: {} } }),
  );
  await page.goto("http://127.0.0.1:4374/pl/");
  await page.getByRole("button", { name: "Odrzucam", exact: true }).click();
  const map = page.locator("#throwin-zones");
  const results = page.locator("#results");
  const high = map.getByRole("button", { name: /^Wysoka/ });
  await expect(high).toHaveAttribute("aria-pressed", "false");

  // Keyboard: focus the zone and press Enter to filter.
  await high.focus();
  await page.keyboard.press("Enter");
  await expect(high).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/zone=high/);
  await expect(results.getByText("High throw")).toBeVisible();
  await expect(results.getByText("Low throw")).toHaveCount(0);

  // A second zone replaces the first; Back returns to it.
  await map.getByRole("button", { name: /^Niska/ }).click();
  await expect(page).toHaveURL(/zone=low/);
  await page.goBack();
  await expect(page).toHaveURL(/zone=high/);
  await expect(high).toHaveAttribute("aria-pressed", "true");

  // Clearing the zone shows everything again.
  await map.getByRole("button", { name: "Wszystkie strefy" }).click();
  await expect(page).not.toHaveURL(/zone=/);
  await expect(high).toHaveAttribute("aria-pressed", "false");
  await expect(results.getByText("Low throw")).toBeVisible();

  // Zone pages are links, not filter buttons.
  const pages = map.getByRole("navigation", { name: "Strony stref:" });
  await expect(pages.getByRole("link", { name: /Wysoka/ })).toHaveAttribute("href", /\/pl\/strefy\/wysoka\/?$|\/zones\/high/);
  await expect(pages.getByRole("button")).toHaveCount(0);
});

// R2: the home page highlights only a free rondo that fits the filters, and phones keep the
// player count in view with age and goal behind one button.
test("rondo home highlights a matching free rondo (R2)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const drill = (id: string, title: string, players: number, access: string, weight: number) => ({
    id, code: id, library: "rondo", slug: id, title, players, access, weight,
    ages: ["u12_u13"], goal: "possession", extraGoals: [], labels: {}, related: [],
  });
  await page.route("**/data/index.pl.json", (r) =>
    r.fulfill({ json: { drills: [
      drill("r-big", "Big free rondo", 11, "free", 10),
      drill("r-small", "Small free rondo", 5, "free", 1),
      drill("r-locked", "Big premium rondo", 16, "premium", 20),
    ], labels: {} } }),
  );
  await page.goto("http://127.0.0.1:4373/pl/");
  await page.getByRole("button", { name: "Odrzucam", exact: true }).click();
  const hero = page.locator(".kit-hero");
  await expect(hero.getByText("Rondo tygodnia")).toBeVisible();
  await expect(hero.getByRole("heading", { name: "Big free rondo" })).toBeVisible();
  await expect(hero.locator("a.kit-button-studio")).toHaveAttribute(
    "href", "https://tmcstudio.app/import/drill/r-big?lang=pl&utm_source=rondopedia.com&from=%2Fpl%2Fronda%2Fr-big%2F",
  );

  // Age and goal are folded on a phone, the player count is not.
  const more = page.getByRole("button", { name: /Wiek i cel/ });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(hero.getByRole("button", { name: "U12–U13" })).toBeHidden();
  await more.click();
  await expect(hero.getByRole("button", { name: "U12–U13" })).toBeVisible();

  await hero.getByRole("button", { name: "4–6" }).click();
  await expect(page).toHaveURL(/players=4_6/);
  await expect(hero.getByText("Najlepsze darmowe dopasowanie")).toBeVisible();
  await expect(hero.getByRole("heading", { name: "Small free rondo" })).toBeVisible();
  await expect(hero.locator("a.kit-button-studio")).toHaveAttribute(
    "href", "https://tmcstudio.app/import/drill/r-small?lang=pl&utm_source=rondopedia.com&from=%2Fpl%2Fronda%2Fr-small%2F",
  );

  // 13+ only has a Premium rondo: nothing else is highlighted as if it matched.
  await hero.getByRole("button", { name: "13 i więcej" }).click();
  await expect(hero.getByRole("heading", { name: /free rondo/ })).toHaveCount(0);
  await expect(page.locator("#results").getByText("Big premium rondo")).toBeVisible();

  // Back restores the previous filter; reset clears everything.
  await page.goBack();
  await expect(page).toHaveURL(/players=4_6/);
  await expect(hero.getByRole("heading", { name: "Small free rondo" })).toBeVisible();
  await page.locator("#results").getByRole("button", { name: "Wyczyść filtry" }).click();
  await expect(page).not.toHaveURL(/players=/);
  await expect(hero.getByText("Rondo tygodnia")).toBeVisible();
});

for (const [language, product, cycle] of [
  ["pl", "rondo_premium", "monthly"],
  ["en", "throwin_premium", "yearly"],
  ["es", "pass", "monthly"],
] as const) {
  test("store checkout choice " + product, async ({ page }) => {
    const prefix = language === "en" ? "" : "/" + language;
    const url = "http://127.0.0.1:4375" + prefix + "/pass/";
    const requests: unknown[] = [];
    await page.route(functions + "create-checkout", async route => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ json: { url: "https://checkout.stripe.com/test" } });
    });
    await page.route("https://checkout.stripe.com/**", route =>
      route.fulfill({ contentType: "text/html", body: "Mock checkout" }));
    await page.addInitScript(() => localStorage.setItem("tmc-cookie-consent", '{"analytics":false}'));
    await page.goto(url);
    const card = page.locator("article#" + product);
    await expect(card).toBeVisible();
    if (cycle === "monthly") await page.locator("label:has(#cycle-monthly)").click();
    const next = prefix + "/pass/?cycle=" + cycle + "#" + product;
    await expect(card.getByRole("link")).toHaveAttribute("href", prefix + "/login?next=" + encodeURIComponent(next));
    await card.getByRole("link").click();
    await login(page, language, new URL(next, url).href);
    await expect(page.locator("#cycle-" + cycle)).toBeChecked();
    expect(requests).toEqual([]);
    await card.getByRole("button").click();
    await expect(page).toHaveURL("https://checkout.stripe.com/test");
    expect(requests).toEqual([{ product, cycle, locale: language,
      successUrl: url + "?checkout=success&product=" + product, cancelUrl: url }]);
  });
}
