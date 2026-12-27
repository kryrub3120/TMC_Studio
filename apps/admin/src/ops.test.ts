import { describe, expect, it } from "vitest";
import { expiringClubs } from "./Clubs";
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

describe("clubs", () => {
  it("warns only about access that really ends within a week", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");
    const club = (teamPlan: boolean, until: string | null) => ({
      id: "c", name: "c", teamPlan, seatLimit: 5, staffOnly: false, squadLimit: 1, staffLimit: 5, squads: 0, modules: [], pending: 0, members: [],
      grant: until ? { id: "g", until, reason: "r" } : null,
    });
    const found = expiringClubs([
      club(false, "2026-12-25T00:00:00Z"), club(true, "2026-12-25T00:00:00Z"),
      club(false, "2027-03-01T00:00:00Z"), club(false, null),
    ], now);
    expect(found).toHaveLength(1);
  });
});
