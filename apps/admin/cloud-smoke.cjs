const { chromium, webkit, devices } = require("@playwright/test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const ADMIN_DIR = path.join(ROOT, "apps/admin");
const HOST = "127.0.0.1";
const PORT = Number(process.env.CLOUD_SMOKE_PORT || 3197);
const APP_ORIGIN = `https://${HOST}:${PORT}`;
const SUPABASE_ORIGIN = "https://test.invalid";
const PUBLISH_URL = "https://tmcstudio.app/.netlify/functions/admin-publish";
const USER_ID = "11111111-1111-4111-8111-111111111111";
const USER_EMAIL = "owner@example.test";
const CLOUD_ENV = {
  VITE_ADMIN_CLOUD: "true",
  VITE_SUPABASE_URL: SUPABASE_ORIGIN,
  VITE_SUPABASE_ANON_KEY: "fake",
};

function syntheticToken() {
  const enc = (value) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  return `${enc({ alg: "HS256", typ: "JWT" })}.${enc({
    sub: USER_ID,
    email: USER_EMAIL,
    role: "authenticated",
    aud: "authenticated",
    iat: now,
    exp: now + 3600,
  })}.synthetic-signature`;
}

function syntheticSession() {
  const now = Math.floor(Date.now() / 1000);
  const iso = new Date().toISOString();
  return {
    access_token: syntheticToken(),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: now + 3600,
    refresh_token: "synthetic-refresh-token",
    user: {
      id: USER_ID,
      aud: "authenticated",
      role: "authenticated",
      email: USER_EMAIL,
      email_confirmed_at: iso,
      phone: "",
      confirmed_at: iso,
      last_sign_in_at: iso,
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      identities: [],
      created_at: iso,
      updated_at: iso,
      is_anonymous: false,
    },
  };
}

function baseDraft(overrides = {}) {
  return {
    id: "seed-rondo-1",
    kind: "rondo",
    revision: 2,
    title: "Rondo testowe z chmury",
    description: "Szkic testowy",
    players: "4v2",
    zone: "środek",
    steps: ["Krok 1"],
    coaching: [],
    mistakes: [],
    easier: [],
    harder: [],
    variants: [],
    access: "free",
    projectId: null,
    board: null,
    ...overrides,
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function makeRpcServer() {
  const state = {
    drafts: new Map([["seed-rondo-1", baseDraft()]]),
    calls: [],
    publications: [],
    live: false,
    failSaves: false,
    conflictSaves: false,
  };
  const cors = {
    "access-control-allow-origin": APP_ORIGIN,
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  };
  const json = (route, status, body) =>
    route.fulfill({
      status,
      headers: { ...cors, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const saveDraft = (draft) => {
    const existing = state.drafts.get(draft.id);
    if (!existing) {
      if (draft.revision !== 0) {
        return { status: 400, body: { code: "40001", message: "conflict" } };
      }
      const saved = { ...clone(draft), revision: 1 };
      state.drafts.set(saved.id, saved);
      return { status: 200, body: saved };
    }
    if (draft.revision !== existing.revision) {
      return { status: 400, body: { code: "40001", message: "conflict" } };
    }
    const saved = { ...clone(draft), revision: existing.revision + 1 };
    state.drafts.set(saved.id, saved);
    return { status: 200, body: saved };
  };
  const handle = async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: cors });
    }
    if (request.url() === PUBLISH_URL) {
      const input = request.postDataJSON();
      state.calls.push({ name: input.action, payload: input });
      const item = state.publications.find((entry) => entry.draftId === input.draftId);
      if (input.action === "status") return json(route, 200, { live: state.live });
      state.live = false;
      if (input.action === "unpublish") item.status = "hidden";
      else if (item) Object.assign(item, { status: "published", revision: input.revision });
      else state.publications.push({ draftId: input.draftId, code: "D-501", status: "published", revision: input.revision, slug: "pressing-testowy" });
      return json(route, 200, { building: true });
    }
    if (url.origin !== SUPABASE_ORIGIN) return route.continue();
    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const name = url.pathname.slice("/rest/v1/rpc/".length);
      const payload = request.postDataJSON ? request.postDataJSON() : {};
      state.calls.push({ name, payload });
      if (name === "admin_access") {
        return json(route, 200, { owner: true, kinds: ["rondo", "throwin", "defence"] });
      }
      if (name === "admin_list_publications") return json(route, 200, clone(state.publications));
      if (name === "admin_list_drafts") {
        return json(route, 200, Array.from(state.drafts.values()).map(clone));
      }
      if (name === "admin_save_draft") {
        if (state.failSaves) {
          return json(route, 500, {
            code: "XX000",
            message: "synthetic failure",
          });
        }
        if (state.conflictSaves) {
          return json(route, 400, { code: "40001", message: "conflict" });
        }
        const result = saveDraft(payload.p_draft);
        return json(route, result.status, result.body);
      }
      return json(route, 400, {
        code: "42883",
        message: `unexpected rpc ${name}`,
      });
    }
    if (url.pathname.startsWith("/auth/v1/")) {
      const session = syntheticSession();
      return json(route, 200, {
        access_token: session.access_token,
        token_type: session.token_type,
        expires_in: session.expires_in,
        expires_at: session.expires_at,
        refresh_token: session.refresh_token,
        user: session.user,
      });
    }
    return json(route, 404, { message: "not found" });
  };
  return { state, handle };
}

function deviceFor(browserName) {
  if (browserName === "webkit") {
    const { defaultBrowserType, ...ipad } = devices["iPad Pro 11"];
    return { ...ipad, colorScheme: "light" };
  }
  return { viewport: { width: 1440, height: 940 }, colorScheme: "light" };
}

async function runScenario(browserType, browserName) {
  const browser = await browserType.launch();
  const errors = [];
  const blocked = [];
  const dialogs = [];
  try {
    const isIpad = browserName === "webkit";
    const context = await browser.newContext({
      ...deviceFor(browserName),
      ignoreHTTPSErrors: true,
    });
    const rpc = makeRpcServer();
    await context.addInitScript(
      ({ session, lang }) => {
        try {
          localStorage.setItem("tmc-admin-auth-token", JSON.stringify(session));
          localStorage.setItem("tmc-admin:lang", lang);
          localStorage.setItem("tmc-admin-theme", "light");
        } catch {
          /* storage not ready on about:blank */
        }
      },
      { session: syntheticSession(), lang: "pl" },
    );
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === APP_ORIGIN) {
        const file = path.join(
          ADMIN_DIR,
          "dist",
          url.pathname === "/" ? "index.html" : url.pathname,
        );
        return fs.existsSync(file)
          ? route.fulfill({ path: file })
          : route.fulfill({ status: 404 });
      }
      if (url.origin === SUPABASE_ORIGIN || route.request().url() === PUBLISH_URL) return rpc.handle(route);
      blocked.push(route.request().url());
      return route.abort("blockedbyclient");
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("dialog", async (dialog) => {
      dialogs.push(`${dialog.type()}:${dialog.message()}`);
      await dialog.accept();
    });

    const button = (name) =>
      page.getByRole("button", { name, exact: true }).first();
    const statusText = () =>
      page.locator(".adm-save-status").first().textContent();
    const waitStatus = (text) =>
      page.waitForFunction(
        (expected) =>
          document
            .querySelector(".adm-save-status")
            ?.textContent?.includes(expected),
        text,
      );
    const waitFor = async (predicate, label, timeout = 12000) => {
      const started = Date.now();
      let lastError;
      while (Date.now() - started < timeout) {
        try {
          if (await predicate()) return;
        } catch (error) {
          lastError = error;
        }
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      throw new Error(
        `Timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ""}`,
      );
    };
    const callsFor = (name) =>
      rpc.state.calls.filter((call) => call.name === name);
    const draftOnServer = (id) => rpc.state.drafts.get(id);
    const openBoard = async () => {
      await button("Edytuj rysunek").click();
      await page.locator("dialog.adm-board").waitFor();
      const frame = page.frameLocator('iframe[title="TMC Studio"]');
      await frame.getByTestId("board-viewport").waitFor();
      return frame;
    };
    const closeBoard = async () => {
      await button("Zapisz i wróć").click();
      await page.locator("dialog.adm-board").waitFor({ state: "detached" });
    };

    await page.goto(`${APP_ORIGIN}/#drills`, { waitUntil: "domcontentloaded" });
    await page.locator(".adm-workspace").waitFor();
    await page
      .getByText("Rondo testowe z chmury", { exact: true })
      .first()
      .waitFor();
    assert.equal(
      await page.locator(".adm-pill-dev").first().textContent(),
      "Właściciel",
    );
    assert.match(
      (await page.locator(".adm-pill-dev").nth(1).textContent()) ?? "",
      /Biblioteki: Rondo · Wrzut z autu/,
    );
    assert.match(
      (await page.getByText(USER_EMAIL, { exact: true }).textContent()) ?? "",
      new RegExp(USER_EMAIL),
    );
    assert.match((await statusText()) ?? "", /Wszystko zapisane w chmurze/);
    assert.equal(callsFor("admin_access").length, 1, "admin_access called");
    assert.equal(callsFor("admin_list_drafts").length, 1, "list called");

    await button("+ Defensopedia").click();
    assert.equal(await button("Opublikuj").isDisabled(), true);
    await page.locator('input[id$="-title"]').fill("Pressing testowy");
    await page.locator('select[id$="-phase"]').selectOption("high");
    await page.locator('select[id$="-unit"]').selectOption("team");
    await page.locator('select[id$="-age"]').selectOption("senior");
    await page.locator('select[id$="-level"]').selectOption("advanced");
    await page.locator('select[id$="-goal"]').selectOption("win_ball");
    await page.locator('select[id$="-access"]').selectOption("premium");
    await waitFor(() => Array.from(rpc.state.drafts.values()).some(d =>
      d.kind === "defence" && d.title === "Pressing testowy" && d.phase === "high" &&
      d.age === "senior" && d.level === "advanced" && d.unit === "team" && d.goal === "win_ball" && d.access === "premium"
    ), "defence autosave");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByText("Pressing testowy", { exact: true }).first().click();
    assert.equal(await page.locator('select[id$="-phase"]').inputValue(), "high");
    await page.locator(".adm-preview").getByText("Obrona wysoka").waitFor();

    await page.locator('textarea[id$="-description"]').fill("Cel ćwiczenia");
    await page.locator('input[id$="-players"]').fill("11");
    await page.locator('input[id$="-zone"]').fill("30 × 40 m");
    for (const field of ["steps", "coaching", "mistakes", "easier", "harder"]) {
      const group = page.locator(`[aria-labelledby$="-${field}-label"]`);
      await group.locator(".adm-editor__add").click();
      await group.locator(".adm-editor__item-input").fill(field);
    }
    assert.equal(await button("Opublikuj").isDisabled(), true, "no drawing yet");
    await page.locator(".adm-studio__file-input").setInputFiles(
      path.join(ROOT, "content/samples/boards/D-901.json"),
    );
    // Publishing saves first, then sends the current revision and a 1200×630 preview.
    await button("Opublikuj").click();
    const panel = page.locator(".adm-publish");
    await panel.getByText("Strona się odświeża", { exact: false }).waitFor();
    const defenceId = Array.from(rpc.state.drafts.values()).find((d) => d.kind === "defence").id;
    const sent = callsFor("publish")[0].payload;
    assert.equal(sent.revision, draftOnServer(defenceId).revision);
    const png = Buffer.from(sent.image, "base64");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    if (process.env.SMOKE_PNG) fs.writeFileSync(`${process.env.SMOKE_PNG}/${browserName}-og.png`, png);
    rpc.state.live = true;
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByText("Pressing testowy", { exact: true }).first().click();
    await panel.getByText("Ta wersja jest na stronie.", { exact: false }).waitFor();
    assert.equal(
      await panel.getByRole("link").getAttribute("href"),
      "https://defensopedia.com/pl/cwiczenia/pressing-testowy/",
    );
    if (process.env.SMOKE_PNG) await page.screenshot({ path: `${process.env.SMOKE_PNG}/${browserName}.png` });
    await page.locator('input[id$="-title"]').fill("Pressing testowy 2");
    await panel.getByText("Na stronie jest wcześniejsza wersja.", { exact: false }).waitFor();
    await button("Opublikuj zmiany").click();
    await waitFor(() => callsFor("publish").length === 2, "second publication");
    await button("Zdejmij ze strony").click();
    await panel.getByText("Zdjęte.", { exact: false }).waitFor();
    assert.equal(rpc.state.publications[0].status, "hidden");
    await waitStatus("Zapisano w chmurze");

    // Create a throw-in draft through the cloud RPC (revision 0 -> 1).
    await button("+ Wrzut z autu").click();
    await waitFor(
      () =>
        Array.from(rpc.state.drafts.values()).some((d) => d.kind === "throwin"),
      "new cloud throw-in draft",
    );
    const createdId = Array.from(rpc.state.drafts.values()).find(
      (draft) => draft.kind === "throwin",
    ).id;
    const title = page.locator('input[id$="-title"]');
    await title.fill("Aut testowy");
    await waitFor(
      () => draftOnServer(createdId)?.title === "Aut testowy",
      "title autosave",
    );
    await waitStatus("Zapisano w chmurze");

    // Draw a player in the embedded Studio board and save it to the cloud.
    await button("Rysuj w TMC").click();
    const dialog = page.locator("dialog.adm-board");
    await dialog.waitFor();
    const frame = page.frameLocator('iframe[title="TMC Studio"]');
    await frame.getByText("Dodaj zawodnika", { exact: true }).first().click();
    const viewport = frame.getByTestId("board-viewport");
    await viewport.waitFor();
    await waitFor(
      async () => (await viewport.getAttribute("data-element-count")) === "1",
      "player on embedded board",
    );
    const beforeBoardSave = callsFor("admin_save_draft").length;
    await closeBoard();
    await waitFor(
      () =>
        callsFor("admin_save_draft").length > beforeBoardSave &&
        draftOnServer(createdId)?.board?.steps?.[0]?.elements?.[0]?.type ===
          "player",
      "board cloud save",
    );
    await waitStatus("Zapisano w chmurze");

    // Reopen after a full reload: the stub returns the saved cloud draft.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByText("Aut testowy", { exact: true }).first().waitFor();
    await page.getByText("Aut testowy", { exact: true }).first().click();
    await page.locator('input[id$="-title"]').waitFor();
    assert.equal(
      await page.locator('input[id$="-title"]').inputValue(),
      "Aut testowy",
    );
    await page.locator(".adm-studio-strip summary").click();
    await page.waitForFunction(() => {
      const img = document.querySelector(".adm-studio__svg img");
      return Boolean(img && img.naturalWidth > 0);
    });
    const reopened = await openBoard();
    assert.equal(
      await reopened
        .getByTestId("board-viewport")
        .getAttribute("data-element-count"),
      "1",
      "reopened drawing should contain the saved player",
    );
    await closeBoard();
    await waitStatus("Zapisano w chmurze");

    // Save error: the app window stays open, keeps the draft and shows a retry.
    const revisionBeforeError = draftOnServer(createdId).revision;
    rpc.state.failSaves = true;
    const retryFrame = await openBoard();
    await button("Zapisz i wróć").click();
    await dialog.getByRole("alert").waitFor();
    assert.ok(await dialog.isVisible());
    assert.equal(
      await retryFrame
        .getByTestId("board-viewport")
        .getAttribute("data-element-count"),
      "1",
    );
    assert.equal(draftOnServer(createdId).revision, revisionBeforeError);
    rpc.state.failSaves = false;
    await closeBoard();
    await waitStatus("Zapisano w chmurze");
    assert.ok(draftOnServer(createdId).revision > revisionBeforeError);

    // Conflict: the app stays usable and resolves with the local version.
    rpc.state.conflictSaves = true;
    const revisionBeforeConflict = draftOnServer(createdId).revision;
    await title.fill("Aut testowy po konflikcie");
    await waitStatus("Konflikt wersji");
    assert.match(
      (await page.locator('[role="alert"]').allTextContents()).join(" "),
      /zmieniony w chmurze/i,
    );
    assert.ok(await button("Zapisz moją wersję").isVisible());
    assert.ok(await button("Wczytaj wersję z chmury").isVisible());
    rpc.state.conflictSaves = false;
    await button("Zapisz moją wersję").click();
    await waitFor(
      () =>
        draftOnServer(createdId).title === "Aut testowy po konflikcie" &&
        draftOnServer(createdId).revision > revisionBeforeConflict,
      "conflict keep-local save",
    );
    await waitStatus("Zapisano w chmurze");

    // On iPad/WebKit the save status and the saved draft are visible on screen.
    if (isIpad) {
      const status = page.locator(".adm-save-status").first();
      assert.ok(await status.isVisible(), "save status visible on iPad");
      assert.match((await status.textContent()) ?? "", /Zapisano w chmurze/);
      const box = await status.boundingBox();
      const size = page.viewportSize();
      assert.ok(
        box &&
          box.x >= 0 &&
          box.y >= 0 &&
          box.x + box.width <= size.width + 1 &&
          box.y + box.height <= size.height + 1,
        "save status inside the iPad viewport",
      );
      assert.ok(
        await page
          .getByText("Aut testowy po konflikcie", { exact: true })
          .first()
          .isVisible(),
        "saved draft visible on iPad",
      );
    }

    assert.deepEqual(blocked, [], "no requests outside localhost/test.invalid");
    assert.deepEqual(errors, [], "no uncaught page errors");
    assert.ok(
      callsFor("admin_save_draft").length >= 4,
      "saves went through the RPC stub",
    );
    console.log(
      `${browserName} cloud OK (${callsFor("admin_save_draft").length} saves, ${dialogs.length} dialogs)`,
    );
  } finally {
    await browser.close();
  }
}

(async () => {
  execFileSync("pnpm", ["build"], {
    cwd: ADMIN_DIR,
    env: { ...process.env, ...CLOUD_ENV },
    stdio: "inherit",
  });
  await runScenario(chromium, "chromium");
  await runScenario(webkit, "webkit");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
