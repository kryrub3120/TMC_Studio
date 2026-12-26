/**
 * useProjectsController Hook
 * 
 * Handles all project and folder operations:
 * - Project CRUD (create, load, delete, duplicate, rename)
 * - Folder CRUD (create, update, delete)
 * - Project organization (favorites, move to folder)
 * - Entitlement checks for project limits
 * 
 * Part of PR-REFACTOR-3: Extract project logic from App.tsx
 */

import { sessionNameForDate } from '../utils/sessionName';
import { logger } from '../lib/logger';
import { savePendingContentImport } from '../lib/contentImport';
import { checkProjectCreation, type ProjectImport } from '../lib/projectImport';
import { useCallback, useState, useEffect, useRef } from 'react';
import { useTranslation } from '@tmc/ui';
import {
  DEFAULT_EXERCISE_DETAILS,
  DEFAULT_SESSION_PLAN_DETAILS,
  type ExerciseDetails,
  type ProjectType,
  type SessionPlanDetails,
  hasLocalStorageDocument, newSessionDate } from '@tmc/core';
import { useBoardStore } from '../store';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { useEntitlements } from './useEntitlements';
import {
  deleteProject as deleteProjectApi,
  getFolders,
  createFolder,
  updateFolder,
  deleteFolder,
  toggleProjectFavorite,
  toggleProjectPinned,
  updateProjectTags,
  updateProject as updateProjectApi,
  toggleFolderPinned,
  moveProjectToFolder,
  updateFolderPosition,
  renameFolder as renameFolderApi,
  type ProjectFolder,
} from '../lib/supabase';

export interface UseProjectsControllerParams {
  isDrawerOpen: boolean;
  onOpenLimitModal: (type: 'guest-project' | 'free-project', current: number, max: number, content?: ProjectImport) => void;
  onCloseDrawer: () => void;
  onDrillBoardReady: () => void;
}

export interface ProjectsController {
  // State
  folders: ProjectFolder[];
  isLoading: boolean;
  
  // Project operations
  openDrawer: () => void;
  /** keepLibrary leaves the library open, for the strip under the pitch. */
  selectProject: (id: string, options?: { keepLibrary?: boolean }) => Promise<void>;
  hasProjectSpace: (type: ProjectType) => boolean;
  /** sessionDay dates a new session plan (yyyy-mm-dd) instead of the default from Settings. */
  createProject: (type?: ProjectType, sourceGraphicProjectId?: string, content?: ProjectImport, sessionDay?: string) => Promise<void>;
  /** An empty pitch for the same teams; the open board is saved first. */
  createAnimation: () => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  deleteProjects: (ids: string[]) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  renameProject: (newName: string) => void;
  renameProjectById: (projectId: string, newName: string) => Promise<void>;
  updateCurrentProjectMetadata: (updates: { projectType?: ProjectType; description?: string; exerciseDetails?: ExerciseDetails; sessionPlanDetails?: SessionPlanDetails }) => Promise<void>;
  attachGraphicToExercise: (sourceGraphicProjectId: string) => Promise<void>;
  refreshProjects: () => Promise<void>;
  
  // Folder operations
  createFolder: (name: string, color: string, parentId?: string | null) => Promise<void>;
  updateFolder: (folderId: string, name: string, color: string) => Promise<void>;
  deleteFolder: (folderId: string) => Promise<void>;
  renameFolderById: (folderId: string, newName: string) => Promise<void>;
  
  // Organization
  toggleFavorite: (projectId: string) => Promise<void>;
  togglePinProject: (projectId: string) => Promise<void>;
  togglePinFolder: (folderId: string) => Promise<void>;
  moveToFolder: (projectId: string, folderId: string | null) => Promise<void>;
  updateTags: (projectId: string, tags: string[]) => Promise<void>;
  moveFolderToParent: (folderId: string, parentId: string | null, position: number) => Promise<void>;
}

/**
 * Hook that provides project and folder management
 */
export function useProjectsController(params: UseProjectsControllerParams): ProjectsController {
  const { isDrawerOpen, onOpenLimitModal, onCloseDrawer, onDrillBoardReady } = params;
  const { t, language } = useTranslation();
  
  const [folders, setFolders] = useState<ProjectFolder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Store selectors
  const authIsAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authIsPro = useAuthStore((s) => s.isPro);
  const cloudProjects = useBoardStore((s) => s.cloudProjects);
  const cloudProjectId = useBoardStore((s) => s.cloudProjectId);
  const boardDoc = useBoardStore((s) => s.document);
  const loadFromCloud = useBoardStore((s) => s.loadFromCloud);
  const saveToCloud = useBoardStore((s) => s.saveToCloud);
  const fetchCloudProjects = useBoardStore((s) => s.fetchCloudProjects);
  const newDocument = useBoardStore((s) => s.newDocument);
  const markDirty = useBoardStore((s) => s.markDirty);
  const clearAutoSaveTimer = useBoardStore((s) => s.clearAutoSaveTimer);
  const isDirty = useBoardStore((s) => s.isDirty);
  const showToast = useUIStore((s) => s.showToast);
  const coachingProfile = useUIStore((s) => s.coachingProfile);
  
  // Entitlements
  const { can, plan } = useEntitlements();
  
  /**
   * Fetch folders from database
   */
  const fetchFoldersData = useCallback(async () => {
    if (!authIsAuthenticated) return;
    try {
      const data = await getFolders();
      setFolders(data);
    } catch (error) {
      logger.error('Error fetching folders:', error);
    }
  }, [authIsAuthenticated]);
  
  /**
   * Fetch projects when drawer opens
   */
  useEffect(() => {
    if (isDrawerOpen && authIsAuthenticated) {
      setIsLoading(true);
      Promise.all([
        fetchCloudProjects(),
        fetchFoldersData(),
      ]).finally(() => setIsLoading(false));
    }
  }, [isDrawerOpen, authIsAuthenticated, fetchCloudProjects, fetchFoldersData]);
  
  /**
   * Open projects drawer
   */
  const openDrawer = useCallback(() => {
    // This is handled by parent component state
    // Kept for interface consistency
  }, []);
  
  const deletedActiveId = useRef<string | null>(null);

  /**
   * Load a project from cloud
   */
  const selectProject = useCallback(async (id: string, options?: { keepLibrary?: boolean }) => {
    // A board not saved yet has no id and is kept too. A deleted one must not come back.
    if (isDirty && (cloudProjectId || authIsAuthenticated) && !(cloudProjectId && cloudProjectId === deletedActiveId.current)) {
      clearAutoSaveTimer();
      // Loading would replace the only copy of the unsaved changes.
      if (!await saveToCloud()) {
        showToast(t('projectToast.saveCloudFailed'));
        return;
      }
    }
    const success = await loadFromCloud(id);
    if (success) {
      // A preview in the strip shows itself on the pitch; a toast would cover the card.
      if (!options?.keepLibrary) {
        onCloseDrawer();
        showToast(t('projectToast.loaded'));
      }
    } else {
      showToast(t('projectToast.loadFailed'));
    }
  }, [authIsAuthenticated, clearAutoSaveTimer, cloudProjectId, isDirty, loadFromCloud, onCloseDrawer, saveToCloud, showToast, t]);
  
  const countProjects = useCallback((type: ProjectType) => {
    // An untouched demo board does not use the guest slot.
    if (!authIsAuthenticated) return hasLocalStorageDocument() || isDirty ? 1 : 0;
    const saved = cloudProjects.filter((project) => (project.document.projectType ?? 'graphic') === type).length;
    return saved + Number(!cloudProjectId && (boardDoc.projectType ?? 'graphic') === type);
  }, [authIsAuthenticated, isDirty, cloudProjects, cloudProjectId, boardDoc.projectType]);

  const hasProjectSpace = (type: ProjectType) =>
    can('createProject', { projectCount: countProjects(type) }) !== 'hard-block';

  const startProject = useCallback(async (type: ProjectType, sourceGraphicProjectId?: string, content?: ProjectImport, animation = false, sessionDay?: string) => {
    const seed = content?.seed;
    const projectCount = countProjects(type);
    // AppShell defers creation to a timer. Check edits made since the render.
    const canCreate = checkProjectCreation(plan, projectCount, content, useBoardStore.getState());
    if (canCreate === 'cancel') {
      showToast(t('contentImport.failed'));
      return;
    }
    if (canCreate === 'hard-block') {
      onCloseDrawer();
      onOpenLimitModal(authIsAuthenticated ? 'free-project' : 'guest-project', projectCount, authIsAuthenticated ? 3 : 1, content);
      return;
    }

    // Free: soft-prompt at approaching limit
    if (authIsAuthenticated && !authIsPro && canCreate === 'soft-prompt') {
      showToast(t('projectToast.limitFree', { count: projectCount + 1 }));
    }

    // Flush the current editor before switching documents. This also prevents
    // exercise/session metadata typed immediately before creation from being lost.
    const unsaved = useBoardStore.getState().isDirty;
    if (authIsAuthenticated && (cloudProjectId || (content && isDirty) || (animation && unsaved))) {
      clearAutoSaveTimer();
      // The guest board may still be awaiting its first autosave after sign-in.
      // Conversely, saving a just-deleted active project would recreate it.
      if (!content || !cloudProjectId || cloudProjectId !== deletedActiveId.current) {
        const saved = await saveToCloud();
        if (content && !saved) {
          savePendingContentImport(content.request);
          showToast(t('projectToast.saveCloudFailed'));
          return;
        }
        // One tap must never cost the coach the board they were working on.
        if (animation && !saved) {
          showToast(t('projectToast.saveCloudFailed'));
          return;
        }
      }
    }

    const sourceGraphicRecord = sourceGraphicProjectId
      ? cloudProjects.find((project) => project.id === sourceGraphicProjectId)
      : undefined;
    const sourceGraphic = sourceGraphicRecord
      ? {
          ...sourceGraphicRecord,
          document: sourceGraphicRecord.id === cloudProjectId ? structuredClone(boardDoc) : sourceGraphicRecord.document,
        }
      : undefined;
    // A drill opened from Rondopedia / Throwinpedia brings its own diagram and coaching fields.
    const sourceBoard = sourceGraphic?.document ?? seed?.board ?? undefined;

    const sessionDefaults = coachingProfile.sessionDefaults;
    const sessionDate = sessionDay ? new Date(`${sessionDay}T12:00:00`) : newSessionDate(sessionDefaults);
    const sessionDateValue = [
      sessionDate.getFullYear(),
      String(sessionDate.getMonth() + 1).padStart(2, '0'),
      String(sessionDate.getDate()).padStart(2, '0'),
    ].join('-');
    const sessionDateLabel = [
      String(sessionDate.getDate()).padStart(2, '0'),
      String(sessionDate.getMonth() + 1).padStart(2, '0'),
      sessionDate.getFullYear(),
    ].join('.');
    const sessionNameTemplate = sessionDefaults?.nameTemplate.trim() || t('projects.defaultSessionNameWithDate');
    const sessionName = sessionNameTemplate.replaceAll('{date}', sessionDateLabel);
    const profileSquad = coachingProfile.squad?.length ? coachingProfile.squad : (boardDoc.squad ?? []);
    const sessionPlanDetails: SessionPlanDetails = {
      ...structuredClone(DEFAULT_SESSION_PLAN_DETAILS),
      date: sessionDateValue,
      venue: sessionDefaults?.venue ?? '',
      startTime: sessionDefaults?.startTime ?? '',
      microcycleDay: sessionDefaults?.microcycleDay ?? '',
      squadGroups: (coachingProfile.positionGroups ?? []).map((group) => ({
        id: crypto.randomUUID(),
        label: group.label,
        playerIds: [...group.playerIds],
        players: profileSquad
          .filter((player) => group.playerIds.includes(player.id))
          .map((player) => `${player.number}. ${player.name}`)
          .join(', '),
      })),
    };

    // Create the project
    newDocument(animation);
    useBoardStore.setState((state) => ({
      document: {
        ...state.document,
        ...(sourceBoard ? {
          steps: structuredClone(sourceBoard.steps),
          currentStepIndex: 0,
          pitchConfig: structuredClone(sourceBoard.pitchConfig),
          teamSettings: structuredClone(sourceBoard.teamSettings),
          pitchSettings: structuredClone(sourceBoard.pitchSettings),
          playerOrientationSettings: structuredClone(sourceBoard.playerOrientationSettings),
          ...(seed?.type === 'graphic' ? { captionStyle: structuredClone(sourceBoard.captionStyle) } : {}),
        } : {}),
        projectType: type,
        description: seed?.description ?? '',
        exerciseDetails: type === 'exercise' ? {
          ...DEFAULT_EXERCISE_DETAILS,
          ...(seed?.type === 'exercise' ? seed.exerciseDetails : {}),
          ...(sourceGraphic ? { sourceGraphicProjectId: sourceGraphic.id, sourceGraphicName: sourceGraphic.name } : {}),
        } : undefined,
        sessionPlanDetails: type === 'session'
          ? { ...sessionPlanDetails, ...(seed?.type === 'session' ? seed.sessionPlanDetails : {}) }
          : undefined,
        squad: type === 'session' ? structuredClone(profileSquad) : state.document.squad,
        name: type === 'exercise'
          ? (seed ? seed.name : sourceGraphic ? t('projects.exerciseFromGraphicName', { name: sourceGraphic.name }) : t('projects.defaultExerciseName'))
          : type === 'session' ? (seed?.name ?? sessionName)
          : animation ? t('projects.animationName', { date: new Date().toLocaleDateString(language, { day: 'numeric', month: 'numeric' }) })
          : seed?.name ?? state.document.name,
      },
      elements: sourceBoard ? structuredClone(sourceBoard.steps[0]?.elements ?? []) : state.elements,
      selectedIds: [],
      history: sourceBoard ? [{ elements: structuredClone(sourceBoard.steps[0]?.elements ?? []), selectedIds: [] }] : state.history,
      historyIndex: sourceBoard ? 0 : state.historyIndex,
      currentStepIndex: 0,
    }));
    // Only switch views once the drill has passed the project limit and save checks.
    if (content?.request.kind === 'drill' && seed?.type === 'exercise' && seed.board) {
      onDrillBoardReady();
    }
    showToast(t('projectToast.created'));
    
    // Auto-save to cloud if authenticated
    if (authIsAuthenticated) {
      try {
        const success = await saveToCloud();
        if (success) {
          await fetchCloudProjects();
          showToast(t('projectToast.savedCloud'));
        } else {
          showToast(t('projectToast.saveCloudFailed'));
        }
      } catch (error) {
        logger.error('Cloud save error:', error);
        showToast(t('projectToast.cloudSaveError'));
      }
    } else {
      // The guest's one local project: store it so a refresh keeps it.
      markDirty();
      if (content?.request.kind === 'drill' && seed?.type === 'exercise') {
        useBoardStore.setState(({ changeSeq }) => ({ guestImportSeq: changeSeq }));
        useBoardStore.getState().saveDocument();
      }
    }
    // Keep the library in front until the new cloud project has its own id.
    // Otherwise fast typing can race the initial create request and a second
    // project may accidentally reuse the previous id.
    onCloseDrawer();
  }, [
    countProjects,
    isDirty,
    plan,
    authIsAuthenticated,
    authIsPro,
    cloudProjects,
    cloudProjectId,
    clearAutoSaveTimer,
    markDirty,
    boardDoc,
    coachingProfile,
    newDocument,
    showToast,
    saveToCloud,
    fetchCloudProjects,
    onCloseDrawer,
    onOpenLimitModal,
    onDrillBoardReady,
    t,
    language,
  ]);
  const createProject = useCallback(
    (type: ProjectType = 'graphic', sourceGraphicProjectId?: string, content?: ProjectImport, sessionDay?: string) =>
      startProject(type, sourceGraphicProjectId, content, false, sessionDay),
    [startProject],
  );
  const createAnimation = useCallback(() => startProject('graphic', undefined, undefined, true), [startProject]);

  const updateCurrentProjectMetadata = useCallback(async (updates: { projectType?: ProjectType; description?: string; exerciseDetails?: ExerciseDetails; sessionPlanDetails?: SessionPlanDetails }) => {
    if (updates.projectType && updates.projectType !== (boardDoc.projectType ?? 'graphic') && authIsAuthenticated && !authIsPro) {
      const projectCount = cloudProjects.filter((project) =>
        project.id !== cloudProjectId && (project.document.projectType ?? 'graphic') === updates.projectType
      ).length;
      if (can('createProject', { projectCount }) === 'hard-block') {
        onOpenLimitModal('free-project', projectCount, 3);
        return;
      }
    }

    const template = useUIStore.getState().coachingProfile.sessionDefaults?.nameTemplate.trim()
      || t('projects.defaultSessionNameWithDate');
    useBoardStore.setState((state) => ({
      document: {
        ...state.document,
        ...updates,
        ...(updates.sessionPlanDetails && {
          name: sessionNameForDate(state.document.name, template,
            state.document.sessionPlanDetails?.date ?? '', updates.sessionPlanDetails.date),
        }),
        updatedAt: new Date().toISOString(),
      },
    }));
    markDirty();
  }, [authIsAuthenticated, authIsPro, boardDoc.projectType, can, cloudProjectId, cloudProjects, markDirty, onOpenLimitModal, t]);

  const attachGraphicToExercise = useCallback(async (sourceGraphicProjectId: string) => {
    const source = cloudProjects.find((project) => project.id === sourceGraphicProjectId);
    const current = useBoardStore.getState();
    if (!source || (current.document.projectType ?? 'graphic') !== 'exercise') return;

    const steps = structuredClone(source.document.steps);
    const now = new Date().toISOString();
    useBoardStore.setState({
      document: {
        ...current.document,
        steps,
        currentStepIndex: 0,
        pitchConfig: structuredClone(source.document.pitchConfig),
        teamSettings: structuredClone(source.document.teamSettings),
        pitchSettings: structuredClone(source.document.pitchSettings),
        playerOrientationSettings: structuredClone(source.document.playerOrientationSettings),
        exerciseDetails: {
          ...(current.document.exerciseDetails ?? DEFAULT_EXERCISE_DETAILS),
          sourceGraphicProjectId: source.id,
          sourceGraphicName: source.name,
        },
        updatedAt: now,
      },
      elements: structuredClone(steps[0]?.elements ?? []),
      currentStepIndex: 0,
      selectedIds: [],
      history: [{ elements: structuredClone(steps[0]?.elements ?? []), selectedIds: [] }],
      historyIndex: 0,
    });
    markDirty();
    if (authIsAuthenticated) await saveToCloud();
    await fetchCloudProjects();
    showToast(t('projectToast.graphicAttached', { name: source.name }));
  }, [authIsAuthenticated, cloudProjects, fetchCloudProjects, markDirty, saveToCloud, showToast, t]);
  
  /**
   * Delete a project
   */
  const preserveSessionPreviews = useCallback(async (ids: string[]) => {
    const deletedById = new Map(
      cloudProjects
        .filter((project) => ids.includes(project.id))
        .map((project) => [project.id, project]),
    );
    await Promise.all(cloudProjects.map(async (project) => {
      if (ids.includes(project.id) || project.document.projectType !== 'session') return;
      const session = project.document.sessionPlanDetails;
      if (!session?.exercises.some((item) => ids.includes(item.projectId) && !item.previewDocument)) return;
      const exercises = session.exercises.map((item) => {
        const source = deletedById.get(item.projectId);
        return source && !item.previewDocument
          ? { ...item, previewDocument: structuredClone(source.document) }
          : item;
      });
      await updateProjectApi(project.id, {
        document: {
          ...project.document,
          sessionPlanDetails: { ...session, exercises },
          updatedAt: new Date().toISOString(),
        },
      });
    }));
  }, [cloudProjects]);

  const deleteProject = useCallback(async (id: string) => {
    await preserveSessionPreviews([id]);
    const success = await deleteProjectApi(id);
    if (success) {
      if (id === useBoardStore.getState().cloudProjectId) deletedActiveId.current = id;
      await fetchCloudProjects();
      showToast(t('projectToast.deleted'));
    } else {
      showToast(t('projectToast.deleteFailed'));
    }
  }, [fetchCloudProjects, preserveSessionPreviews, showToast, t]);

  const deleteProjects = useCallback(async (ids: string[]) => {
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length === 0) return;
    await preserveSessionPreviews(uniqueIds);
    const results = await Promise.all(uniqueIds.map((id) => deleteProjectApi(id)));
    const activeId = useBoardStore.getState().cloudProjectId;
    if (activeId && results[uniqueIds.indexOf(activeId)]) deletedActiveId.current = activeId;
    await fetchCloudProjects();
    const deletedCount = results.filter(Boolean).length;
    showToast(
      deletedCount === uniqueIds.length
        ? t('projectToast.deletedMany', { count: deletedCount })
        : t('projectToast.deletedManyPartial', { count: deletedCount, total: uniqueIds.length }),
    );
  }, [fetchCloudProjects, preserveSessionPreviews, showToast, t]);
  
  /**
   * Duplicate a project
   */
  const duplicateProject = useCallback(async (id: string) => {
    // Capture source metadata before we clear the cloud id (createProject only
    // persists name + document, so folder/tags/favorite/pinned must be re-applied).
    const source = cloudProjects.find((p) => p.id === id) ?? null;

    if (source && authIsAuthenticated && !authIsPro) {
      const sourceType = source.document.projectType ?? 'graphic';
      const projectCount = cloudProjects.filter((project) => (project.document.projectType ?? 'graphic') === sourceType).length;
      if (can('createProject', { projectCount }) === 'hard-block') {
        onCloseDrawer();
        onOpenLimitModal('free-project', projectCount, 3);
        return;
      }
    }

    // The copy goes through the board, so save the open project first.
    if (cloudProjectId && isDirty) {
      clearAutoSaveTimer();
      await saveToCloud();
    }

    // Load the project first, then save as new (cloudProjectId will be cleared)
    const success = await loadFromCloud(id);
    if (success) {
      // Reset cloud ID so save creates new project
      useBoardStore.setState({ cloudProjectId: null });
      await saveToCloud();

      // Re-apply the source project's metadata to the freshly created duplicate.
      const newId = useBoardStore.getState().cloudProjectId;
      if (newId && source) {
        try {
          if (source.folder_id) await moveProjectToFolder(newId, source.folder_id);
          if (source.tags && source.tags.length > 0) await updateProjectTags(newId, source.tags);
          if (source.is_favorite) await toggleProjectFavorite(newId, true);
          if (source.is_pinned) await toggleProjectPinned(newId, true);
        } catch (err) {
          logger.error('Failed to copy metadata to duplicated project:', err);
        }
      }

      await fetchCloudProjects();
      showToast(t('projectToast.duplicated'));
    }
  }, [authIsAuthenticated, authIsPro, can, clearAutoSaveTimer, cloudProjectId, cloudProjects, fetchCloudProjects, isDirty, loadFromCloud, onCloseDrawer, onOpenLimitModal, saveToCloud, showToast, t]);
  
  /**
   * Rename current project
   */
  const renameProject = useCallback((newName: string) => {
    useBoardStore.setState((state) => ({
      document: {
        ...state.document,
        name: newName,
        updatedAt: new Date().toISOString(),
      },
    }));
    markDirty(); // Trigger autosave to persist rename to cloud
    showToast(t('projectToast.renamed'));
  }, [markDirty, showToast, t]);
  
  /**
   * Refresh projects list
   */
  const refreshProjects = useCallback(async () => {
    setIsLoading(true);
    await fetchCloudProjects();
    setIsLoading(false);
    showToast(t('projectToast.refreshed'));
  }, [fetchCloudProjects, showToast, t]);
  
  /**
   * Create a new folder
   */
  const createFolderHandler = useCallback(async (name: string, color: string, parentId?: string | null) => {
    try {
      // No `icon` passed: the drawer renders a color swatch, not folder.icon,
      // so devCloud's '📁' default applies as harmless metadata.
      await createFolder({ name, color, parent_id: parentId ?? undefined });
      await fetchFoldersData();
      await fetchCloudProjects(); // Refresh projects to get updated folder assignments
      showToast(t('projectToast.folderCreated', { name }));
    } catch (error) {
      logger.error('Error creating folder:', error);
      showToast(t('projectToast.folderCreateFailed'));
    }
  }, [fetchFoldersData, fetchCloudProjects, showToast, t]);
  
  /**
   * Update folder properties
   */
  const updateFolderHandler = useCallback(async (folderId: string, name: string, color: string) => {
    try {
      await updateFolder(folderId, { name, color });
      await fetchFoldersData();
      await fetchCloudProjects();
      showToast(t('projectToast.folderUpdated', { name }));
    } catch (error) {
      logger.error('Error updating folder:', error);
      showToast(t('projectToast.folderUpdateFailed'));
    }
  }, [fetchFoldersData, fetchCloudProjects, showToast, t]);
  
  /**
   * Delete a folder (projects remain)
   */
  const deleteFolderHandler = useCallback(async (folderId: string) => {
    useUIStore.getState().showConfirmModal({
      title: t('projectToast.deleteFolderTitle'),
      description: t('projectToast.deleteFolderDescription'),
      confirmLabel: t('projectToast.deleteFolderConfirm'),
      cancelLabel: t('confirm.cancel'),
      danger: true,
      onConfirm: async () => {
        try {
          const success = await deleteFolder(folderId);
          if (success) {
            await fetchFoldersData();
            await fetchCloudProjects();
            showToast(t('projectToast.folderDeleted'));
          } else {
            showToast(t('projectToast.folderDeleteFailed'));
          }
        } catch (error) {
          logger.error('Error deleting folder:', error);
          showToast(t('projectToast.folderDeleteFailed'));
        }
        useUIStore.getState().closeConfirmModal();
      },
    });
  }, [fetchFoldersData, fetchCloudProjects, showToast, t]);
  
  /**
   * Toggle project favorite status
   */
  const toggleFavorite = useCallback(async (projectId: string) => {
    try {
      const project = cloudProjects.find(p => p.id === projectId);
      const newValue = project ? !(project.is_favorite ?? false) : true;
      await toggleProjectFavorite(projectId, newValue);
      await fetchCloudProjects(); // Refresh projects
      showToast(newValue ? t('projectToast.favoriteAdded') : t('projectToast.favoriteRemoved'));
    } catch (error) {
      logger.error('Error toggling favorite:', error);
      showToast(t('projectToast.favoriteFailed'));
    }
  }, [cloudProjects, fetchCloudProjects, showToast, t]);
  
  /**
   * Move project to folder
   */
  const moveToFolderHandler = useCallback(async (projectId: string, folderId: string | null) => {
    try {
      await moveProjectToFolder(projectId, folderId);
      await fetchCloudProjects(); // Refresh projects
      showToast(folderId ? t('projectToast.movedToFolder') : t('projectToast.removedFromFolder'));
    } catch (error) {
      logger.error('Error moving project:', error);
      showToast(t('projectToast.moveProjectFailed'));
    }
  }, [fetchCloudProjects, showToast, t]);
  
  const updateTagsHandler = useCallback(async (projectId: string, tags: string[]) => {
    const ok = await updateProjectTags(projectId, tags);
    if (!ok) {
      showToast(t('projectToast.tagsFailed'));
      return;
    }
    await fetchCloudProjects();
  }, [fetchCloudProjects, showToast, t]);

  /**
   * Toggle project pin status
   */
  const togglePinProject = useCallback(async (projectId: string) => {
    try {
      const project = cloudProjects.find(p => p.id === projectId);
      const newValue = project ? !(project.is_pinned ?? false) : true;
      await toggleProjectPinned(projectId, newValue);
      await fetchCloudProjects(); // Refresh projects
      showToast(newValue ? t('projectToast.projectPinned') : t('projectToast.projectUnpinned'));
    } catch (error) {
      logger.error('Error toggling pin:', error);
      showToast(t('projectToast.pinProjectFailed'));
    }
  }, [cloudProjects, fetchCloudProjects, showToast, t]);
  
  /**
   * Toggle folder pin status
   */
  const togglePinFolder = useCallback(async (folderId: string) => {
    try {
      const folder = folders.find(f => f.id === folderId);
      const newValue = folder ? !(folder.is_pinned ?? false) : true;
      await toggleFolderPinned(folderId, newValue);
      await fetchFoldersData(); // Refresh folders
      await fetchCloudProjects(); // Also refresh projects
      showToast(newValue ? t('projectToast.folderPinned') : t('projectToast.folderUnpinned'));
    } catch (error) {
      logger.error('Error toggling folder pin:', error);
      showToast(t('projectToast.pinFolderFailed'));
    }
  }, [folders, fetchFoldersData, fetchCloudProjects, showToast, t]);
  
  /**
   * Rename project by ID (for drawer inline rename)
   */
  const renameProjectById = useCallback(async (projectId: string, newName: string) => {
    if (!(await useBoardStore.getState().renameCloudProject(projectId, newName))) {
      showToast(t('projectToast.renameProjectFailed'));
      return;
    }
    await fetchCloudProjects(); // Refresh projects
    showToast(t('projectToast.renamed'));
  }, [fetchCloudProjects, showToast, t]);
  
  /**
   * Move folder to a new parent with position (for drag & drop)
   */
  const moveFolderToParent = useCallback(async (folderId: string, parentId: string | null, position: number) => {
    try {
      const success = await updateFolderPosition(folderId, parentId, position);
      if (success) {
        await fetchFoldersData();
        showToast(t('projectToast.folderMoved'));
      } else {
        showToast(t('projectToast.folderMoveFailed'));
      }
    } catch (error) {
      logger.error('Error moving folder:', error);
      showToast(t('projectToast.folderMoveFailed'));
    }
  }, [fetchFoldersData, showToast, t]);

  /**
   * Rename folder by ID (for drawer inline rename)
   */
  const renameFolderById = useCallback(async (folderId: string, newName: string) => {
    try {
      await renameFolderApi(folderId, newName);
      await fetchFoldersData(); // Refresh folders
      await fetchCloudProjects(); // Also refresh projects
      showToast(t('projectToast.folderRenamed'));
    } catch (error) {
      logger.error('Error renaming folder:', error);
      showToast(t('projectToast.renameFolderFailed'));
    }
  }, [fetchFoldersData, fetchCloudProjects, showToast, t]);
  
  return {
    // State
    folders,
    isLoading,
    
    // Project operations
    openDrawer,
    selectProject,
    hasProjectSpace,
    createProject,
    createAnimation,
    deleteProject,
    deleteProjects,
    duplicateProject,
    renameProject,
    renameProjectById,
    updateCurrentProjectMetadata,
    attachGraphicToExercise,
    refreshProjects,
    
    // Folder operations
    createFolder: createFolderHandler,
    updateFolder: updateFolderHandler,
    deleteFolder: deleteFolderHandler,
    renameFolderById,
    
    // Organization
    toggleFavorite,
    togglePinProject,
    togglePinFolder,
    moveToFolder: moveToFolderHandler,
    updateTags: updateTagsHandler,
    moveFolderToParent,
  };
}
