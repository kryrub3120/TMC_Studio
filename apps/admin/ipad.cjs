const { webkit, devices } = require("@playwright/test");
const assert = require("node:assert/strict");
(async () => {
  const b = await webkit.launch();
  try {
    const p = await b.newPage({
      ...devices["iPad Pro 11"],
      colorScheme: "light",
    });
    p.setDefaultTimeout(7500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.argv[2] || "http://127.0.0.1:3100/");
    const tap = (name) =>
      p.getByRole("button", { name, exact: true }).first().tap();
    await tap("+ Wrzut z autu");
    await p.locator('input[id$="-title"]').fill("Aut z rogu");
    await p
      .getByText(/Ciemny/)
      .first()
      .tap();
    await tap("Zapisz");
    for (const [width, height] of [
      [820, 1180],
      [1180, 820],
      [1024, 768],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height });
      await p.locator(".adm-editor__add").last().scrollIntoViewIfNeeded();
      assert.ok(
        await p.evaluate(() =>
          [
            ".adm-quick",
            ".adm-columns",
            ".adm-panel-body",
            ".adm-editor-area",
          ].every((s) => {
            const el = document.querySelector(s),
              box = el.getBoundingClientRect();
            return (
              el.scrollWidth <= el.clientWidth + 1 &&
              box.bottom <= innerHeight + 1 &&
              box.top >= 0
            );
          }),
        ),
      );
    }
    await tap("Rysuj w TMC");
    const frame = p.frameLocator('iframe[title="TMC Studio"]');
    await frame.getByText("Dodaj zawodnika", { exact: true }).first().tap();
    await tap("Zapisz i wróć");
    await p.locator("dialog").waitFor({ state: "detached" });
    await tap("+ Rondo");
    await p.getByText("Aut z rogu", { exact: true }).first().tap();
    await tap("Edytuj rysunek");
    await frame.locator("canvas").first().waitFor();
    await tap("Zapisz i wróć");
    await p.locator("dialog").waitFor({ state: "detached" });
    await p.reload();
    await p.locator(".adm-quick").waitFor();
    const drafts = await p.evaluate(() =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith("tmc-admin:draft:"))
        .map((k) => JSON.parse(localStorage[k])),
    );
    assert.equal(
      drafts.find((d) => d.kind === "throwin").board.steps[0].elements[0].type,
      "player",
    );
    assert.equal(drafts.find((d) => d.kind === "rondo").board, null);
    assert.equal(await p.locator("html").getAttribute("data-theme"), "dark");
    assert.deepEqual(errors, []);
    console.log("iPad WebKit OK");
  } finally {
    await b.close();
  }
})();
