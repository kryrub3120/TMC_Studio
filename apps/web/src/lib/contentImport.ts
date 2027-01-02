/**
 * "Open in TMC Studio" from Rondopedia, Throwinpedia and Defensopedia (IMPLEMENTATION_PLAN §7, task C5-6).
 *
 * `/import/drill/:code?lang=pl` reads the drill from the shared Supabase project and opens it as a new
 * exercise project. Row-level security decides what this session may read: free drills are public,
 * Premium content and diagrams come back only for an account with access.
 *
 * `/import/plan/:id?lang=pl` opens a saved training plan as a session (decision D6). The plan belongs
 * to the account, so it needs the same account signed in to TMC Studio. Drills become session items
 * with their diagram as `previewDocument`; no separate exercise projects are created, so a four-drill
 * plan does not hit the Free limit of three exercises.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  localizeBoardSteps,
  validateBoardDocument,
  type BoardDocument,
  type ExerciseDetails,
  type SessionExerciseItem,
  type SessionPlanDetails,
} from '@tmc/core';
import { isDevCloudActive } from './devCloud';
import { clampTarget, demoBoard, type DemoNames } from './pitchDemo';
import { getSharedAnimation, SHARE_ID, sharedBoard } from './sharedAnimations';
import { supabase } from './supabase';

export type ContentLanguage = 'pl' | 'en' | 'es';

export type ContentImportRequest =
  | { kind: 'drill'; code: string; language: ContentLanguage }
  | { kind: 'plan'; id: string; language: ContentLanguage }
  /** "Open and change" on the public page of an animation. */
  | { kind: 'shared'; id: string; language: ContentLanguage }
  /** The move arranged on the home page pitch; `id` is the place of the ten, `x-y`. */
  /** `save`: the film the visitor asked for on the home page. */
  | { kind: 'demo'; id: string; language: ContentLanguage; save?: 'film2d' | 'film25' };

/** A ready-to-create project: an exercise from a drill or a session from a training plan. */
export type ProjectSeed =
  | {
      type: 'graphic';
      name: string;
      description: string;
      board: BoardDocument;
    }
  | {
      type: 'exercise';
      name: string;
      description: string;
      /** Diagram to copy into the project; null opens an empty pitch. */
      board: BoardDocument | null;
      exerciseDetails: ExerciseDetails;
    }
  | {
      type: 'session';
      name: string;
      description: string;
      board: null;
      sessionPlanDetails: Partial<Pick<SessionPlanDetails, 'date' | 'objectives' | 'organizationNotes' | 'exercises'>>;
    };

export type ContentImportResult =
  | { status: 'ok'; seed: ProjectSeed }
  | { status: 'not_found' }
  | { status: 'locked' }
  | { status: 'sign_in' };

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
const DRILL_CODE = /^[rad]-\d{3,4}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEMO_ID = /^\d{2,3}-\d{2,3}$/;
const PENDING_KEY = 'tmc-content-import';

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
  const match = /^\/import\/(drill|plan|shared|demo)\/([^/]+)\/?$/.exec(pathname);
  if (!match) return null;
  let value: string;
  try {
    value = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  const lang = new URLSearchParams(search).get('lang');
  const language = LANGUAGES.includes(lang as ContentLanguage) ? (lang as ContentLanguage) : 'en';
  if (match[1] === 'shared') return SHARE_ID.test(value) ? { kind: 'shared', id: value, language } : null;
  if (match[1] === 'demo') {
    if (!DEMO_ID.test(value)) return null;
    const save = new URLSearchParams(search).get('save');
    return { kind: 'demo', id: value, language, ...(save === 'film2d' || save === 'film25' ? { save } : {}) };
  }
  if (match[1] === 'plan') return UUID.test(value) ? { kind: 'plan', id: value.toLowerCase(), language } : null;
  return DRILL_CODE.test(value) ? { kind: 'drill', code: value.toUpperCase(), language } : null;
}

/** Content site a request came from. Plans carry no library before they load, so the remembered site decides. */
export function contentImportSource(request: ContentImportRequest, returnSite: string | null): { name: string; premiumHref: string } {
  const prefix = request.language === 'en' ? '' : `/${request.language}`;
  const rondo = { name: 'Rondopedia', premiumHref: `https://rondopedia.com${prefix}/premium/` };
  const throwin = { name: 'Throwinpedia', premiumHref: `https://throwinpedia.com${prefix}/premium/` };
  const defence = { name: 'Defensopedia', premiumHref: `https://defensopedia.com${prefix}/premium/` };
  if (request.kind === 'shared' || request.kind === 'demo') return rondo;
  if (request.kind === 'plan') return returnSite === defence.name ? defence : rondo;
  return { R: rondo, A: throwin, D: defence }[request.code[0]] ?? rondo;
}

/** How long a request waits for the sign-in (the e-mail link opens a new tab). */
export const PENDING_CONTENT_IMPORT_TTL_MS = 60 * 60 * 1000;

/**
 * Keeps a request that needs a signed-in account across the sign-in: the Google
 * redirect, and the e-mail sign-in link that opens in a new tab. localStorage is
 * shared between tabs; the request expires after an hour.
 */
export function savePendingContentImport(
  request: ContentImportRequest,
  storage: Storage | undefined = globalThis.localStorage,
  now: number = Date.now(),
): void {
  try {
    storage?.setItem(PENDING_KEY, JSON.stringify({ ...request, savedAt: now }));
  } catch {
    // Private mode: the user opens the link again after signing in.
  }
}

export function takePendingContentImport(
  storage: Storage | undefined = globalThis.localStorage,
  now: number = Date.now(),
  expected?: ContentImportRequest,
): ContentImportRequest | null {
  try {
    const raw = storage?.getItem(PENDING_KEY) ?? null;
    if (!raw) return null;
    const value = JSON.parse(raw) as ContentImportRequest & { savedAt?: number };
    // A modal in an older tab must not discard a newer request from another tab.
    if (expected) {
      if (value.language !== expected.language || (expected.kind === 'drill'
        ? value.kind !== 'drill' || value.code !== expected.code
        : value.kind !== expected.kind || value.id !== expected.id)) return null;
    }
    storage?.removeItem(PENDING_KEY);
    if (typeof value.savedAt !== 'number' || now - value.savedAt > PENDING_CONTENT_IMPORT_TTL_MS || value.savedAt > now) return null;
    const path = value.kind === 'drill' ? `/import/drill/${value.code}` : `/import/${value.kind}/${value.id}`;
    const save = value.kind === 'demo' && value.save ? `&save=${value.save}` : '';
    return parseContentImportPath(path, `?lang=${value.language}${save}`);
  } catch {
    return null;
  }
}

interface DrillRow {
  id: string;
  code: string;
  library: 'rondo' | 'throwin' | 'defence';
  access: 'free' | 'premium';
  main_goal: string;
  extra_goals: string[] | null;
  // Only the details of the drill's own library are read.
  rondo_details?: RondoDetails | RondoDetails[] | null;
  throwin_details?: ThrowinDetails | ThrowinDetails[] | null;
  defence_details?: DefenceDetails | DefenceDetails[] | null;
}

interface RondoDetails {
  format: string;
  rondo_type: string;
  players: number;
  work_min: number | null;
  rest_min: number | null;
  sets: number | null;
}

interface DefenceDetails {
  phase: string;
  format: string | null;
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

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value ?? null;
}

/** Details table per code prefix (R-001, A-001, D-001), so one library never depends on another's table. */
const DETAIL_COLUMNS: Record<string, string> = {
  R: 'rondo_details(format,rondo_type,players,work_min,rest_min,sets)',
  A: 'throwin_details(solution_type,players_in_action)',
  D: 'defence_details(phase,format,players,work_min,rest_min,sets)',
};

export async function loadDrillImport(
  client: SupabaseClient,
  request: Extract<ContentImportRequest, { kind: 'drill' }>,
): Promise<DrillImportData | null> {
  const drillResult = await client
    .from('drills')
    .select(`id,code,library,access,main_goal,extra_goals,${DETAIL_COLUMNS[request.code[0]]}`)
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
    one(drill.defence_details)?.phase,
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

export function isImportedDrill(details?: ExerciseDetails): boolean {
  return Boolean(details?.sourceDrillCode);
}

/** Maps a drill to the exercise fields TMC Studio already has (plan §7, point 2). */
export function buildExerciseSeed(data: DrillImportData, labels: ContentImportLabels): ContentImportResult {
  const { drill, translation, content, terms } = data;
  // Without its content row a Premium drill is still locked for this session (RLS hides it).
  if (!content) return drill.access === 'premium' ? { status: 'locked' } : { status: 'not_found' };

  const language = translation.locale;
  const rondo = one(drill.rondo_details);
  const throwin = one(drill.throwin_details);
  const defence = one(drill.defence_details);
  const timed = rondo ?? defence;
  const goalLists = [`${drill.library}_goal`];

  const sets = timed?.sets ?? null;
  const work = timed?.work_min ?? null;
  const rest = timed?.rest_min ?? null;
  const interval = sets && work ? { intervalSets: sets, intervalWorkMinutes: work, intervalRestMinutes: rest ?? 0 } : {};
  // Same formula as the exercise editor: rest only between sets.
  const durationMinutes = sets && work ? roundMinutes(sets * work + Math.max(0, sets - 1) * (rest ?? 0)) : 12;

  const players = timed
    ? timed.format ? `${timed.format} (${labels.playersCount(timed.players)})` : labels.playersCount(timed.players)
    : throwin?.players_in_action
      ? labels.playersCount(throwin.players_in_action)
      : '';

  const progression = [
    content.easier?.length ? `${labels.easier}:\n${bullets(content.easier)}` : '',
    content.harder?.length ? `${labels.harder}:\n${bullets(content.harder)}` : '',
    content.variants?.length ? `${labels.variants}:\n${bullets(content.variants)}` : '',
  ].filter(Boolean).join('\n\n');

  // "Treść ćwiczenia" in TMC Studio is the project description: summary + rules.
  const normalize = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();
  const summary = translation.summary.trim();
  const rules = content.description.trim();
  const description = rules
    ? normalize(rules).startsWith(normalize(summary))
      ? rules
      : [summary, rules].filter(Boolean).join('\n\n')
    : summary;
  const organization = [
    translation.area ? `${labels.area}: ${translation.area}` : '',
    content.setup ? `${labels.setup}: ${content.setup}` : '',
  ].filter(Boolean).join('\n\n');

  const board = data.board && validateBoardDocument(data.board).ok
    ? localizeBoardSteps(data.board as BoardDocument, language)
    : null;

  return {
    status: 'ok',
    seed: {
      type: 'exercise',
      name: `${drill.code} ${translation.title}`,
      description,
      board,
      exerciseDetails: {
        sourceDrillCode: drill.code,
        durationMinutes,
        ...interval,
        players,
        category: rondo
          ? label(terms, ['rondo_type'], rondo.rondo_type, language)
          : defence
            ? label(terms, ['defence_phase'], defence.phase, language)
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

interface PlanItemRow {
  position: number;
  minutes: number | null;
  notes: string | null;
  custom_title: string | null;
  drill_id: string | null;
}

interface PlanRow {
  id: string;
  name: string;
  plan_date: string | null;
  goal: string | null;
  notes: string | null;
  library: 'rondo' | 'throwin' | 'defence';
  training_plan_items: PlanItemRow[] | null;
}

interface PlanDrillRow {
  id: string;
  code: string;
  drill_translations: Array<{ locale: ContentLanguage; title: string }> | null;
  drill_assets: { board_document: unknown } | Array<{ board_document: unknown }> | null;
}

export interface PlanImportData {
  plan: PlanRow;
  drills: PlanDrillRow[];
  terms: TermRow[];
  language: ContentLanguage;
}

export async function loadPlanImport(
  client: SupabaseClient,
  request: Extract<ContentImportRequest, { kind: 'plan' }>,
): Promise<PlanImportData | null> {
  const planResult = await client
    .from('training_plans')
    .select('id,name,plan_date,goal,notes,library,training_plan_items(position,minutes,notes,custom_title,drill_id)')
    .eq('id', request.id)
    .maybeSingle();
  if (planResult.error) throw planResult.error;
  const plan = planResult.data as PlanRow | null;
  if (!plan) return null;

  const drillIds = [...new Set((plan.training_plan_items ?? []).map((item) => item.drill_id).filter((id): id is string => Boolean(id)))];
  const [drillsResult, termsResult] = await Promise.all([
    drillIds.length
      ? client.from('drills').select('id,code,drill_translations(locale,title),drill_assets(board_document)').in('id', drillIds)
      : Promise.resolve({ data: [], error: null }),
    plan.goal
      ? client.from('dictionary_terms').select('list,code,label_pl,label_en,label_es').in('code', [plan.goal])
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (drillsResult.error) throw drillsResult.error;
  if (termsResult.error) throw termsResult.error;
  return {
    plan,
    drills: (drillsResult.data ?? []) as PlanDrillRow[],
    terms: (termsResult.data ?? []) as TermRow[],
    language: request.language,
  };
}

/** Maps a training plan to a TMC Studio session (plan §7, decision D6). */
export function buildSessionSeed(data: PlanImportData, makeId: () => string = () => crypto.randomUUID()): ContentImportResult {
  const { plan, drills, terms, language } = data;
  const order = [language, ...LANGUAGES.filter((candidate) => candidate !== language)];
  const exercises: SessionExerciseItem[] = [...(plan.training_plan_items ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((item) => {
      const drill = item.drill_id ? drills.find((candidate) => candidate.id === item.drill_id) : undefined;
      const title = drill
        ? order.map((locale) => drill.drill_translations?.find((row) => row.locale === locale)?.title).find(Boolean)
        : undefined;
      const board = drill ? one(drill.drill_assets)?.board_document : undefined;
      const name = drill ? `${drill.code}${title ? ` ${title}` : ''}` : (item.custom_title ?? '').trim();
      return {
        id: makeId(),
        // Not a TMC project id: the item keeps its own diagram copy, like an item whose exercise was deleted.
        projectId: drill ? `content:${drill.code}` : `content:block-${item.position}`,
        name,
        durationMinutes: item.minutes ?? 10,
        notes: item.notes ?? '',
        ...(board && validateBoardDocument(board).ok
          ? { previewDocument: localizeBoardSteps(board as BoardDocument, language) }
          : {}),
      };
    })
    .filter((item) => item.name);

  return {
    status: 'ok',
    seed: {
      type: 'session',
      name: plan.name,
      description: '',
      board: null,
      sessionPlanDetails: {
        // Without a date the session keeps the coach's default (tomorrow or the profile offset).
        ...(plan.plan_date ? { date: plan.plan_date } : {}),
        objectives: plan.goal ? label(terms, [`${plan.library}_goal`], plan.goal, language) : '',
        organizationNotes: plan.notes ?? '',
        exercises,
      },
    },
  };
}

export async function importContent(
  client: SupabaseClient,
  request: Exclude<ContentImportRequest, { kind: 'shared' | 'demo' }>,
  labels: ContentImportLabels,
  isSignedIn: boolean,
): Promise<ContentImportResult> {
  if (request.kind === 'plan') {
    // Plans are private (RLS: owner only); a guest would only ever see "not found".
    if (!isSignedIn) return { status: 'sign_in' };
    const plan = await loadPlanImport(client, request);
    return plan ? buildSessionSeed(plan) : { status: 'not_found' };
  }
  const data = await loadDrillImport(client, request);
  if (!data) return { status: 'not_found' };
  const result = buildExerciseSeed(data, labels);
  return result.status === 'locked' && !isSignedIn ? { status: 'sign_in' } : result;
}

/** The home page move as a board of the visitor's own. No account is needed. */
export function importDemo(
  request: Extract<ContentImportRequest, { kind: 'demo' }>,
  names: DemoNames,
): ContentImportResult {
  const [x, y] = request.id.split('-').map(Number);
  const board = demoBoard(clampTarget([x, y]), names);
  return { status: 'ok', seed: { type: 'graphic', name: names.name, description: '', board } };
}

/** The copy behind a shared animation, opened as a board of the visitor's own. No account is needed. */
export async function importShared(request: Extract<ContentImportRequest, { kind: 'shared' }>): Promise<ContentImportResult> {
  const shared = await getSharedAnimation(request.id);
  const board = shared && sharedBoard(shared.title, shared.show);
  return shared && board
    ? { status: 'ok', seed: { type: 'graphic', name: shared.title, description: '', board } }
    : { status: 'not_found' };
}
