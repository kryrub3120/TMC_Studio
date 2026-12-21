const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 940 } });
    p.setDefaultTimeout(4500);
    p.on("pageerror", (e) => console.log(e.message));
    await p.goto("http://127.0.0.1:3100");
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first();
    const title = p.locator('input[id$="-title"]');
    await button("+ Wrzut z autu").click();
    await title.fill("Aut testowy");
    await p
      .locator("input[type=file]")
      .setInputFiles("content/samples/boards/A-901.json");
    await p.waitForFunction(
      () =>
        document.querySelector(".adm-preview__diagram img")?.naturalWidth > 0,
    );
    await button("+ Rondo").click();
    await title.fill("Rondo 4v2");
    await p
      .locator("input[type=file]")
      .setInputFiles("content/samples/boards/R-901.json");
    await p.waitForFunction(
      () =>
        document.querySelector(".adm-preview__diagram img")?.naturalWidth > 0,
    );
    await p.reload();
    await p.getByText("Rondo 4v2", { exact: true }).first().waitFor();
    const data = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("tmc-admin:draft:"))
        .map((k) => JSON.parse(localStorage[k])),
    );
    assert.equal(data.find((d) => d.kind === "throwin").title, "Aut testowy");
    assert.equal(data.find((d) => d.kind === "rondo").title, "Rondo 4v2");
    assert.ok(data.every((d) => d.board?.steps.length));
    console.log("Both drafts and diagrams persisted");
    await p.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new Error("test quota");
      };
    });
    await title.fill("Unwritten");
    await button("+ Rondo").click();
    assert.equal(await title.inputValue(), "Unwritten");
    console.log("Failed write retains editor");
    await p.reload();
    await p.locator(".adm-tab").last().click();
    await button("Nowy temat").click();
    await p.getByPlaceholder("Krótki tytuł tematu").fill("Pressing");
    await p.locator("textarea").first().fill("Jak zagrać?");
    await button("Opublikuj temat").click();
    await p.getByText("Pressing", { exact: true }).first().waitFor();
    await p.reload();
    await p.locator(".adm-tab").last().click();
    await p.getByText("Pressing", { exact: true }).first().waitFor();
    console.log("Forum persisted");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
