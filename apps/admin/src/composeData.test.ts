import { describe, expect, it } from "vitest";
import { caption, drillPage } from "./composeData";
import { isTarget, maxLength, type SocialDrill } from "./socialData";

const drill: SocialDrill = {
  id: "d1", kind: "rondo", title: "Rondo 4v2", access: "free", code: "R-001", slug: "rondo-4v2", changedAt: "2027-01-01",
  players: "6", zone: "10 × 10 m", goal: "scanning", description: "Skanuj przed przyjęciem. Drugie zdanie zostaje na stronie.",
};

describe("post from a drill", () => {
  it("never carries the content of a Premium drill", () => {
    const premium = { ...drill, access: "premium" as const };
    for (const channel of ["instagram", "facebook", "x", "tiktok", "youtube"] as const) {
      const text = caption(premium, channel, "pl", "tmcstudio.app/r/a");
      expect(text).toContain("Rondo 4v2");
      expect(text).not.toMatch(/Skanuj|10 × 10|Zawodnicy/);
    }
  });

  it("writes the goal in the chosen language and fits the network", () => {
    expect(caption(drill, "instagram", "es", "l")).toContain("Orientación y percepción");
    expect(caption(drill, "instagram", "en", "l")).not.toContain("Skanuj");
    expect(caption(drill, "x", "pl", "tmcstudio.app/r/rondo-4v2-x").length).toBeLessThanOrEqual(maxLength("x"));
  });

  it("leads to the published page", () => {
    expect(drillPage(drill)).toBe("https://rondopedia.com/pl/ronda/rondo-4v2/");
    expect(isTarget(drillPage(drill))).toBe(true);
  });
});
