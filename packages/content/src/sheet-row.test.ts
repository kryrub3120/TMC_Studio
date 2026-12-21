import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import rondo from "./__fixtures__/R-001.json";
import throwin1 from "./__fixtures__/A-001.json";
import throwin2 from "./__fixtures__/A-002.json";
import defence from "./__fixtures__/D-001.json";
import {
  createDictionaryLookup,
  createSlug,
  parseDrillRow,
  parseDuration,
  parseList,
  parseRoles,
  parseStatus,
  parseSteps,
} from "./index.js";

const migration = ["20261210220000_add_content_library", "20261222090000_add_defence_library"]
  .map((name) => readFileSync(new URL(`../../../supabase/migrations/${name}.sql`, import.meta.url), "utf8"))
  .join("\n");
const terms = [
  ...migration.matchAll(
    /^\s*\('([a-z_]+)',\s*'([a-z0-9_]+)',\s*\d+,\s*'([^']+)',/gm,
  ),
].map(([, list, code, label_pl]) => ({ list, code, label_pl }));
const dictionary = createDictionaryLookup(terms);

describe("drill rows from the sheets", () => {
  it("parses R-001 with dictionary codes, tags, progression, and duration", () => {
    expect(parseDrillRow(rondo, "rondo", dictionary, 2)).toMatchObject({
      kind: "parsed",
      rowNumber: 2,
      row: {
        code: "R-001",
        library: "rondo",
        status: "in_progress",
        access: "free",
        main_goal: "possession",
        extra_goals: ["passing_receiving"],
        tags: ["orientacja", "komunikacja"],
        age_groups: ["u12_u13", "u14_u15"],
        translations: { pl: { slug: "dziadek-4v2-klasyczny" } },
        details: {
          format: "4v2",
          players: 6,
          field_shape: "square",
          work_min: 3,
          rest_min: 1,
        },
        coaching_points: [
          "otwarta pozycja ciała przy przyjęciu",
          "podanie na nogę dalszą od obrońcy",
          "ruch po podaniu i komunikacja",
        ],
        harder: ["mniejsze pole", "1–2 kontakty", "punkt za 8 podań z rzędu"],
      },
      warnings: expect.arrayContaining([
        {
          field: "Cele dodatkowe",
          code: "extra_goal_tag",
          value: "komunikacja",
        },
        {
          field: "Progresja – trudniej",
          code: "comma_list",
          value: rondo["Progresja – trudniej"],
        },
      ]),
    });
  });

  it("parses a defending drill with its section, unit, format and players", () => {
    const result = parseDrillRow(defence, "defence", dictionary, 2);
    expect(result).toMatchObject({
      kind: "parsed",
      row: {
        code: "D-001",
        library: "defence",
        access: "free",
        main_goal: "steer",
        extra_goals: ["win_ball"],
        details: { phase: "goal_kick", unit: "team", format: "11v11", players: 22, work_min: 4, rest_min: 1, sets: 4 },
        roles: [{ no: "9" }, { no: "11" }, { no: "10" }, { no: "1" }],
        translations: { pl: { steps: [{ n: 1 }, { n: 2 }, { n: 3 }] }, en: { steps: [{ n: 1 }, { n: 2 }, { n: 3 }] } },
      },
    });
    expect(parseDrillRow({ ...defence, Dział: "" }, "defence", dictionary, 2)).toMatchObject({
      kind: "error", errors: [{ field: "Dział", code: "required" }],
    });
    expect(parseDrillRow({ ...defence, ID: "A-001" }, "defence", dictionary, 2)).toMatchObject({ kind: "skipped" });
  });

  it("parses A-001 in Polish and English, including numbered steps and grouped roles", () => {
    const result = parseDrillRow(throwin1, "throwin", dictionary, 2);
    expect(result.kind).toBe("parsed");
    if (result.kind !== "parsed") return;
    expect(result.row).toMatchObject({
      code: "A-001",
      main_goal: "cross_box_entry",
      details: {
        zone: "high",
        side: "both",
        solution_type: "long_flick_behind",
        throw_direction: "forward",
      },
    });
    expect(result.row.roles.at(-1)).toEqual({
      no: "6 i 8",
      task: "druga piłka",
    });
    expect(result.row.translations.pl.steps).toHaveLength(8);
    expect(result.row.translations.en.steps.at(2)).toEqual({
      n: 3,
      body: "Throw.",
    });
  });

  it("parses A-002 with a setup prefix and retains prose following the last marker", () => {
    const result = parseDrillRow(throwin2, "throwin", dictionary, 3);
    expect(result).toMatchObject({
      kind: "parsed",
      rowNumber: 3,
      row: { code: "A-002", access: "premium" },
    });
    if (result.kind !== "parsed") return;
    expect(result.row.roles.map(({ no }) => no)).toEqual(["7", "10 i 9", "11"]);
    expect(result.row.translations.pl.steps.at(-1)).toEqual({
      n: 6,
      body: "Krok F. 6 i 8 – dalszy opis.",
    });
  });

  it.each(["R-001 (przykład)", "A-001", "R-0001", "R-01"])(
    "skips invalid or mismatched ID %s",
    (ID) => {
      expect(parseDrillRow({ ...rondo, ID }, "rondo", dictionary, 22)).toEqual({
        kind: "skipped",
        rowNumber: 22,
        warnings: [{ field: "ID", code: "invalid_id", value: ID }],
      });
    },
  );

  it("rejects unknown dictionary labels and identifies the field and source row", () => {
    expect(
      parseDrillRow(
        { ...throwin2, Strefa: "Nieznana" },
        "throwin",
        dictionary,
        3,
      ),
    ).toMatchObject({
      kind: "error",
      rowNumber: 3,
      errors: [{ field: "Strefa", code: "unknown_label", value: "Nieznana" }],
    });
  });

  it("requires publication fields for ready rows", () => {
    const result = parseDrillRow(
      {
        ...rondo,
        Status: "Gotowe",
        "Nazwa PL": "",
        "Opis i zasady (PL)": "",
        "Cel główny": "",
        Wiek: "",
        Poziom: "",
        Dostęp: "",
      },
      "rondo",
      dictionary,
      2,
    );
    expect(result.kind).toBe("error");
    if (result.kind !== "error") return;
    expect(result.errors.map(({ field }) => field)).toEqual([
      "Cel główny",
      "Nazwa PL",
      "Opis i zasady (PL)",
      "Wiek",
      "Poziom",
      "Dostęp",
      "Diagram (plik / link)",
    ]);
    expect(
      parseDrillRow(
        { ...rondo, Status: "Gotowe", "Diagram (plik / link)": "project-id" },
        "rondo",
        dictionary,
        2,
      ),
    ).toMatchObject({
      kind: "parsed",
      row: { status: "ready", diagram: "project-id" },
    });
  });
});

describe("sheet fields", () => {
  it("normalizes Polish dictionary labels by case and dash without crossing lists", () => {
    expect(dictionary("age", " u12 - U13 ")).toBe("u12_u13");
    expect(dictionary("side", "OBIE")).toBe("both");
    expect(dictionary("positional", "OBIE")).toBe("both");
    expect(dictionary("age", "OBIE")).toBeUndefined();
    expect(
      dictionary("solution_type", "DŁUGI-NA ZGRANIE / ZA LINIĘ OBRONY"),
    ).toBe("long_flick_behind");
  });

  it("transliterates slugs and maps all four statuses", () => {
    expect(createSlug("  ŁÓDŹ: zażółć gęślą jaźń!  ")).toBe(
      "lodz-zazolc-gesla-jazn",
    );
    expect(
      [
        "Do klasyfikacji",
        "W opracowaniu",
        "Gotowe",
        "Duplikat / odrzucone",
      ].map(parseStatus),
    ).toEqual(["draft", "in_progress", "ready", "archived"]);
    expect(parseStatus("inne")).toBeUndefined();
  });

  it("prefers semicolons and line breaks over commas", () => {
    expect(parseList("podaj, obróć; biegnij\nwróć")).toEqual({
      items: ["podaj, obróć", "biegnij", "wróć"],
      usedCommaFallback: false,
    });
    expect(parseList("podaj, biegnij")).toEqual({
      items: ["podaj", "biegnij"],
      usedCommaFallback: true,
    });
    expect(parseList("")).toEqual({ items: [], usedCommaFallback: false });
    expect(parseSteps("Wstęp.\n1) Pierwszy\n2) Drugi")).toEqual([
      { n: 1, body: "Pierwszy" },
      { n: 2, body: "Drugi" },
    ]);
    expect(parseRoles("7 – narożnik 16; uwaga; 10-środek")).toEqual([
      { no: "7", task: "narożnik 16" },
      { no: "10", task: "środek" },
    ]);
  });

  it("keeps the original duration note and parses ranges, decimals, seconds and sets", () => {
    expect(parseDuration("4 × 2,5–3,5 min / 30–45 s")).toEqual({
      sets: 4,
      work_min: 3.5,
      rest_min: 0.8,
      duration_note: "4 × 2,5–3,5 min / 30–45 s",
    });
    expect(parseDuration("według potrzeb")).toEqual({
      sets: null,
      work_min: null,
      rest_min: null,
      duration_note: "według potrzeb",
    });
  });
});
