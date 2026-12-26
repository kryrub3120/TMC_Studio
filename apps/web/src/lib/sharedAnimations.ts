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
    steps: steps.map(({ elements, title, outline, outlines, titleLook }) => ({ elements, title, outline, outlines, titleLook })),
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
type DevShares = Record<string, NewShare & { revoked?: boolean }>;
const devShares = (): DevShares => JSON.parse(localStorage.getItem(DEV_KEY) ?? '{}') as DevShares;
const keepDevShares = (shares: DevShares) => localStorage.setItem(DEV_KEY, JSON.stringify(shares));

export async function shareAnimation(share: NewShare): Promise<string> {
  if (isDevCloudActive()) {
    const all = devShares();
    const id = (await findSharedAnimation(share.sourceKey)) ?? crypto.randomUUID().replace(/-/g, '');
    keepDevShares({ ...all, [id]: share });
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
