/**
 * The public page of a training session (/s/:id). A link is a frozen copy with
 * the name, the day, the exercises, their minutes and drawings. Time and place,
 * notes and player names go only when the coach turns them on. Squad, groups,
 * staff, objectives and loads never do; a drill of our libraries goes as a
 * button to its page, without the drawing.
 */

import { DEFAULT_PITCH_SETTINGS, validateBoardDocument, type BoardDocument } from '@tmc/core';
import { buildShow } from '../stage/buildShow';
import { drillPageOf, fetchDrillPage, type DrillPage } from './drillPage';
import { isDevCloudActive } from './devCloud';
import { supabase } from './supabase';
import {
  getSharedPreview, listSharedAnimations, revokeSharedAnimation, sharedShow, SHARE_ID,
  type OwnShare, type SharedShow,
} from './sharedAnimations';

export interface SessionOptions {
  /** Start time and venue. */
  place: boolean;
  notes: boolean;
  names: boolean;
}

export const NO_OPTIONS: SessionOptions = { place: false, notes: false, names: false };

export interface SharedSessionItem {
  name: string;
  minutes: number;
  note?: string;
  show?: SharedShow;
  library?: { code: string; url?: string; site?: string };
}

export interface SessionCopy {
  date: string;
  minutes: number;
  time?: string;
  place?: string;
  options: SessionOptions;
  items: SharedSessionItem[];
  /** Tells whether the link still shows what the session has now. */
  stamp: string;
}

export interface SessionSource {
  date: string;
  time: string;
  venue: string;
  stepDuration: number;
  items: {
    name: string;
    minutes: number;
    note?: string;
    projectId: string;
    /** What is drawn for this exercise now; none when there is nothing left of it. */
    board?: BoardDocument;
    /** The code of our library drill it comes from. */
    code?: string;
  }[];
}

export const sessionPath = (id: string) => `/s/${id}`;
export const sessionUrl = (id: string) => `${window.location.origin}${sessionPath(id)}`;

/** The library drill behind an entry, wherever it says so. */
export function libraryCode(projectId: string, ...boards: (BoardDocument | undefined)[]): string | undefined {
  // Entries of a plan imported from the sites; "content:block-N" is the coach's own block.
  if (projectId.startsWith('content:') && !projectId.startsWith('content:block-')) return projectId.slice('content:'.length);
  return boards.map(board => board?.exerciseDetails?.sourceDrillCode).find(Boolean);
}

const EVERY_LAYER = { homePlayers: true, awayPlayers: true, ball: true, arrows: true, zones: true, labels: true };

function showOf(board: BoardDocument, stepDuration: number, names: boolean): SharedShow | undefined {
  if (!board.steps.length || !validateBoardDocument(board).ok) return undefined;
  const document = { ...board, pitchSettings: board.pitchSettings ?? DEFAULT_PITCH_SETTINGS };
  return sharedShow(buildShow({
    document, currentStepIndex: 0, elements: board.steps[0].elements, layers: EVERY_LAYER, hiddenIds: new Set(), stepDuration, mark: false,
  }), names);
}

/** Sorted keys, so that the same session gives the same text wherever it was read from. */
const stable = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
};

function hash(text: string): string {
  let a = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
  return `${text.length}.${(a >>> 0).toString(36)}`;
}

/** Field by field, so that nothing new in a plan reaches the public by itself. */
export function sessionCopy(source: SessionSource, options: SessionOptions, pages: Record<string, DrillPage | null>): SessionCopy {
  const items = source.items.map((item): SharedSessionItem => {
    const page = item.code ? pages[item.code] : undefined;
    const show = !item.code && item.board ? showOf(item.board, source.stepDuration, options.names) : undefined;
    return {
      name: item.name,
      minutes: item.minutes,
      ...(options.notes && item.note ? { note: item.note } : {}),
      ...(item.code ? { library: { code: item.code, ...(page ? { url: page.url, site: page.site } : {}) } } : {}),
      ...(show ? { show } : {}),
    };
  });
  const copy = {
    date: source.date,
    minutes: items.reduce((sum, item) => sum + item.minutes, 0),
    ...(options.place && source.time ? { time: source.time } : {}),
    ...(options.place && source.venue ? { place: source.venue } : {}),
    options,
    items,
  };
  return { ...copy, stamp: hash(stable(copy)) };
}

/** The pages of the drills in a plan, in the coach's language. */
export async function drillPages(codes: string[], language: string): Promise<Record<string, DrillPage | null>> {
  const unique = [...new Set(codes)];
  // The test login has no library to ask.
  const found = await Promise.all(unique.map(code => isDevCloudActive()
    ? Promise.resolve(drillPageOf('rondo', [{ locale: 'en', slug: code.toLowerCase() }], language))
    : fetchDrillPage(code, language).catch(() => null)));
  return Object.fromEntries(unique.map((code, index) => [code, found[index]]));
}

/* The dev test login has no server: its links live in this browser, for trying out. */
const DEV_KEY = 'tmc-dev-session-shares';
interface DevShare { projectId: string; title: string; payload: SessionCopy; preview: string | null; createdAt: string; updatedAt: string; revoked?: boolean }
const devShares = (): Record<string, DevShare> => JSON.parse(localStorage.getItem(DEV_KEY) ?? '{}') as Record<string, DevShare>;
const keepDevShares = (shares: Record<string, DevShare>) => localStorage.setItem(DEV_KEY, JSON.stringify(shares));

export interface SessionLink {
  id: string;
  options: SessionOptions;
  stamp: string;
}

/** The working link of a session. In a Team every coach who may change the session sees the same one. */
export async function findSessionLink(projectId: string): Promise<SessionLink | null> {
  if (isDevCloudActive()) {
    const found = Object.entries(devShares()).find(([, share]) => share.projectId === projectId && !share.revoked);
    return found ? { id: found[0], options: found[1].payload.options, stamp: found[1].payload.stamp } : null;
  }
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_session_link', { p_project_id: projectId });
  if (error) throw error;
  const link = data as SessionLink | null;
  return link && { ...link, options: { ...NO_OPTIONS, ...link.options } };
}

/** Makes the link of a session, or brings it up to date. */
export async function shareSession(projectId: string, title: string, payload: SessionCopy, preview: string | null): Promise<string> {
  if (isDevCloudActive()) {
    const all = devShares();
    const id = (await findSessionLink(projectId))?.id ?? crypto.randomUUID().replace(/-/g, '');
    const now = new Date().toISOString();
    keepDevShares({ ...all, [id]: { projectId, title, payload, preview, createdAt: all[id]?.createdAt ?? now, updatedAt: now } });
    return id;
  }
  if (!supabase) throw new Error('No server for links');
  const { data, error } = await supabase.rpc('share_session', {
    p_project_id: projectId, p_title: title.slice(0, 120), p_payload: payload, p_preview: preview,
  });
  if (error) throw error;
  return data as string;
}

export async function revokeSessionLink(id: string): Promise<void> {
  if (isDevCloudActive()) {
    const all = devShares();
    if (all[id]) keepDevShares({ ...all, [id]: { ...all[id], revoked: true } });
    return;
  }
  if (!supabase) throw new Error('No server for links');
  const { error } = await supabase.rpc('revoke_shared_session', { p_id: id });
  if (error) throw error;
}

/** Null when there is no such link or it was switched off. */
export async function getSharedSession(id: string): Promise<{ title: string; session: SessionCopy } | null> {
  if (!SHARE_ID.test(id)) return null;
  const local = devShares()[id];
  if (local) return local.revoked ? null : { title: local.title, session: local.payload };
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_shared_session', { p_id: id });
  if (error) throw error;
  if (!data) return null;
  const { title, payload } = data as { title: string; payload: SessionCopy };
  return Array.isArray(payload?.items) ? { title, session: payload } : null;
}

/* One list of links in the account: animations and sessions together. */

export type OwnLink = OwnShare & { kind: 'animation' | 'session' };

async function listSessionLinks(): Promise<OwnLink[]> {
  const row = (id: string, title: string, projectId: string, createdAt: string, updatedAt: string): OwnLink =>
    ({ id, title, view: 'flat', projectId, createdAt, updatedAt, kind: 'session' });
  if (isDevCloudActive()) {
    return Object.entries(devShares()).filter(([, share]) => !share.revoked)
      .map(([id, share]) => row(id, share.title, share.projectId, share.createdAt, share.updatedAt));
  }
  if (!supabase) return [];
  const { data, error } = await supabase.from('shared_sessions')
    .select('id, title, project_id, created_at, updated_at').is('revoked_at', null);
  // The new table may be a minute behind the new app right after a release: the animations still show.
  if (error?.code === 'PGRST205' || error?.code === '42P01') return [];
  if (error) throw error;
  type Row = { id: string; title: string; project_id: string; created_at: string; updated_at: string };
  return ((data ?? []) as Row[]).map(r => row(r.id, r.title, r.project_id, r.created_at, r.updated_at));
}

export async function listSharedLinks(): Promise<OwnLink[]> {
  const [animations, sessions] = await Promise.all([listSharedAnimations(), listSessionLinks()]);
  return [...animations.map((share): OwnLink => ({ ...share, kind: 'animation' })), ...sessions]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const revokeLink = (link: OwnLink) => link.kind === 'session' ? revokeSessionLink(link.id) : revokeSharedAnimation(link.id);

export async function linkPreview(link: OwnLink): Promise<string | null> {
  if (link.kind === 'animation') return getSharedPreview(link.id);
  if (isDevCloudActive()) return devShares()[link.id]?.preview ?? null;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_shared_session_preview', { p_id: link.id });
  if (error) throw error;
  return (data as string | null) ?? null;
}
