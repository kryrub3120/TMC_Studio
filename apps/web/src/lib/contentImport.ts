/**
 * "Open in TMC Studio" from Rondopedia and Throwinpedia (IMPLEMENTATION_PLAN §7, task C5-6).
 *
 * `/import/drill/:code?lang=pl` reads the drill from the shared Supabase project and opens it as a new
 * exercise project. Row-level security decides what this session may read: free drills are public,
 * Premium content and diagrams come back only for an account with access.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { validateBoardDocument, type BoardDocument, type ExerciseDetails } from '@tmc/core';
import { isDevCloudActive } from './devCloud';
import { supabase } from './supabase';

export type ContentLanguage = 'pl' | 'en' | 'es';

export interface ContentImportRequest {
  kind: 'drill';
  code: string;
  language: ContentLanguage;
}

/** A ready-to-create exercise project. */
export interface ExerciseSeed {
  name: string;
  description: string;
  /** Diagram to copy into the project; null opens an empty pitch. */
  board: BoardDocument | null;
  exerciseDetails: ExerciseDetails;
}

export type ContentImportResult =
  | { status: 'ok'; seed: ExerciseSeed }
  | { status: 'not_found' }
  | { status: 'locked' };

/** Words the builder needs in the user's language (from packages/ui locales). */
export interface ContentImportLabels {
  easier: string;
  harder: string;
  variants: string;
  area: string;
  setup: string;
  playersCount: (count: number) => string;
}

const LANGUAGES: readonly ContentLanguage[] = ['pl', 'en', 'es'];
const DRILL_CODE = /^[ra]-\d{3,4}$/i;

/** Local Supabase address used only by the dev test login (E2E), where the build has no Supabase env. */
export const DEV_CONTENT_URL = 'http://127.0.0.1:54321';

/**
 * Content is read with the app's own client, so Premium follows the TMC Studio session.
 * Builds without Supabase (E2E with the dev test login) read from the local Supabase address instead.
 */
export function contentClient(): SupabaseClient | null {
  if (supabase) return supabase;
  if (!isDevCloudActive()) return null;
  return createClient(DEV_CONTENT_URL, 'dev-content-anon-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function parseContentImportPath(pathname: string, search: string): ContentImportRequest | null {
  const match = /^\/import\/drill\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  let code: string;
  try {
    code = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  if (!DRILL_CODE.test(code)) return null;
  const lang = new URLSearchParams(search).get('lang');
  const language = LANGUAGES.includes(lang as ContentLanguage) ? (lang as ContentLanguage) : 'en';
  return { kind: 'drill', code: code.toUpperCase(), language };
}

interface DrillRow {
  id: string;
  code: string;
  library: 'rondo' | 'throwin';
  access: 'free' | 'premium';
  main_goal: string;
  extra_goals: string[] | null;
  rondo_details: RondoDetails | RondoDetails[] | null;
  throwin_details: ThrowinDetails | ThrowinDetails[] | null;
}

interface RondoDetails {
  format: string;
  rondo_type: string;
  players: number;
  work_min: number | null;
  rest_min: number | null;
  sets: number | null;
}

interface ThrowinDetails {
  solution_type: string;
  players_in_action: number | null;
}

interface TranslationRow {
  locale: ContentLanguage;
  title: string;
  summary: string;
  area: string | null;
  equipment: string | null;
}

interface ContentRow {
  description: string;
  setup: string | null;
  coaching_points: string[] | null;
  easier: string[] | null;
  harder: string[] | null;
  variants: string[] | null;
}

interface TermRow {
  list: string;
  code: string;
  label_pl: string;
  label_en: string;
  label_es: string | null;
}

export interface DrillImportData {
  drill: DrillRow;
  translation: TranslationRow;
  content: ContentRow | null;
  board: unknown;
  terms: TermRow[];
}

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function loadDrillImport(
  client: SupabaseClient,
  request: ContentImportRequest,
): Promise<DrillImportData | null> {
  const drillResult = await client
    .from('drills')
    .select('id,code,library,access,main_goal,extra_goals,rondo_details(format,rondo_type,players,work_min,rest_min,sets),throwin_details(solution_type,players_in_action)')
    .eq('code', request.code)
    .maybeSingle();
  if (drillResult.error) throw drillResult.error;
  const drill = drillResult.data as DrillRow | null;
  if (!drill) return null;

  const translationsResult = await client
    .from('drill_translations')
    .select('locale,title,summary,area,equipment')
    .eq('drill_id', drill.id);
  if (translationsResult.error) throw translationsResult.error;
  const translations = (translationsResult.data ?? []) as TranslationRow[];
  const order = [request.language, ...LANGUAGES.filter((language) => language !== request.language)];
  const translation = order.map((language) => translations.find((row) => row.locale === language)).find(Boolean);
  if (!translation) return null;

  const termCodes = [
    drill.main_goal,
    ...(drill.extra_goals ?? []),
    one(drill.rondo_details)?.rondo_type,
    one(drill.throwin_details)?.solution_type,
  ].filter((code): code is string => Boolean(code));

  const [contentResult, assetResult, termsResult] = await Promise.all([
    client
      .from('drill_contents')
      .select('description,setup,coaching_points,easier,harder,variants')
      .eq('drill_id', drill.id)
      .eq('locale', translation.locale)
      .maybeSingle(),
    client.from('drill_assets').select('board_document').eq('drill_id', drill.id).maybeSingle(),
    client.from('dictionary_terms').select('list,code,label_pl,label_en,label_es').in('code', termCodes),
  ]);
  if (contentResult.error) throw contentResult.error;
  if (assetResult.error) throw assetResult.error;
  if (termsResult.error) throw termsResult.error;

  return {
    drill,
    translation,
    content: (contentResult.data as ContentRow | null) ?? null,
    board: (assetResult.data as { board_document: unknown } | null)?.board_document ?? null,
    terms: (termsResult.data ?? []) as TermRow[],
  };
}

function label(terms: TermRow[], lists: string[], code: string | undefined, language: ContentLanguage): string {
  if (!code) return '';
  const term = terms.find((row) => row.code === code && lists.includes(row.list));
  if (!term) return code;
  if (language === 'pl') return term.label_pl;
  if (language === 'es') return term.label_es || term.label_en;
  return term.label_en;
}

function bullets(items: string[] | null | undefined): string {
  return (items ?? []).filter((item) => item.trim()).map((item) => `• ${item.trim()}`).join('\n');
}

function roundMinutes(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Maps a drill to the exercise fields TMC Studio already has (plan §7, point 2). */
export function buildExerciseSeed(data: DrillImportData, labels: ContentImportLabels): ContentImportResult {
  const { drill, translation, content, terms } = data;
  // Without its content row a Premium drill is still locked for this session (RLS hides it).
  if (!content) return drill.access === 'premium' ? { status: 'locked' } : { status: 'not_found' };

  const language = translation.locale;
  const rondo = one(drill.rondo_details);
  const throwin = one(drill.throwin_details);
  const goalLists = drill.library === 'rondo' ? ['rondo_goal'] : ['throwin_goal'];

  const sets = rondo?.sets ?? null;
  const work = rondo?.work_min ?? null;
  const rest = rondo?.rest_min ?? null;
  const interval = sets && work ? { intervalSets: sets, intervalWorkMinutes: work, intervalRestMinutes: rest ?? 0 } : {};
  // Same formula as the exercise editor: rest only between sets.
  const durationMinutes = sets && work ? roundMinutes(sets * work + Math.max(0, sets - 1) * (rest ?? 0)) : 12;

  const players = rondo
    ? `${rondo.format} (${labels.playersCount(rondo.players)})`
    : throwin?.players_in_action
      ? labels.playersCount(throwin.players_in_action)
      : '';

  const progression = [
    content.easier?.length ? `${labels.easier}:\n${bullets(content.easier)}` : '',
    content.harder?.length ? `${labels.harder}:\n${bullets(content.harder)}` : '',
    content.variants?.length ? `${labels.variants}:\n${bullets(content.variants)}` : '',
  ].filter(Boolean).join('\n\n');

  // "Treść ćwiczenia" in TMC Studio is the project description: summary + rules.
  const description = [translation.summary.trim(), content.description.trim()].filter(Boolean).join('\n\n');
  const organization = [
    translation.area ? `${labels.area}: ${translation.area}` : '',
    content.setup ? `${labels.setup}: ${content.setup}` : '',
  ].filter(Boolean).join('\n\n');

  const board = data.board && validateBoardDocument(data.board).ok ? (data.board as BoardDocument) : null;

  return {
    status: 'ok',
    seed: {
      name: `${drill.code} ${translation.title}`,
      description,
      board,
      exerciseDetails: {
        durationMinutes,
        ...interval,
        players,
        category: rondo
          ? label(terms, ['rondo_type'], rondo.rondo_type, language)
          : label(terms, ['solution_type'], throwin?.solution_type, language),
        objective: [drill.main_goal, ...(drill.extra_goals ?? [])]
          .map((code) => label(terms, goalLists, code, language))
          .filter(Boolean)
          .join(', '),
        organization,
        coachingPoints: bullets(content.coaching_points),
        progression,
        equipment: translation.equipment ?? '',
      },
    },
  };
}

export async function importContentDrill(
  client: SupabaseClient,
  request: ContentImportRequest,
  labels: ContentImportLabels,
): Promise<ContentImportResult> {
  const data = await loadDrillImport(client, request);
  if (!data) return { status: 'not_found' };
  return buildExerciseSeed(data, labels);
}
