import type { Access, DictionaryTerm, DrillStatus, Library } from "./index.js";

export function normalizeLabel(value: string): string {
  return value
    .normalize("NFC")
    .trim()
    .toLocaleLowerCase("pl")
    .replace(/\s*[-–—]\s*/g, "-")
    .replace(/\s+/g, " ");
}

const statuses = new Map<string, DrillStatus>([
  ["do klasyfikacji", "draft"],
  ["w opracowaniu", "in_progress"],
  ["gotowe", "ready"],
  ["duplikat / odrzucone", "archived"],
]);

const accessLevels = new Map<string, Access>([
  ["darmowe", "free"],
  ["premium", "premium"],
]);

export function parseStatus(value: string): DrillStatus | undefined {
  return statuses.get(normalizeLabel(value));
}

export function parseAccess(value: string): Access | undefined {
  return accessLevels.get(normalizeLabel(value));
}

const codePatterns: Record<Library, RegExp> = {
  rondo: /^R-[0-9]{3}$/,
  throwin: /^A-[0-9]{3}$/,
  defence: /^D-[0-9]{3}$/,
};

export function parseDrillCode(
  value: string,
  library: Library,
): string | undefined {
  const code = value.trim();
  return codePatterns[library].test(code) ? code : undefined;
}

export function createSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function createDictionaryLookup(
  terms: readonly Pick<DictionaryTerm, "list" | "code" | "label_pl">[],
) {
  const lists = new Map<string, Map<string, string>>();
  for (const { list, code, label_pl } of terms) {
    const labels = lists.get(list) ?? new Map<string, string>();
    const label = normalizeLabel(label_pl);
    const previous = labels.get(label);
    if (previous !== undefined && previous !== code) {
      throw new Error(`Ambiguous dictionary label in ${list}: ${label_pl}`);
    }
    labels.set(label, code);
    lists.set(list, labels);
  }
  return (list: string, label: string): string | undefined =>
    lists.get(list)?.get(normalizeLabel(label));
}

export type DictionaryLookup = ReturnType<typeof createDictionaryLookup>;

export function splitLabels(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseList(value: string): {
  items: string[];
  usedCommaFallback: boolean;
} {
  const text = value.trim();
  const usedCommaFallback = !/[;\r\n]/.test(text) && /,[ \t]+/.test(text);
  const separator = usedCommaFallback ? /,[ \t]+/ : /[;\r\n]+/;
  return {
    items: text
      .split(separator)
      .map((part) => part.trim())
      .filter(Boolean),
    usedCommaFallback,
  };
}

export interface SheetStep {
  n: number;
  body: string;
}

export function parseSteps(value: string): SheetStep[] {
  const markers = [...value.matchAll(/(?:^|\s)([1-9]\d*)\)[ \t]*/g)];
  return markers.flatMap((marker, index) => {
    const n = Number(marker[1]);
    const body = value
      .slice(marker.index + marker[0].length, markers[index + 1]?.index)
      .trim();
    return Number.isSafeInteger(n) && body ? [{ n, body }] : [];
  });
}

export interface SheetRole {
  no: string;
  task: string;
}

export function parseRoles(value: string): SheetRole[] {
  return value.split(";").flatMap((part) => {
    // The setup can start with an introductory note, e.g. "jak w A1:".
    const match = part
      .trim()
      .match(/(?:^|:\s*)(\d+(?:(?:\s+i\s+|\s*,\s*)\d+)*)\s*[-–—]\s*(\S[^]*)/iu);
    return match ? [{ no: match[1], task: match[2].trim() }] : [];
  });
}

function parseMinutes(value: string): number | null {
  const match = value.match(
    /(\d+(?:[,.]\d+)?)\s*(?:[-–—]\s*(\d+(?:[,.]\d+)?))?\s*(min(?:ut[ay]?)?|s(?:ek(?:und[ay]?)?)?)?\b/i,
  );
  if (!match) return null;
  const first = Number(match[1].replace(",", "."));
  const last = Number((match[2] ?? match[1]).replace(",", "."));
  const minutes =
    Math.max(first, last) / (match[3]?.toLowerCase().startsWith("s") ? 60 : 1);
  // Match NUMERIC(4,1) in rondo_details.
  const rounded = Math.round(minutes * 10) / 10;
  return Number.isFinite(rounded) && rounded <= 999.9 ? rounded : null;
}

export function parseDuration(value: string) {
  const duration_note = value.trim() || null;
  const [work = "", rest = ""] = (duration_note ?? "").split("/");
  const setsMatch = work.match(/^\s*(\d+)\s*[x×]\s*/i);
  const sets = Number(setsMatch?.[1]);
  return {
    work_min: parseMinutes(setsMatch ? work.slice(setsMatch[0].length) : work),
    rest_min: parseMinutes(rest),
    sets: sets >= 1 && sets <= 32767 ? sets : null,
    duration_note,
  };
}
