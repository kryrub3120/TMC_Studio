/**
 * The public page of an animation (/a/:id). A share is a frozen copy with only
 * what is seen in the animation: no squad, notes, hidden elements or account
 * data, and player names only when the coach asks for them.
 */

import { createDocument, validateBoardDocument, type BoardDocument, type TeamSettings } from '@tmc/core';
import type { Show } from '../stage/ShowRenderer';
import { withoutNames } from '../stage/sharePost';
import { isDevCloudActive } from './devCloud';
import { supabase } from './supabase';

export type ShareView = 'flat' | '25d';

/** What travels: the show without the mark, which the page adds itself. */
export type SharedShow = Omit<Show, 'mark'>;

export interface SharedAnimation {
  title: string;
  view: ShareView;
  show: SharedShow;
}

export interface NewShare extends SharedAnimation {
  /** Which board this is: sharing it again updates the same link. */
  sourceKey: string;
  projectId: string | null;
  /** A base64 JPEG for link previews. */
  preview: string | null;
}

export const SHARE_ID = /^[0-9a-f]{32}$/;
export const sharePath = (id: string) => `/a/${id}`;
export const shareUrl = (id: string) => `${window.location.origin}${sharePath(id)}`;

/** The team colours, without the names of the teams. */
function colorsOnly(settings?: TeamSettings): TeamSettings | undefined {
  if (!settings) return undefined;
  return Object.fromEntries(
    Object.entries(settings).map(([team, setting]) => [team, { ...setting, name: '' }]),
  ) as unknown as TeamSettings;
}

/** Field by field, so that nothing new in a show reaches the public by itself. */
export function sharedShow(show: Show, names: boolean): SharedShow {
  const { steps } = names ? show : withoutNames(show);
  return {
    steps: steps.map(({ elements, title, outline, outlines, titleLook, moveSeconds }) =>
      ({ elements, title, outline, outlines, titleLook, moveSeconds })),
    pitchConfig: show.pitchConfig,
    pitchSettings: show.pitchSettings,
    teamSettings: colorsOnly(show.teamSettings),
    orientation: show.orientation,
    autoFacing: show.autoFacing,
    stepDuration: show.stepDuration,
    captionStyle: show.captionStyle,
  };
}

/**
 * The copy as a board of its own, for "Open and change". It also is the check of
 * what came over the network: a broken copy gives null.
 */
export function sharedBoard(title: string, show: SharedShow): BoardDocument | null {
  try {
    const empty = createDocument(title);
    const board: BoardDocument = {
      ...empty,
      steps: show.steps.map((step, index) => ({
        ...empty.steps[0],
        id: crypto.randomUUID(),
        name: step.title ?? `Step ${index + 1}`,
        elements: step.elements,
        outline: step.outline ? [...step.outline] : undefined,
        outlines: step.outlines ? [...step.outlines] : undefined,
        titleLook: step.titleLook,
        moveSeconds: step.moveSeconds,
      })),
      pitchConfig: show.pitchConfig,
      pitchSettings: show.pitchSettings,
      teamSettings: show.teamSettings ?? empty.teamSettings,
      playerOrientationSettings: show.orientation,
      captionStyle: show.captionStyle,
    };
    return board.steps.length > 0 && validateBoardDocument(board).ok ? board : null;
  } catch {
    return null;
  }
}

/* The dev test login has no server: its links live in this browser, for trying out. */
const DEV_KEY = 'tmc-dev-shares';
type DevShares = Record<string, NewShare & { revoked?: boolean; createdAt?: string; updatedAt?: string }>;
const devShares = (): DevShares => JSON.parse(localStorage.getItem(DEV_KEY) ?? '{}') as DevShares;
const keepDevShares = (shares: DevShares) => localStorage.setItem(DEV_KEY, JSON.stringify(shares));

export async function shareAnimation(share: NewShare): Promise<string> {
  if (isDevCloudActive()) {
    const all = devShares();
    const id = (await findSharedAnimation(share.sourceKey)) ?? crypto.randomUUID().replace(/-/g, '');
    const now = new Date().toISOString();
    keepDevShares({ ...all, [id]: { ...share, createdAt: all[id]?.createdAt ?? now, updatedAt: now } });
    return id;
  }
  if (!supabase) throw new Error('No server for links');
  const { data, error } = await supabase.rpc('share_animation', {
    p_source_key: share.sourceKey,
    p_project_id: share.projectId,
    p_title: share.title,
    p_view: share.view,
    p_payload: share.show,
    p_preview: share.preview,
  });
  if (error) throw error;
  return data as string;
}

export async function revokeSharedAnimation(id: string): Promise<void> {
  if (isDevCloudActive()) {
    const all = devShares();
    if (all[id]) keepDevShares({ ...all, [id]: { ...all[id], revoked: true } });
    return;
  }
  if (!supabase) throw new Error('No server for links');
  const { error } = await supabase.rpc('revoke_shared_animation', { p_id: id });
  if (error) throw error;
}

/** Null when there is no such link or it was switched off. */
export async function getSharedAnimation(id: string): Promise<SharedAnimation | null> {
  if (!SHARE_ID.test(id)) return null;
  // Links made with the test login are only in this browser.
  const local = devShares()[id];
  if (local) return local.revoked ? null : local;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_shared_animation', { p_id: id });
  if (error) throw error;
  if (!data) return null;
  const { title, view, payload } = data as { title: string; view: ShareView; payload: SharedShow };
  return { title, view, show: payload };
}

/** The live link of this board, when it has one. */
export async function findSharedAnimation(sourceKey: string): Promise<string | null> {
  if (isDevCloudActive()) {
    const all = devShares();
    return Object.keys(all).find((id) => all[id].sourceKey === sourceKey && !all[id].revoked) ?? null;
  }
  if (!supabase) return null;
  const { data, error } = await supabase.from('shared_animations').select('id').eq('source_key', sourceKey).is('revoked_at', null).maybeSingle();
  if (error) throw error;
  return (data as { id: string } | null)?.id ?? null;
}

/** One of the owner's working links, as the list in the account shows it. */
export interface OwnShare {
  id: string;
  title: string;
  view: ShareView;
  /** The project it came from. Null when the board was not a saved project: deleting a project leaves such a link. */
  projectId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The owner's working links, the newest change first. Switched off ones are not kept in the list. */
export async function listSharedAnimations(): Promise<OwnShare[]> {
  if (isDevCloudActive()) {
    return Object.entries(devShares())
      .filter(([, share]) => !share.revoked)
      .map(([id, { title, view, projectId, createdAt = '', updatedAt = '' }]) => ({ id, title, view, projectId, createdAt, updatedAt }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }
  if (!supabase) return [];
  // The row rule gives only one's own; the copy and its picture are not needed here.
  const { data, error } = await supabase
    .from('shared_animations')
    .select('id, title, view, project_id, created_at, updated_at')
    .is('revoked_at', null)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  type Row = { id: string; title: string; view: ShareView; project_id: string | null; created_at: string; updated_at: string };
  return ((data ?? []) as Row[]).map((row) => ({
    id: row.id, title: row.title, view: row.view, projectId: row.project_id, createdAt: row.created_at, updatedAt: row.updated_at,
  }));
}

/** The limits of `share_animation` in the database; shown in the list, enforced there. */
export const SHARE_LIMITS = { free: 20, paid: 500 };

/** The picture of one link, as a base64 JPEG. Null when it has none. */
export async function getSharedPreview(id: string): Promise<string | null> {
  if (isDevCloudActive()) return devShares()[id]?.preview ?? null;
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_shared_preview', { p_id: id });
  if (error) throw error;
  return (data as string | null) ?? null;
}
