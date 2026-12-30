import { describe, expect, it } from "vitest";
import { connected, visitors } from "./statsData";

describe("statistics screen", () => {
  it("never shows zero for a source that is not connected", () => {
    const runs = [{ source: "ga", code: "not-configured" as const, okAt: null }];
    expect(visitors({ runs, traffic: [] })).toBeNull();
    expect(connected(runs, "gsc")).toBe(false);
  });

  it("shows Google's own total, not a sum of the sites", () => {
    const runs = [{ source: "ga", code: "ok" as const, okAt: "2027-01-01" }];
    const traffic = [{ domain: "all", users: 10, views: 20 }, { domain: "rondopedia.com", users: 8, views: 9 }];
    expect(visitors({ runs, traffic })).toBe(10);
  });
});
