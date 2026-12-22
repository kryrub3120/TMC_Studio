import { readFile, readdir } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createSlug,
  missingTranslationFields,
  validateTranslationFile,
  type DrillSourceText,
  type DrillTranslationFile,
  type Library,
  type ParsedDrillRow,
  type SheetRow,
  type TablesInsert,
} from '@tmc/content';
import { parse } from 'csv-parse/sync';

export async function readSheet(path: string) {
  let library: Library | undefined;
  const rows = parse(await readFile(path, 'utf8'), {
    bom: true,
    skip_empty_lines: true,
    columns: (columns: string[]) => {
      const headers = columns.map((column) => column.trim());
      const names = headers.filter(Boolean);
      if (new Set(names).size !== names.length || !['ID', 'Nazwa PL', 'Status'].every((name) => names.includes(name))) {
        throw new Error('CSV musi mieć unikatowe nagłówki, w tym ID, Nazwa PL i Status.');
      }
      const rondo = names.includes('Opis i zasady (PL)');
      const steps = names.includes('Przebieg krok po kroku (PL)');
      if (rondo === steps) throw new Error('Użyj eksportu zakładki „Moje ronda”, „Moje auty” albo „Moja obrona”.');
      // The defending sheet shares the step column with throw-ins; only it has sections („Dział”).
      library = rondo ? 'rondo' : names.includes('Dział') ? 'defence' : 'throwin';
      return headers.map((header) => header || false);
    },
  }) as SheetRow[];
  if (!library) throw new Error('CSV jest pusty.');
  return { library, rows };
}

/** The repository is always read first. Later directories override individual fields. */
export async function readTranslations(repository: string, extraDirectories: readonly string[]) {
  const translations = new Map<string, DrillTranslationFile>();
  for (const directory of [repository, ...extraDirectories]) {
    const files = await readdir(directory, { withFileTypes: true });
    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith('.json')) continue;
      let value: unknown;
      try {
        value = JSON.parse(await readFile(join(directory, file.name), 'utf8'));
      } catch {
        throw new Error(`${file.name}: nie można odczytać JSON.`);
      }
      const issues = validateTranslationFile(value, file.name);
      if (issues.length) throw new Error(`${file.name}: ${issues.join(', ')}`);
      const translation = value as DrillTranslationFile;
      const key = `${translation.code}.${translation.locale}`;
      translations.set(key, { ...translations.get(key), ...translation });
    }
  }
  return translations;
}

/**
 * A diagram cell may name a board JSON committed under `content/`, e.g.
 * `content/samples/boards/R-901.json` for the sample drills. Returns the absolute
 * path, or null when the cell is a TMC Studio link or UUID.
 */
export function boardFilePath(value: string, repositoryRoot?: string): string | null {
  if (!/^content\/[\w./-]+\.json$/.test(value) || value.split('/').includes('..')) return null;
  // Resolved here, not at load time: import.meta.url is empty in the bundled Netlify function.
  const root = repositoryRoot ?? fileURLToPath(new URL('../../', import.meta.url));
  const path = resolve(root, value);
  return path.startsWith(resolve(root, 'content') + sep) ? path : null;
}

export async function readBoardFile(path: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new Error('Nie można odczytać pliku diagramu JSON.');
  }
}

export function projectId(value: string): string {
  const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
  if (uuid.test(value)) return value.toLowerCase();
  const url = URL.canParse(value) ? new URL(value) : null;
  if (url?.origin === 'https://tmcstudio.app' || url?.origin === 'https://www.tmcstudio.app') {
    const candidates = [
      url.searchParams.get('project'), url.searchParams.get('projectId'), url.searchParams.get('id'),
      url.pathname.split('/').filter(Boolean).at(-1), url.hash.slice(1),
    ];
    const id = candidates.find((candidate) => candidate && uuid.test(candidate));
    if (id) return id.toLowerCase();
  }
  throw new Error('Diagram wymaga UUID projektu albo linku do projektu w tmcstudio.app.');
}

export type Translation = Omit<TablesInsert<'drill_translations'>, 'drill_id'>;
export type Content = Omit<TablesInsert<'drill_contents'>, 'drill_id'>;

export function polishSource(row: ParsedDrillRow): DrillSourceText {
  return {
    title: row.translations.pl.title,
    description: row.translations.pl.description,
    steps: row.translations.pl.steps,
    roles: row.roles,
    setup: row.setup,
    signal: row.signal,
    area: row.area,
    equipment: row.equipment,
    duration_note: row.duration_note,
    coaching_points: row.coaching_points,
    mistakes: row.mistakes,
    easier: row.easier,
    harder: row.harder,
    variants: row.variants,
    safety: row.safety,
    practice: row.practice,
    tags: row.tags,
  };
}

export function localizedDrill(
  row: ParsedDrillRow,
  locale: 'pl' | 'en' | 'es',
  file: DrillTranslationFile | undefined,
  existing: { translation?: Translation; content?: Content },
  reslug: boolean,
  locked: boolean,
  premium: boolean,
) {
  const polish = polishSource(row);
  const sheet = row.translations[locale];
  const previous = existing.translation;
  const previousContent = existing.content;
  // Imports without the private directory must keep already imported file-based text.
  if (locale !== 'pl' && premium && !file && previous && previousContent) {
    const missing = missingTranslationFields(polish, {
      ...previous,
      ...previousContent,
      code: row.code,
      locale,
      area: previous.area ?? undefined,
      duration_note: previous.duration_note ?? undefined,
      equipment: previous.equipment ?? undefined,
      seo_title: previous.seo_title ?? undefined,
      seo_description: previous.seo_description ?? undefined,
      setup: previousContent.setup ?? undefined,
      signal: previousContent.signal ?? undefined,
      safety: previousContent.safety ?? undefined,
      practice: previousContent.practice ?? undefined,
      steps: previousContent.steps as DrillTranslationFile['steps'],
      roles: previousContent.roles as DrillTranslationFile['roles'],
    });
    const slug = locked && !reslug ? previous.slug : createSlug(previous.title) || previous.slug;
    const translation: Translation = {
      locale, slug, title: previous.title, summary: previous.summary, area: previous.area,
      duration_note: previous.duration_note, equipment: previous.equipment, tags: previous.tags,
      seo_title: previous.seo_title, seo_description: previous.seo_description, is_complete: !missing.length,
    };
    return { translation, content: previousContent, missing };
  }
  const input = locale === 'pl' ? polish : {
    ...sheet,
    ...file,
  };
  if (!input.title) return null;
  const slug = previous?.slug && locked && !reslug ? previous.slug : createSlug(input.title);
  if (!slug) throw new Error(`Tytuł ${locale} nie daje poprawnego sluga.`);
  const missing = locale === 'pl'
    ? (input.description ? [] : ['description'])
    : missingTranslationFields(polish, Object.fromEntries([
        ['code', row.code],
        ['locale', locale],
        ...Object.entries(input).filter(([, value]) => value != null),
      ]) as DrillTranslationFile);
  const description = input.description ?? '';
  // Public teaser can be supplied explicitly. Never copy Premium instructions into it.
  const summary = file?.summary ?? (premium ? input.title : description.slice(0, 200) || input.title);
  return {
    missing,
    translation: {
      locale, title: input.title, slug, summary,
      area: input.area ?? null, equipment: input.equipment ?? null,
      duration_note: input.duration_note ?? null, tags: [...input.tags ?? []],
      seo_title: input.seo_title ?? null, seo_description: input.seo_description ?? null,
      is_complete: missing.length === 0,
    } satisfies Translation,
    content: {
      locale, description, setup: input.setup ?? null, signal: input.signal ?? null,
      coaching_points: [...input.coaching_points ?? []], mistakes: [...input.mistakes ?? []],
      easier: [...input.easier ?? []], harder: [...input.harder ?? []], variants: [...input.variants ?? []],
      safety: input.safety ?? null, practice: input.practice ?? null,
      steps: input.steps?.map((step) => ({ ...step })) ?? [],
      roles: input.roles?.map((role) => ({ ...role })) ?? [],
    } satisfies Content,
  };
}
