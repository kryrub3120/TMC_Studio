import type {
  Access,
  DefenceDetails,
  DrillStatus,
  Library,
  RondoDetails,
  ThrowinDetails,
} from "./index.js";
import {
  createSlug,
  parseAccess,
  parseDrillCode,
  parseDuration,
  parseList,
  parseRoles,
  parseStatus,
  parseSteps,
  splitLabels,
  type DictionaryLookup,
} from "./sheet-fields.js";

export type SheetRow = Readonly<Record<string, string | null | undefined>>;

export interface SheetIssue {
  field: string;
  code:
    | "invalid_id"
    | "required"
    | "unknown_label"
    | "invalid_value"
    | "extra_goal_tag"
    | "comma_list";
  value?: string;
}

type ParsedDetails<T> = { [K in Exclude<keyof T, "drill_id">]: T[K] | null };

interface ParsedDrillFields {
  code: string;
  status: DrillStatus;
  access: Access | null;
  main_goal: string;
  extra_goals: string[];
  age_groups: string[];
  level: string | null;
  innovation: string | null;
  tags: string[];
  diagram: string | null;
  video_url: string | null;
  area: string | null;
  equipment: string | null;
  duration_note: string | null;
  setup: string | null;
  roles: ReturnType<typeof parseRoles>;
  signal: string | null;
  coaching_points: string[];
  mistakes: string[];
  easier: string[];
  harder: string[];
  variants: string[];
  safety: string | null;
  practice: string | null;
  translations: Record<
    "pl" | "en" | "es",
    {
      title: string | null;
      slug: string | null;
      description: string | null;
      steps: ReturnType<typeof parseSteps>;
    }
  >;
}

export type ParsedDrillRow = ParsedDrillFields &
  (
    | { library: "rondo"; details: ParsedDetails<RondoDetails> }
    | { library: "throwin"; details: ParsedDetails<ThrowinDetails> }
    | { library: "defence"; details: ParsedDetails<DefenceDetails> }
  );

export type DrillRowResult = { rowNumber: number; warnings: SheetIssue[] } & (
  | { kind: "parsed"; row: ParsedDrillRow }
  | { kind: "skipped" }
  | { kind: "error"; errors: SheetIssue[] }
);

/** Parse one CSV data row keyed by sheet headers. Dictionary terms come from dictionary_terms. */
export function parseDrillRow(
  input: SheetRow,
  library: Library,
  dictionary: DictionaryLookup,
  rowNumber: number,
): DrillRowResult {
  const result = inspectDrillRow(input, library, dictionary, rowNumber);
  if (result.kind !== "error") return result;
  return { kind: "error", rowNumber, warnings: result.warnings, errors: result.errors };
}

/** Keep partial fields for editorial checks only. Import must use parseDrillRow. */
export function inspectDrillRow(
  input: SheetRow,
  library: Library,
  dictionary: DictionaryLookup,
  rowNumber: number,
): DrillRowResult & ({ kind: "skipped" } | { row: ParsedDrillRow }) {
  const warnings: SheetIssue[] = [];
  const errors: SheetIssue[] = [];
  const get = (field: string) => input[field]?.trim() ?? "";
  const optional = (field: string) => get(field) || null;
  const requireField = (field: string, value: string) => {
    if (!value) errors.push({ field, code: "required" });
  };

  const rawId = get("ID");
  const code = parseDrillCode(rawId, library);
  if (!code) {
    warnings.push({ field: "ID", code: "invalid_id", value: rawId });
    return { kind: "skipped", rowNumber, warnings };
  }

  const mapValue = <T>(
    field: string,
    value: string,
    lookup: (value: string) => T | undefined,
  ) => {
    if (!value) return null;
    const mapped = lookup(value);
    if (mapped === undefined)
      errors.push({ field, code: "unknown_label", value });
    return mapped ?? null;
  };
  const mapCell = (field: string, list: string) =>
    mapValue(field, get(field), (value) => dictionary(list, value));

  const parseNumber = (field: string, min: number, max: number) => {
    const value = get(field);
    if (!value) return null;
    const number = Number(value);
    if (/^\d+$/.test(value) && number >= min && number <= max) return number;
    errors.push({ field, code: "invalid_value", value });
    return null;
  };

  const list = (field: string) => {
    const value = get(field);
    const { items, usedCommaFallback } = parseList(value);
    if (usedCommaFallback) warnings.push({ field, code: "comma_list", value });
    return items;
  };

  const status = mapValue("Status", get("Status"), parseStatus) ?? "draft";
  const access = mapValue("Dostęp", get("Dostęp"), parseAccess);
  const level = mapCell("Poziom", "level");
  const goalList = `${library}_goal`;
  requireField("Cel główny", get("Cel główny"));
  const main_goal = mapCell("Cel główny", goalList);
  const age_groups = splitLabels(get("Wiek")).flatMap((value) => {
    const age = mapValue("Wiek", value, (label) => dictionary("age", label));
    return age === null ? [] : [age];
  });

  const extra_goals: string[] = [];
  const tags: string[] = [];
  for (const label of splitLabels(get("Cele dodatkowe"))) {
    const goal = dictionary(goalList, label);
    if (goal !== undefined) {
      extra_goals.push(goal);
    } else {
      tags.push(label);
      warnings.push({
        field: "Cele dodatkowe",
        code: "extra_goal_tag",
        value: label,
      });
    }
  }

  const rondo = library === "rondo";
  const descriptionField = rondo
    ? "Opis i zasady (PL)"
    : "Przebieg krok po kroku (PL)";
  const diagramField = rondo
    ? "Diagram (plik / link)"
    : "Diagram TMC Studio (link / ID)";
  const titlePl = optional("Nazwa PL");
  const descriptionPl = optional(descriptionField);
  const diagram = optional(diagramField);
  if (status === "ready") {
    requireField("Nazwa PL", titlePl ?? "");
    requireField(descriptionField, descriptionPl ?? "");
    requireField("Wiek", get("Wiek"));
    requireField("Poziom", get("Poziom"));
    requireField("Dostęp", get("Dostęp"));
    requireField(diagramField, diagram ?? "");
  }

  const translate = (
    title: string | null,
    description: string | null,
    steps: ParsedDrillFields["translations"]["pl"]["steps"] = [],
  ) => ({
    title,
    slug: title ? createSlug(title) || null : null,
    description,
    steps,
  });
  const sequenceEn = optional("Sequence step by step (EN)");
  const setup = optional("Ustawienie wyjściowe");
  const { duration_note, ...duration } = parseDuration(
    get("Czas (seria / przerwa)"),
  );

  const fields: ParsedDrillFields = {
    code,
    status,
    access,
    main_goal: main_goal ?? "",
    age_groups: [...new Set(age_groups)],
    level,
    innovation: mapCell("Innowacyjność", "innovation"),
    extra_goals: [...new Set(extra_goals)],
    tags: [...new Set(tags)],
    diagram,
    video_url: optional("Wideo (link)"),
    area: optional("Wymiary pola"),
    equipment: optional("Sprzęt"),
    duration_note,
    setup,
    roles: parseRoles(setup ?? ""),
    signal: optional("Sygnał (kod)"),
    coaching_points: list("Punkty coachingowe"),
    mistakes: list("Typowe błędy"),
    easier: list("Progresja – łatwiej"),
    harder: list("Progresja – trudniej"),
    variants: list("Warianty / decyzje"),
    safety: optional("Zabezpieczenie (druga piłka, asekuracja)"),
    practice: optional("Ćwiczenie treningowe (jak trenować)"),
    translations: {
      pl: translate(
        titlePl,
        descriptionPl,
        rondo ? [] : parseSteps(descriptionPl ?? ""),
      ),
      en: translate(
        optional("Name EN"),
        rondo ? optional("Description and rules (EN)") : sequenceEn,
        parseSteps(sequenceEn ?? ""),
      ),
      es: translate(optional("Nazwa ES (opcjonalnie)"), null),
    },
  };
  if (titlePl && !fields.translations.pl.slug) {
    errors.push({ field: "Nazwa PL", code: "invalid_value", value: titlePl });
  }

  const parseFormat = () => {
    const format = optional("Format");
    if (format && !/^\d+(\+\d+)?v\d+(\+\d+)?$/.test(format)) {
      errors.push({ field: "Format", code: "invalid_value", value: format });
    }
    return format;
  };

  let row: ParsedDrillRow;
  if (library === "rondo") {
    row = {
      ...fields,
      library,
      details: {
        format: parseFormat(),
        rondo_type: mapCell("Rodzaj ronda", "rondo_type"),
        positional: mapCell("Pozycyjne?", "positional"),
        players: parseNumber("Liczba graczy", 2, 30),
        field_shape: mapCell("Kształt pola", "field_shape"),
        ...duration,
      },
    };
    for (const field of ["Format", "Rodzaj ronda", "Liczba graczy"])
      requireField(field, get(field));
  } else if (library === "defence") {
    row = {
      ...fields,
      library,
      details: {
        phase: mapCell("Dział", "defence_phase"),
        unit: mapCell("Formacja", "defence_unit"),
        format: parseFormat(),
        players: parseNumber("Liczba graczy", 2, 30),
        ...duration,
      },
    };
    for (const field of ["Dział", "Formacja", "Liczba graczy"])
      requireField(field, get(field));
  } else {
    row = {
      ...fields,
      library,
      details: {
        zone: mapCell("Strefa", "zone"),
        side: mapCell("Strona", "side"),
        solution_type: mapCell("Rodzaj rozwiązania", "solution_type"),
        throw_direction: mapCell("Kierunek wrzutu", "throw_direction"),
        players_in_action: parseNumber("Zawodnicy w akcji", 1, 11),
      },
    };
    for (const field of ["Strefa", "Strona", "Rodzaj rozwiązania"])
      requireField(field, get(field));
  }

  return errors.length
    ? { kind: "error", rowNumber, warnings, errors, row }
    : { kind: "parsed", rowNumber, warnings, row };
}
