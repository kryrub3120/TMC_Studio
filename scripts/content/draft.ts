import type { BoardDocument } from '@tmc/core';
import { validateBoardDocument } from '@tmc/core';
import { createSlug, type ParsedDrillRow } from '@tmc/content';
import type { Draft } from '../../apps/admin/src/types.ts';

const THROWIN_ZONES = ['ultra_low', 'low', 'middle', 'high', 'several'];

const lines = (items: readonly string[]) => items.map((item) => item.trim()).filter(Boolean);

function wholeNumber(value: string, min: number, max: number): number | null {
  const number = /^\d{1,2}$/.test(value.trim()) ? Number(value) : NaN;
  return number >= min && number <= max ? number : null;
}

/**
 * Turns a TMC Admin draft into the row the sheet importer writes, so both paths share one save.
 * `missing` lists draft fields that must be filled in before the drill can be published.
 */
export function draftToRow(draft: Draft, code: string):
  { row: ParsedDrillRow; board: BoardDocument; missing: [] } | { row: null; board: null; missing: string[] } {
  const missing: string[] = [];
  const text = (field: 'title' | 'description' | 'goal' | 'age' | 'level' | 'phase' | 'unit' | 'zone'
    | 'rondoType' | 'side' | 'solutionType') => {
    const value = draft[field]?.trim() ?? '';
    if (!value) missing.push(field);
    return value;
  };

  const title = text('title');
  const slug = createSlug(title);
  if (title && !slug) missing.push('title');
  const description = text('description');
  const main_goal = text('goal');
  const age = text('age');
  const level = text('level');
  const players = draft.kind === 'throwin' ? wholeNumber(draft.players, 1, 11) : wholeNumber(draft.players, 2, 30);
  if (players === null) missing.push('players');
  const board = draft.board;
  if (!board || !validateBoardDocument(board).ok
    || !board.steps.some((step) => step.elements.some((element) => element.type !== 'ball'))) missing.push('board');

  const duration = { work_min: null, rest_min: null, sets: null };
  let library: Pick<ParsedDrillRow, 'library' | 'details'>;
  if (draft.kind === 'rondo') {
    const format = draft.format?.trim() ?? '';
    if (!/^\d+(\+\d+)?v\d+(\+\d+)?$/.test(format)) missing.push('format');
    library = { library: 'rondo', details: {
      format, players, rondo_type: text('rondoType'), positional: draft.positional || null,
      field_shape: draft.fieldShape || null, ...duration,
    } };
  } else if (draft.kind === 'throwin') {
    const zone = text('zone');
    if (zone && !THROWIN_ZONES.includes(zone)) missing.push('zone');
    library = { library: 'throwin', details: {
      zone, side: text('side'), solution_type: text('solutionType'),
      throw_direction: draft.throwDirection || null, players_in_action: players,
    } };
  } else {
    library = { library: 'defence', details: {
      phase: text('phase'), unit: text('unit'), format: null, players, ...duration,
    } };
  }
  if (missing.length || !board) return { row: null, board: null, missing };

  const row = {
    ...library,
    code, status: 'ready', access: draft.access, main_goal, extra_goals: [], age_groups: [age], level,
    innovation: null, tags: [], diagram: null, video_url: null,
    area: draft.kind === 'throwin' ? null : draft.zone.trim() || null,
    equipment: null, duration_note: null, setup: null, roles: [], signal: null,
    coaching_points: lines(draft.coaching), mistakes: lines(draft.mistakes),
    easier: lines(draft.easier), harder: lines(draft.harder), variants: lines(draft.variants),
    safety: null, practice: null,
    translations: {
      pl: { title, slug, description, steps: lines(draft.steps).map((body, index) => ({ n: index + 1, body })) },
      en: { title: null, slug: null, description: null, steps: [] },
      es: { title: null, slug: null, description: null, steps: [] },
    },
  } as ParsedDrillRow;
  return { row, board, missing: [] };
}
