/**
 * Saving a project that other people in the club can change. The drawing goes
 * through `save_project` (one person draws, a stale copy saves nothing) and the
 * plan of a session through `patch_session` (only what I changed).
 */
import type { BoardDocument, SessionPlanDetails } from '@tmc/core';
import { getProject, patchSession, saveProject, updateProject, type Project, type ProjectUpdate } from './supabase';
import { hasPlanChanges, planChanges } from './documentMerge';

/** Tells this browser from my other devices, for "who draws". */
export function deviceId(): string {
  const key = 'tmc-studio-device';
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved;
    const made = crypto.randomUUID();
    localStorage.setItem(key, made);
    return made;
  } catch {
    return 'private-window';
  }
}

const failure = (code: string) => Object.assign(new Error(code), { code });

/**
 * Like `updateProject`, for a shared project. `base` is the document the change
 * started from. Throws PGRST116 when somebody saved in between (the caller
 * merges), TM008 while someone else draws and TM_READONLY when I may not write.
 */
export async function writeSharedProject(
  id: string, changes: ProjectUpdate & { document: BoardDocument }, version: number, base?: BoardDocument,
): Promise<Project> {
  const saved = await saveProject(id, version, changes.document, deviceId());
  if (saved === null) {
    const server = await getProject(id);
    throw failure(!server || server.version !== version ? 'PGRST116' : 'TM_READONLY');
  }
  const plan = changes.document.sessionPlanDetails;
  if (changes.document.projectType === 'session' && plan && base?.sessionPlanDetails) {
    const patch = planChanges(base.sessionPlanDetails, plan as SessionPlanDetails);
    if (hasPlanChanges(patch)) await patchSession(id, patch);
  }
  if (changes.name && base && changes.name !== base.name) await updateProject(id, { name: changes.name });
  const project = await getProject(id);
  if (!project) throw new Error('Failed to update project');
  return project;
}
