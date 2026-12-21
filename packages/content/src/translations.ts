/**
 * Translation files for drills (task C3-5): `content/translations/{code}.{locale}.json`.
 *
 * The sheet holds the full Polish text and only the English title and description/sequence.
 * A translation file carries every translatable field for one drill in one language (en or es).
 * The import (C3-2) joins the sheet row with these files and sets `is_complete` only when
 * `missingTranslationFields` returns nothing.
 *
 * The repository is public: files for Premium drills are NOT committed here. They live in the
 * private Drive folder "TMC Centrum sterowania/Tłumaczenia Premium" with the same file names,
 * and the import reads them with `--translations <dir>` (see docs/content-sites/TASKS.md, C3-5).
 */
import type { SheetRole, SheetStep } from './sheet-fields.js';

export const TRANSLATION_LOCALES = ['en', 'es'] as const;
export type TranslationLocale = (typeof TRANSLATION_LOCALES)[number];

const TEXT_FIELDS = [
  'title', 'summary', 'description', 'setup', 'signal', 'area', 'equipment',
  'duration_note', 'safety', 'practice', 'seo_title', 'seo_description',
] as const;
const LIST_FIELDS = ['coaching_points', 'mistakes', 'easier', 'harder', 'variants', 'tags'] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type ListField = (typeof LIST_FIELDS)[number];

export type DrillTranslationFile = {
  code: string;
  locale: TranslationLocale;
  steps?: SheetStep[];
  roles?: SheetRole[];
} & Partial<Record<TextField, string>> & Partial<Record<ListField, string[]>>;

/** The Polish source of one drill, as parsed from the sheet (only the translatable parts). */
export type DrillSourceText = Partial<Record<TextField, string | null>> &
  Partial<Record<ListField, readonly string[]>> & {
    steps?: readonly SheetStep[];
    roles?: readonly SheetRole[];
  };

const KNOWN_FIELDS = new Set<string>(['code', 'locale', 'steps', 'roles', ...TEXT_FIELDS, ...LIST_FIELDS]);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isTextList = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText);

/** Checks the shape of a parsed JSON file. Returns error messages; empty means valid. */
export function validateTranslationFile(value: unknown, fileName?: string): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return ['file must hold a JSON object'];
  const file = value as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof file.code !== 'string' || !/^[RAD]-\d{3}$/.test(file.code)) errors.push('code must look like R-001, A-001 or D-001');
  if (!(TRANSLATION_LOCALES as readonly unknown[]).includes(file.locale)) errors.push('locale must be en or es');
  if (fileName && errors.length === 0
    && !fileName.endsWith(`${file.code}.${file.locale}.json`)) {
    errors.push(`file name must be ${file.code}.${file.locale}.json`);
  }
  for (const key of Object.keys(file)) if (!KNOWN_FIELDS.has(key)) errors.push(`unknown field: ${key}`);
  for (const key of TEXT_FIELDS) if (key in file && !isText(file[key])) errors.push(`${key} must be non-empty text`);
  for (const key of LIST_FIELDS) if (key in file && !isTextList(file[key])) errors.push(`${key} must be a list of non-empty texts`);
  if ('steps' in file) {
    const ok = Array.isArray(file.steps) && file.steps.every((step, i) =>
      typeof step === 'object' && step !== null && (step as SheetStep).n === i + 1 && isText((step as SheetStep).body));
    if (!ok) errors.push('steps must be [{ n: 1, body }, { n: 2, body }, …]');
  }
  if ('roles' in file) {
    const ok = Array.isArray(file.roles) && file.roles.every((role) =>
      typeof role === 'object' && role !== null && isText((role as SheetRole).no) && isText((role as SheetRole).task));
    if (!ok) errors.push('roles must be [{ no, task }, …]');
  }
  return errors;
}

/**
 * Fields that are filled in Polish but missing (or shorter, for lists) in the translation.
 * Empty result = the translation is complete for this drill.
 */
export function missingTranslationFields(source: DrillSourceText, translation: DrillTranslationFile): string[] {
  const missing: string[] = [];
  for (const key of TEXT_FIELDS) if (isText(source[key]) && !isText(translation[key])) missing.push(key);
  for (const key of LIST_FIELDS) {
    if ((source[key]?.length ?? 0) > (translation[key]?.length ?? 0)) missing.push(key);
  }
  if ((source.steps?.length ?? 0) !== (translation.steps?.length ?? 0)) missing.push('steps');
  if ((source.roles?.length ?? 0) !== (translation.roles?.length ?? 0)) missing.push('roles');
  return missing;
}
