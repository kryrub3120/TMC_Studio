import { describe, expect, it } from "vitest";
import { money, serviceNote, uptime } from "./Ops";
import { OPS_COPY } from "./opsCopy";
import { OVERVIEW_COPY } from "./overviewCopy";
import { readSection, SECTIONS } from "./Overview";

describe("payments and services", () => {
  it("never adds different currencies", () => {
    expect(money("en", { PLN: 2900, EUR: 899 })).toContain(" + ");
    expect(money("en", {})).toBe("—");
  });

  it("shows no uptime without any check, never zero", () => {
    expect(uptime([])).toBeNull();
    expect(uptime([{ day: "2026-12-01", checks: 4, failures: 1 }])).toBe(0.75);
  });

  it("explains a check from its numbers", () => {
    expect(serviceNote(OPS_COPY.en, { sent: 12, bounced: 2 })).toBe("7 days: 12 sent, 2 bounced");
    expect(serviceNote(OPS_COPY.en, {})).toBe("");
  });

  it("opens both sections from the address and names them", () => {
    expect(readSection("#payments")).toBe("payments");
    expect(readSection("#services")).toBe("services");
    for (const lang of ["pl", "en", "es"] as const) {
      for (const section of SECTIONS) expect(OVERVIEW_COPY[lang].sections[section]).toBeTruthy();
    }
  });
});
