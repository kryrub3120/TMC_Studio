import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { SupabaseClient } from '@supabase/supabase-js';
import { renderBoardSvg, type BoardSvgOptions } from '@tmc/board-svg';
import { validateBoardDocument, type BoardDocument } from '@tmc/core';
import type { Database, DrillTranslationFile, Json, ParsedDrillRow, SheetRow, TablesInsert } from '@tmc/content';
import { boardFilePath, localizedDrill, projectId, readBoardFile } from './input.ts';

type Client = SupabaseClient<Database>;
type DatabaseResult<T> = { data: T; error: { message: string; code?: string } | null };

/** Injected, because the PNG renderer is native and must stay out of the Netlify function bundle. */
export type RenderPng = (board: BoardDocument, options: BoardSvgOptions) => Uint8Array;

export class SlugConflictError extends Error {}

export async function readResult<T>(operation: string, query: PromiseLike<DatabaseResult<T>>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`${operation}: błąd Supabase${error.code ? ` (${error.code})` : ''}.`);
  return data;
}

export function changed<T extends object>(previous: T | null | undefined, desired: object): boolean {
  return !previous || Object.entries(desired).some(([key, value]) =>
    !isDeepStrictEqual(previous[key as keyof T], value),
  );
}

function ogPath(thumb: string) {
  return thumb.replace(/\.svg$/, '.png');
}

export async function planRow(
  db: Client,
  row: ParsedDrillRow,
  source: SheetRow,
  rowNumber: number | null,
  translations: ReadonlyMap<string, DrillTranslationFile>,
  reslug: boolean,
  /** Diagram drawn in TMC Admin. It replaces the lookup of row.diagram. */
  drawnBoard?: BoardDocument,
) {
  const old = await readResult('Ćwiczenie', db.from('drills')
    .select('*, rondo_details(*), throwin_details(*), defence_details(*), drill_assets(*), drill_editorial(*), drill_translations(*)')
    .eq('code', row.code).maybeSingle());
  const oldContents = old
    ? await readResult('Treści ćwiczenia', db.from('drill_contents').select('*').eq('drill_id', old.id))
    : [];
  const boardFile = row.diagram ? boardFilePath(row.diagram) : null;
  const sourceId = row.diagram && !boardFile ? projectId(row.diagram) : null;
  const access = row.access ?? old?.access ?? 'free';
  const premium = access === 'premium';
  const downgrade = old?.access === 'free' && premium;
  let board: BoardDocument | undefined;
  let document = null;
  let svg: string | undefined;
  let thumb: string | null = null;
  const warnings: string[] = [];
  if (drawnBoard || sourceId || boardFile) {
    // Sample drills keep their board in the repository instead of a TMC Studio project.
    const project = drawnBoard ? { document: drawnBoard as unknown as Json } : boardFile
      ? { document: await readBoardFile(boardFile) as Json }
      : await readResult('Projekt TMC Studio', db.from('projects')
        .select('document').eq('id', sourceId ?? '').maybeSingle());
    document = project?.document ?? null;
    const validation = validateBoardDocument(document);
    if (!project || !validation.ok) {
      throw new Error(project ? validation.errors.join(', ') : 'Nie znaleziono projektu TMC Studio.');
    }
    warnings.push(...validation.warnings);
    board = document as unknown as BoardDocument;
    svg = renderBoardSvg(board, { library: row.library, setupOnly: premium, stepIndex: 0 });
    const hash = createHash('sha256').update(svg).digest('hex').slice(0, 24);
    thumb = `${row.library}/${row.code}/${access}-${hash}.svg`;
  }

  const publicDrill = {
    library: row.library, code: row.code, access, status: row.status, age_groups: row.age_groups,
    main_goal: row.main_goal, extra_goals: row.extra_goals, level: row.level, innovation: row.innovation,
    has_video: Boolean(row.video_url), thumb_path: thumb,
  } satisfies TablesInsert<'drills'>;

  const details = row.library === 'rondo' ? {
    table: 'rondo_details' as const,
    desired: { ...row.details, format: row.details.format!, players: row.details.players!, rondo_type: row.details.rondo_type! },
    changed: changed(old?.rondo_details, row.details),
  } : row.library === 'defence' ? {
    table: 'defence_details' as const,
    desired: { ...row.details, phase: row.details.phase!, unit: row.details.unit!, players: row.details.players! },
    changed: changed(old?.defence_details, row.details),
  } : {
    table: 'throwin_details' as const,
    desired: { ...row.details, zone: row.details.zone!, side: row.details.side!, solution_type: row.details.solution_type! },
    changed: changed(old?.throwin_details, row.details),
  };
  const assets = { source_project_id: sourceId, board_document: document, video_url: row.video_url };
  const editorial = {
    source_note: source['Źródło / inspiracja']?.trim() || null,
    notes: (source['Notatki'] ?? source['Notatki / obserwacje'])?.trim() || null,
    sheet_row: rowNumber,
  };

  const localized = [];
  for (const locale of ['pl', 'en', 'es'] as const) {
    const previous = old?.drill_translations.find((item) => item.locale === locale);
    const previousContent = oldContents?.find((item) => item.locale === locale);
    const result = localizedDrill(row, locale, translations.get(`${row.code}.${locale}`), {
      translation: previous, content: previousContent,
    }, reslug, Boolean(old?.published_at), premium);
    if (!result) {
      if (row.status === 'ready') warnings.push(`${locale}: brak tłumaczenia.`);
      continue;
    }
    if (result.missing.length) warnings.push(`${locale}: brakuje ${result.missing.join(', ')}.`);
    const publicText = {
      ...result.translation,
      ...(downgrade && !translations.has(`${row.code}.${locale}`) ? { summary: result.translation.title } : {}),
    };
    localized.push({
      publicText,
      content: result.content,
      publicChanged: changed(previous, publicText),
      contentChanged: changed(previousContent, result.content),
      oldSlug: previous && previous.slug !== publicText.slug && old?.published_at ? previous.slug : null,
    });
  }

  return {
    old, publicDrill, details, assets, editorial, localized, warnings, downgrade, board, svg, thumb,
    parentChanged: changed(old, publicDrill),
    assetsChanged: changed(old?.drill_assets, assets),
    editorialChanged: changed(old?.drill_editorial, editorial),
    imagesChanged: thumb !== old?.thumb_path && Boolean(thumb),
  };
}

export type ImportPlan = Awaited<ReturnType<typeof planRow>>;

export function hasChanges(plan: ImportPlan): boolean {
  return plan.parentChanged || plan.details.changed || plan.assetsChanged || plan.editorialChanged
    || plan.imagesChanged || plan.localized.some((item) => item.publicChanged || item.contentChanged);
}

export async function verifySlugs(db: Client, plans: readonly ImportPlan[]) {
  const proposed = new Map<string, string>();
  for (const plan of plans) {
    for (const item of plan.localized) {
      if (!item.publicChanged) continue;
      const { locale, slug } = item.publicText;
      const key = `${locale}/${slug}`;
      const code = plan.publicDrill.code;
      if (proposed.has(key)) throw new SlugConflictError(`Powtórzony slug ${locale} w wierszach ${code} i ${proposed.get(key)}.`);
      proposed.set(key, code);
      for (const [label, result] of await Promise.all([
        readResult('Slug', db.from('drill_translations').select('drill_id').eq('locale', locale).eq('slug', slug)).then((result) => ['slug', result] as const),
        readResult('Alias', db.from('drill_slug_aliases').select('drill_id').eq('locale', locale).eq('old_slug', slug)).then((result) => ['alias', result] as const),
      ])) {
        if (result?.some((match) => match.drill_id !== plan.old?.id)) {
          throw new SlugConflictError(`${code}: ${label} jest już używany dla języka ${locale}.`);
        }
      }
    }
  }
}

export async function applyRow(db: Client, plan: ImportPlan, renderPng: RenderPng) {
  if (!hasChanges(plan)) return;
  const { old, publicDrill, details, assets, editorial, localized, board, svg, thumb } = plan;
  // A new drill stays private until its dependent rows and images are ready.
  const drillId = old?.id ?? (await readResult('Nowe ćwiczenie', db.from('drills')
    .insert({ library: publicDrill.library, code: publicDrill.code, main_goal: publicDrill.main_goal, access: publicDrill.access })
    .select('id').single()))?.id;
  if (!drillId) throw new Error('Supabase nie zwrócił ID ćwiczenia.');

  const images = db.storage.from('content-thumbs');
  // Unpublish before replacing public Free images/text with Premium equivalents.
  if (old?.status === 'ready' && (plan.downgrade || publicDrill.status !== 'ready')) {
    await readResult('Ukrycie ćwiczenia', db.from('drills').update({ status: 'draft' }).eq('id', drillId));
  }
  if (plan.downgrade) {
    const prefix = `${publicDrill.library}/${publicDrill.code}`;
    // Delete earlier versions too. They were public when the exercise was Free.
    for (;;) {
      const files = await readResult('Darmowe obrazy', images.list(prefix, { search: 'free-', limit: 100 }));
      const freeFiles = files?.filter((file) => file.name.startsWith('free-')) ?? [];
      if (freeFiles.length === 0) break;
      await readResult('Usunięcie darmowych obrazów', images.remove(freeFiles.map((file) => `${prefix}/${file.name}`)));
    }
  }
  if (thumb && svg && board && plan.imagesChanged) {
    const png = renderPng(board, {
      library: publicDrill.library, stepIndex: 0, setupOnly: publicDrill.access === 'premium',
    });
    await readResult('Miniatura', images.upload(thumb, svg, { contentType: 'image/svg+xml', upsert: true }));
    await readResult('Obraz OG', images.upload(ogPath(thumb), png, { contentType: 'image/png', upsert: true }));
  }
  if (details.changed) {
    if (details.table === 'rondo_details') {
      await readResult('Szczegóły ronda', db.from('rondo_details').upsert({ drill_id: drillId, ...details.desired }));
    } else if (details.table === 'defence_details') {
      await readResult('Szczegóły obrony', db.from('defence_details').upsert({ drill_id: drillId, ...details.desired }));
    } else {
      await readResult('Szczegóły autu', db.from('throwin_details').upsert({ drill_id: drillId, ...details.desired }));
    }
  }
  if (plan.assetsChanged) {
    await readResult('Diagram', db.from('drill_assets').upsert({ drill_id: drillId, ...assets }));
  }
  if (plan.editorialChanged) {
    await readResult('Metadane importu', db.from('drill_editorial').upsert({ drill_id: drillId, ...editorial }));
  }
  for (const item of localized) {
    const { publicText, content, oldSlug } = item;
    if (oldSlug) {
      await readResult('Alias adresu', db.from('drill_slug_aliases').upsert(
        { drill_id: drillId, locale: publicText.locale, old_slug: oldSlug },
        { onConflict: 'locale,old_slug', ignoreDuplicates: true },
      ));
    }
    if (item.publicChanged) {
      await readResult('Tłumaczenie', db.from('drill_translations').upsert(
        { ...publicText, drill_id: drillId }, { onConflict: 'drill_id,locale' },
      ));
    }
    if (item.contentChanged) {
      await readResult('Treść', db.from('drill_contents').upsert(
        { ...content, drill_id: drillId }, { onConflict: 'drill_id,locale' },
      ));
    }
  }
  if (!old || plan.parentChanged) {
    await readResult('Zapis ćwiczenia', db.from('drills').update(publicDrill).eq('id', drillId));
  }
}
