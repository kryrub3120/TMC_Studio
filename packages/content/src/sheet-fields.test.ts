import { describe, expect, it } from "vitest";
import {
  normalizeLabel,
  splitLabels,
  parseStatus,
  parseAccess,
  parseDrillCode,
  createSlug,
  parseList,
  parseSteps,
  parseRoles,
  parseDuration,
  createDictionaryLookup,
} from "./sheet-fields.js";

describe("sheet-fields", () => {
  const terms = [
    { list: "test", code: "test_code", label_pl: "test label" },
    { list: "test", code: "other_code", label_pl: "other label" },
  ];
  const dictionary = createDictionaryLookup(terms);

  describe("normalizeLabel", () => {
    it("normalizes case and whitespace", () => {
      expect(normalizeLabel("  TEST  LABEL  ")).toBe("test label");
    });

    it("handles Polish diacritics", () => {
      expect(normalizeLabel("ĄĆĘŁŃÓŚŹŻ")).toBe("ąćęłńóśźż");
    });

    it("normalizes different dash types", () => {
      expect(normalizeLabel("a - b – c — d")).toBe("a-b-c-d");
    });
  });

  describe("parseStatus", () => {
    it("recognizes all known statuses", () => {
      expect(parseStatus("Do klasyfikacji")).toBe("draft");
      expect(parseStatus("w opracowaniu")).toBe("in_progress");
      expect(parseStatus("Gotowe")).toBe("ready");
      expect(parseStatus("Duplikat / odrzucone")).toBe("archived");
    });

    it("returns undefined for unknown status", () => {
      expect(parseStatus("inne")).toBeUndefined();
    });
  });

  describe("parseAccess", () => {
    it("recognizes all known access levels", () => {
      expect(parseAccess("darmowe")).toBe("free");
      expect(parseAccess("premium")).toBe("premium");
    });

    it("returns undefined for unknown access level", () => {
      expect(parseAccess("inne")).toBeUndefined();
    });
  });

  describe("parseDrillCode", () => {
    it("validates proper R-xxx format for rondo", () => {
      expect(parseDrillCode("R-001", "rondo")).toBe("R-001");
      expect(parseDrillCode("A-001", "rondo")).toBeUndefined();
    });

    it("validates proper A-xxx format for auty", () => {
      expect(parseDrillCode("A-001", "throwin")).toBe("A-001");
      expect(parseDrillCode("R-001", "throwin")).toBeUndefined();
    });

    it("rejects malformed codes", () => {
      expect(parseDrillCode("R-1", "rondo")).toBeUndefined();
      expect(parseDrillCode("X-001", "rondo")).toBeUndefined();
      expect(parseDrillCode("", "rondo")).toBeUndefined();
    });
  });

  describe("createSlug", () => {
    it("handles Polish diacritics", () => {
      expect(createSlug("ą ć ę ł ń ó ś ź ż")).toBe("a-c-e-l-n-o-s-z-z");
    });

    it("normalizes multiple spaces and dashes", () => {
      expect(createSlug("  test--label--with---spaces  ")).toBe("test-label-with-spaces");
    });

    it("handles special characters", () => {
      expect(createSlug("test & label (with) special! chars@")).toBe("test-label-with-special-chars");
    });
  });

  describe("splitLabels", () => {
    it("splits on commas and trims whitespace", () => {
      expect(splitLabels("a, b,  c ")).toEqual(["a", "b", "c"]);
    });

    it("handles empty elements", () => {
      expect(splitLabels("a, , b, ")).toEqual(["a", "b"]);
    });
  });

  describe("parseList", () => {
    it("prefers semicolons and newlines over commas", () => {
      expect(parseList("a;b\nc")).toEqual({
        items: ["a", "b", "c"],
        usedCommaFallback: false,
      });

      expect(parseList("a, b, c")).toEqual({
        items: ["a", "b", "c"],
        usedCommaFallback: true,
      });
    });

    it("handles empty string", () => {
      expect(parseList("")).toEqual({
        items: [],
        usedCommaFallback: false,
      });
    });
  });

  describe("parseSteps", () => {
    it("parses numbered steps", () => {
      expect(parseSteps("1) first 2) second")).toEqual([
        { n: 1, body: "first" },
        { n: 2, body: "second" },
      ]);
    });

    it("handles missing numbering", () => {
      expect(parseSteps("just some text")).toEqual([]);
    });

    it("handles empty string", () => {
      expect(parseSteps("")).toEqual([]);
    });
  });

  describe("parseRoles", () => {
    it("parses role format with various dashes", () => {
      expect(parseRoles("7 - role1; 8 – role2; 9 — role3")).toEqual([
        { no: "7", task: "role1" },
        { no: "8", task: "role2" },
        { no: "9", task: "role3" },
      ]);
    });

    it("handles missing number", () => {
      expect(parseRoles("just some text")).toEqual([]);
    });

    it("handles empty string", () => {
      expect(parseRoles("")).toEqual([]);
    });
  });

  describe("parseDuration", () => {
    it("parses minutes with various formats", () => {
      expect(parseDuration("2.5 min")).toMatchObject({
        work_min: 2.5,
        rest_min: null,
      });

      expect(parseDuration("2–3 min")).toMatchObject({
        work_min: 3,
        rest_min: null,
      });
    });

    it("parses seconds", () => {
      expect(parseDuration("30 sek")).toMatchObject({
        work_min: 0.5,
        rest_min: null,
      });
    });

    it("parses work/rest durations", () => {
      expect(parseDuration("2 min / 30 sek")).toMatchObject({
        work_min: 2,
        rest_min: 0.5,
      });
    });

    it("handles invalid input", () => {
      expect(parseDuration("invalid")).toMatchObject({
        work_min: null,
        rest_min: null,
      });
    });
  });

  describe("createDictionaryLookup", () => {
    it("finds known label", () => {
      expect(dictionary("test", "test label")).toBe("test_code");
    });

    it("returns undefined for unknown label", () => {
      expect(dictionary("test", "unknown")).toBeUndefined();
    });
  });
});