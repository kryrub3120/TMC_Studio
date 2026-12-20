import type { DocumentSlice } from '../store/slices/documentSlice';
import { isImportedDrill, savePendingContentImport, takePendingContentImport, type ContentImportRequest, type ProjectSeed } from './contentImport';
import { can, type Plan } from './entitlements';

export interface ProjectImport {
  request: ContentImportRequest;
  seed: ProjectSeed;
  replaceGuestBoard?: boolean;
}

/** Claim before the first await so rerenders cannot start another import. */
export function takeImportForSession(
  authenticated: boolean,
  wasAuthenticated: boolean,
  readyImport: ContentImportRequest | null,
  fromUrl: ContentImportRequest | null = null,
) {
  if (fromUrl) {
    // Following the same link again supersedes its pending copy.
    takePendingContentImport(undefined, undefined, fromUrl);
    return fromUrl;
  }
  if (!authenticated || (wasAuthenticated && !readyImport)) return null;
  return takePendingContentImport(undefined, undefined, readyImport ?? undefined);
}

export function checkProjectCreation(
  plan: Plan,
  projectCount: number,
  content?: ProjectImport,
  current?: Pick<DocumentSlice, 'document' | 'cloudProjectId' | 'guestImportSeq' | 'changeSeq'>,
) {
  if (content?.replaceGuestBoard) {
    // Only the confirmed guest action may consume the waiting drill and bypass 1/1.
    if (plan !== 'guest' || content.seed.type !== 'exercise' || content.request.kind !== 'drill') return 'cancel';
    return takePendingContentImport(undefined, undefined, content.request) ? true : 'cancel';
  }
  if (
    plan === 'guest' && content?.request.kind === 'drill' && content.seed.type === 'exercise' &&
    current && !current.cloudProjectId && current.document.projectType === 'exercise' &&
    isImportedDrill(current.document.exerciseDetails) && current.guestImportSeq === current.changeSeq
  ) return true;

  const decision = can(plan, 'createProject', { projectCount });
  if (decision === 'hard-block' && content) savePendingContentImport(content.request);
  return decision;
}
