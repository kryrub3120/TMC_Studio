import { describe, expect, it } from "vitest";
import { sectionsFor } from "./roles";
import { fromLocalInput, isCode, isTarget, statusOf, suggestCode, toLocalInput, weekOf } from "./socialData";

describe("social media", () => {
  it("suggests a readable code that is free", () => {
    expect(suggestCode("Wyjście za plecy", "instagram", [])).toBe("wyjscie-za-plecy-ig");
    expect(suggestCode("Łuk", "tiktok", ["luk-tt"])).toBe("luk-tt-2");
    expect(suggestCode("", "x", [])).toBe("post-x");
    expect(isCode(suggestCode("a".repeat(90), "rondopedia", []))).toBe(true);
  });

  it("allows only our own pages as a destination", () => {
    for (const good of ["/", "/board", "/a/0123", "https://rondopedia.com/pl/"]) expect(isTarget(good)).toBe(true);
    for (const bad of ["", "//evil.example", "https://evil.example", "/x?y=1", "https://rondopedia.com.evil.example/"]) expect(isTarget(bad)).toBe(false);
  });

  it("says what a post still needs", () => {
    const now = new Date("2027-01-13T12:00:00Z");
    const post = { postedUrl: null, scheduledAt: "2027-01-14T12:00:00Z", caption: "Hi" };
    expect(statusOf(post, now)).toBe("ready");
    expect(statusOf({ ...post, caption: " " }, now)).toBe("no-caption");
    expect(statusOf({ ...post, scheduledAt: "2027-01-12T12:00:00Z" }, now)).toBe("waiting");
    expect(statusOf({ ...post, postedUrl: "https://x.com/a" }, now)).toBe("published");
  });

  it("keeps the week from Monday and the time as typed", () => {
    const week = weekOf(new Date(2027, 0, 17));
    expect([week[0]!.getDate(), week[6]!.getDate()]).toEqual([11, 17]);
    expect(toLocalInput(fromLocalInput("2027-01-13T18:30"))).toBe("2027-01-13T18:30");
    expect(fromLocalInput("")).toBeNull();
  });

  it("is shown to the main admin and the social media role", () => {
    expect(sectionsFor("owner")).toContain("social");
    expect(sectionsFor("social")).toEqual(["social"]);
    for (const role of ["viewer", "support", "content", "newsletter", null] as const) expect(sectionsFor(role)).not.toContain("social");
  });

  it("shows a person with two roles the screens of both", () => {
    expect(sectionsFor(["content", "social"])).toEqual(["social", "drills"]);
    expect(sectionsFor([])).toEqual(["drills"]);
  });
});
