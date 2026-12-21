import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { missingTranslationFields, validateTranslationFile, type DrillTranslationFile } from './translations.js';
import { parseDrillRow } from './sheet-row.js';
import { createDictionaryLookup } from './sheet-fields.js';

const here = dirname(fileURLToPath(import.meta.url));
const translationsDir = join(here, '../../../content/translations');
const migration = readFileSync(join(here, '../../../supabase/migrations/20261210220000_add_content_library.sql'), 'utf8');
const dictionary = createDictionaryLookup(
  [...migration.matchAll(/^\s*\('([a-z_]+)',\s*'([a-z0-9_]+)',\s*\d+,\s*'([^']+)',/gm)]
    .map(([, list, code, label_pl]) => ({ list, code, label_pl })),
);
const fixture = (code: string) => JSON.parse(readFileSync(join(here, '__fixtures__', `${code}.json`), 'utf8'));

describe('translation files', () => {
  const files = readdirSync(translationsDir).filter((name) => name.endsWith('.json'));

  it('exist for the free sample drills in both languages', () => {
    // R-9xx / A-9xx / D-9xx are mock drills for previewing the sites (content/samples), Premium ones included.
    const real = files.filter((name) => !/^[RAD]-9\d\d\./.test(name));
    expect(real.sort()).toEqual(['A-001.en.json', 'A-001.es.json', 'R-001.en.json', 'R-001.es.json']);
  });

  it.each(files)('%s has a valid shape', (name) => {
    expect(validateTranslationFile(JSON.parse(readFileSync(join(translationsDir, name), 'utf8')), name)).toEqual([]);
  });

  it('rejects wrong shapes', () => {
    expect(validateTranslationFile([])).toEqual(['file must hold a JSON object']);
    expect(validateTranslationFile({ code: 'R-1', locale: 'de', title: '', extra: 1 }, 'x.json')).toEqual([
      'code must look like R-001, A-001 or D-001',
      'locale must be en or es',
      'unknown field: extra',
      'title must be non-empty text',
    ]);
    expect(validateTranslationFile({ code: 'A-001', locale: 'es', steps: [{ n: 2, body: 'x' }] })).toEqual([
      'steps must be [{ n: 1, body }, { n: 2, body }, …]',
    ]);
    expect(validateTranslationFile({ code: 'A-001', locale: 'es' }, 'A-001.en.json')).toEqual([
      'file name must be A-001.es.json',
    ]);
  });
});

describe('missingTranslationFields', () => {
  it('reports fields filled in Polish but missing in the translation', () => {
    const source = { title: 'Dziadek', description: 'Opis', coaching_points: ['a', 'b'], steps: [{ n: 1, body: 'x' }] };
    const translation: DrillTranslationFile = { code: 'R-001', locale: 'es', title: 'Rondo', coaching_points: ['a'] };
    expect(missingTranslationFields(source, translation)).toEqual(['description', 'coaching_points', 'steps']);
  });

  it.each([
    ['R-001', 'rondo'],
    ['A-001', 'throwin'],
  ] as const)('%s translations cover every Polish field from the sheet', (code, library) => {
    const result = parseDrillRow(fixture(code), library, dictionary, 2);
    if (result.kind !== 'parsed') throw new Error(`fixture ${code} did not parse`);
    const { row } = result;
    const pl = row.translations.pl;
    const source = {
      title: pl.title, description: pl.description, steps: pl.steps,
      setup: row.setup, roles: row.roles, signal: row.signal, area: row.area, equipment: row.equipment,
      duration_note: row.duration_note, safety: row.safety, practice: row.practice,
      coaching_points: row.coaching_points, mistakes: row.mistakes, easier: row.easier, harder: row.harder,
      variants: row.variants, tags: row.tags,
    };
    for (const locale of ['en', 'es'] as const) {
      const file = JSON.parse(readFileSync(join(translationsDir, `${code}.${locale}.json`), 'utf8')) as DrillTranslationFile;
      expect(missingTranslationFields(source, file), `${code}.${locale}`).toEqual([]);
      expect(file.roles?.map((role) => role.no)).toEqual(row.roles.length ? row.roles.map((role) => role.no) : undefined);
    }
  });
});
