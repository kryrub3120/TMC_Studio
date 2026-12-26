/**
 * Document Slice - Document metadata, cloud sync, autosave
 */

import { translate } from "@tmc/ui";
import { logger } from "../../lib/logger";
import {
  noteSaveSucceeded,
  reportDocumentIssues,
  reportSaveFailure,
  type SaveOp,
  type SaveTrigger,
} from "../../lib/saveMonitoring";
import type { StateCreator } from "zustand";
import type {
  BoardDocument,
  BoardElement,
  CaptionStyle,
  Team,
  TeamSettings,
  TeamSetting,
  PitchSettings,
  PitchLineSettings,
  PitchView,
  PitchProjection,
  PlayerOrientationSettings,
  PlayerDefaults,
  SquadPlayer,
  Position,
  PlayerElement,
  CaptionLookOverride,
} from "@tmc/core";
import {
  DEFAULT_PITCH_CONFIG,
  DEFAULT_PITCH_SETTINGS,
  DEFAULT_LINE_SETTINGS,
  PLAIN_PITCH_LINES,
  isPlainPitchLines,
  DEFAULT_TEAM_SETTINGS,
  DEFAULT_PLAYER_ORIENTATION_SETTINGS,
  DEFAULT_PLAYER_DEFAULTS,
  PREMIUM_SQUAD_PER_TEAM_LIMIT,
  createDocument,
  followProject,
  isTextElement,
  withOwnLook,
  getPitchDimensions,
  createSquadPlayer,
  saveToLocalStorage,
  loadFromLocalStorage,
  exportDocument,
  importDocument,
  hasLocalStorageDocument,
  isArrowElement,
  hasSetDirection,
  isEquipmentElement,
  keepDirections,
  isPlayerElement,
  validateBoardDocument,
} from "@tmc/core";
import {
  isSupabaseEnabled,
  createProject,
  updateProject,
  getProject,
  getProjects,
  getFolders,
  createFolder,
  uploadThumbnail,
  type Project,
  type ProjectFolder,
} from "../../lib/supabase";
import { boardSquad } from '../../utils/boardSquad';
import { shiftElement } from '../../utils/pitchView';
import { withoutGroupMembers } from './groupsSlice';
import { useUIStore } from '../useUIStore';
import type { AppState } from "../types";

/** Drawn from the side, so on a turned pitch it keeps standing. */
const standsUpright = (element: BoardElement): boolean =>
  isEquipmentElement(element) && (element.equipmentType === "cone" || element.equipmentType === "pole"
    || (element.equipmentType === "mannequin" && element.variant === "standard"));

/** Module-level callback for thumbnail generation — set by BoardPage on mount */
let thumbnailGenerator: (() => Promise<Blob | null>) | null = null;
let cloudSaveQueue: Promise<void> = Promise.resolve();

/**
 * The cloud project id must survive a page reload together with the local
 * document. Without it the first autosave after a reload INSERTs a duplicate
 * project instead of updating the one the user is editing.
 */
export const CLOUD_PROJECT_STORAGE_KEY = "tmc-studio-cloud-project";

interface PersistedCloudProject {
  projectId: string;
  /** Fingerprint of the local document the id belongs to. */
  documentCreatedAt: string;
}

export function persistCloudProjectId(
  projectId: string | null,
  documentCreatedAt: string,
): void {
  try {
    if (!projectId) {
      localStorage.removeItem(CLOUD_PROJECT_STORAGE_KEY);
      return;
    }
    const value: PersistedCloudProject = { projectId, documentCreatedAt };
    localStorage.setItem(CLOUD_PROJECT_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode, quota). Cloud save still works
    // for this session; only the reload recovery is lost.
  }
}

export function restoreCloudProjectId(doc: BoardDocument | null): string | null {
  if (!doc) return null;
  try {
    const raw = localStorage.getItem(CLOUD_PROJECT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedCloudProject>;
    if (
      typeof parsed.projectId === "string" &&
      parsed.documentCreatedAt === doc.createdAt
    ) {
      return parsed.projectId;
    }
  } catch {
    // Corrupted entry: treat as a local-only document.
  }
  return null;
}

/**
 * Write the live canvas elements into the step being edited. Other steps are
 * copied untouched. Writing into steps[0] regardless of the active step used to
 * overwrite the first animation frame on every autosave.
 */
export function withCurrentStepElements(
  steps: BoardDocument["steps"],
  currentStepIndex: number,
  elements: BoardElement[],
): BoardDocument["steps"] {
  const index =
    currentStepIndex >= 0 && currentStepIndex < steps.length
      ? currentStepIndex
      : 0;
  return steps.map((step, idx) => ({
    ...step,
    elements: structuredClone(idx === index ? elements : step.elements),
  }));
}

/** Enqueue a cloud write so writes reach the database in the order issued. */
export function enqueueCloudWrite<T>(task: () => Promise<T>): Promise<T> {
  const queued = cloudSaveQueue.then(task, task);
  cloudSaveQueue = queued.then(
    () => undefined,
    () => undefined,
  );
  return queued;
}
export function setThumbnailGenerator(fn: (() => Promise<Blob | null>) | null) {
  thumbnailGenerator = fn;
}

/** A text on the board, or the caption of the current step. */
export type CaptionTarget = 'title' | (string & Record<never, never>);

export interface DocumentSlice {
  // State
  document: BoardDocument;
  cloudProjectId: string | null;
  isSaving: boolean;
  cloudProjects: Project[];
  cloudFolders: ProjectFolder[];
  autoSaveTimer: NodeJS.Timeout | null;
  isDirty: boolean;
  lastSavedAt: string | null;

  // PR-ARROW-NUMBER: Auto-Numbering mode
  isAutoNumbering: boolean;
  /** Line visibility saved when entering Blank Pitch, restored when leaving it. */
  plainPitchLinesBackup: PitchLineSettings | null;

  // Document actions
  saveDocument: () => void;
  loadDocument: () => boolean;
  /** Download the current board as a .json file. */
  exportBoardToFile: () => void;
  /** Load a board from an uploaded .json file. Returns false on invalid file. */
  importBoardFromFile: (file: File) => Promise<boolean>;
  /** `blankForSameTeams`: an empty pitch that takes the teams of the open board along. */
  newDocument: (blankForSameTeams?: boolean) => void;

  // Sprint G: manual save (Cmd+S) — always generates thumbnail, returns cloud result
  manualSave: () => Promise<boolean>;
  /** Generate and upload thumbnail from Konva stage. Throttled for autosave. */
  generateThumbnail: () => Promise<void>;
  lastThumbnailTs: number;
  /** Incremented on every markDirty(); used to detect edits made during a save. */
  changeSeq: number;
  /** Sequence immediately after creating or restoring an untouched guest drill. */
  guestImportSeq: number | null;

  // Team settings
  updateTeamSettings: (team: Team, settings: Partial<TeamSetting>) => void;
  getTeamSettings: () => TeamSettings | undefined;

  // Pitch settings
  /** A change of orientation turns the drawing, too; `clockwise` forces the way it turns. */
  updatePitchSettings: (settings: Partial<PitchSettings>, clockwise?: boolean) => void;
  /** A quarter turn clockwise of the pitch with everything on it. Four turns give the first view. */
  rotatePitch: () => void;
  /** Switch the board preset. The drawing moves by `shift` in all steps; without it, it is RESET. */
  applyPitchBoard: (board: {
    view: PitchView;
    projection: PitchProjection;
    lines?: PitchLineSettings;
  }, shift?: Position) => void;
  setCaptionStyle: (style: Partial<CaptionStyle>) => void;
  /**
   * Colour, plate or size chosen for one caption. For all: the project takes it
   * and this caption gives up its own look. For one: only it changes.
   */
  setCaptionLook: (target: CaptionTarget, change: CaptionLookOverride, scope: 'all' | 'one') => void;
  /** Back to the TMC look: the project's style and every own look of this step. */
  resetCaptionLooks: () => void;
  getPitchSettings: () => PitchSettings | undefined;

  // Player orientation settings
  updatePlayerOrientationSettings: (
    settings: Partial<PlayerOrientationSettings>,
  ) => void;
  getPlayerOrientationSettings: () => PlayerOrientationSettings;

  // Player defaults (creation preferences)
  updatePlayerDefaults: (updates: Partial<PlayerDefaults>) => void;
  getPlayerDefaults: () => PlayerDefaults;

  // PR-ARROW-NUMBER: Auto-numbering toggle
  toggleAutoNumbering: () => void;

  // Squad bench actions
  getSquad: () => SquadPlayer[];
  addSquadPlayer: (
    name: string,
    number: number,
    team: Team,
    isGoalkeeper?: boolean,
  ) => void;
  addSquadPlayers: (players: Array<Omit<SquadPlayer, "id">>) => void;
  removeSquadPlayer: (id: string) => void;
  updateSquadPlayer: (
    id: string,
    updates: Partial<{
      name: string;
      number: number;
      team: Team;
      isGoalkeeper: boolean;
    }>,
  ) => void;
  setSquad: (squad: SquadPlayer[]) => void;
  setSquadVisible: (visible: boolean) => void;
  toggleSquadVisible: () => void;
  saveLineupPreset: (slot: number, team: Team, name?: string) => boolean;
  applyLineupPreset: (slot: number) => boolean;
  renameLineupPreset: (slot: number, name: string) => boolean;
  removeLineupPreset: (slot: number) => boolean;
  setLineupPresetShortcut: (slot: number, shortcut: number | null) => boolean;

  // Cloud actions
  /** `trigger` only labels monitoring events; it does not change the save. */
  saveToCloud: (trigger?: SaveTrigger) => Promise<boolean>;
  loadFromCloud: (projectId: string) => Promise<boolean>;
  /** Rename any cloud project, including the open one, without autosave undoing it. */
  renameCloudProject: (projectId: string, name: string) => Promise<boolean>;
  fetchCloudProjects: () => Promise<void>;
  fetchCloudFolders: () => Promise<void>;
  createCloudFolder: (name: string, color?: string) => Promise<boolean>;

  // Autosave actions
  markDirty: () => void;
  /**
   * Upload the locally kept document to the signed-in account when it is not
   * a cloud project yet (work done as a guest). Returns true when a save was
   * scheduled.
   */
  adoptLocalDocument: () => boolean;
  scheduleAutoSave: () => void;
  performAutoSave: () => Promise<void>;
  clearAutoSaveTimer: () => void;
  /**
   * Write unsaved edits to the local copy right away, without waiting for the
   * 2 s autosave. Called when the tab is hidden or left (pagehide). The pending
   * autosave timer is kept, so the cloud save still runs if the page survives.
   */
  flushLocalSave: () => void;
}

// Store the baseline atomically with the local copy. Strip it before the
// document can reach cloud saves or file exports. Each new store starts at 0.
function readLocalBoard() {
  const local: (BoardDocument & { guestImportSeq?: number }) | null = loadFromLocalStorage();
  if (!local) return null;
  const { guestImportSeq, ...document } = local;
  return { document, untouched: typeof guestImportSeq === "number" && Number.isSafeInteger(guestImportSeq) && guestImportSeq >= 0 };
}

export const createDocumentSlice: StateCreator<
  AppState,
  [],
  [],
  DocumentSlice
> = (set, get) => {
  // Initialize with saved document or new document
  const local = readLocalBoard();
  const savedDoc = local?.document ?? null;
  const initialDoc = savedDoc ?? createDocument(translate("common.untitledBoard"));
  const keptLook = savedDoc ? undefined : useUIStore.getState?.().coachingProfile?.captionStyle;
  if (keptLook) initialDoc.captionStyle = { ...keptLook };

  return {
    document: initialDoc,
    cloudProjectId: restoreCloudProjectId(savedDoc),
    isSaving: false,
    cloudProjects: [],
    cloudFolders: [],
    autoSaveTimer: null,
    isDirty: false,
    lastSavedAt: null,
    lastThumbnailTs: 0,
    changeSeq: 0,
    guestImportSeq: local?.untouched ? 0 : null,
    isAutoNumbering: false,
    plainPitchLinesBackup: null,

    saveDocument: () => {
      const { document, elements, currentStepIndex } = get();
      const updatedDoc: BoardDocument = {
        ...document,
        steps: withCurrentStepElements(
          document.steps,
          currentStepIndex,
          elements,
        ),
        updatedAt: new Date().toISOString(),
      };
      const { guestImportSeq, changeSeq, cloudProjectId } = get();
      const local = !cloudProjectId && guestImportSeq === changeSeq
        ? { ...updatedDoc, guestImportSeq }
        : updatedDoc;
      saveToLocalStorage(local);
      set({ document: updatedDoc });
    },

    loadDocument: () => {
      const local = readLocalBoard();
      if (!local) return false;
      const doc = local.document;

      const elements = doc.steps[0]?.elements ?? [];
      set({
        document: doc,
        guestImportSeq: local.untouched ? get().changeSeq : null,
        elements,
        selectedIds: [],
        history: [{ elements, selectedIds: [] }],
        historyIndex: 0,
        plainPitchLinesBackup: null,
      });
      return true;
    },

    exportBoardToFile: () => {
      const { document, elements, currentStepIndex } = get();
      const doc = {
        ...document,
        steps: withCurrentStepElements(
          document.steps,
          currentStepIndex,
          elements,
        ),
        updatedAt: new Date().toISOString(),
      };
      exportDocument(doc, document.name);
    },

    importBoardFromFile: async (file: File) => {
      const doc = await importDocument(file);
      if (!doc) return false;
      const elements = doc.steps[0]?.elements ?? [];
      set({
        document: doc,
        guestImportSeq: null,
        elements,
        selectedIds: [],
        history: [{ elements, selectedIds: [] }],
        historyIndex: 0,
        currentStepIndex: 0,
        plainPitchLinesBackup: null,
      });
      get().markDirty();
      return true;
    },

    newDocument: (blankForSameTeams = false) => {
      const doc = createDocument(translate("common.untitledBoard"));
      // A new project starts with the look the coach keeps; saved ones keep their own.
      const kept = useUIStore.getState().coachingProfile.captionStyle;
      const captionStyle = kept ?? (blankForSameTeams ? get().document.captionStyle : undefined);
      if (captionStyle) doc.captionStyle = { ...captionStyle };
      if (blankForSameTeams) {
        doc.steps[0].elements = [];
        // Another animation for the same players: colours, names, squad and saved lineups stay.
        const { teamSettings, playerDefaults, lineupPresets } = get().document;
        Object.assign(doc, structuredClone({
          teamSettings: teamSettings ?? doc.teamSettings,
          playerDefaults: playerDefaults ?? doc.playerDefaults,
          squad: get().getSquad(),
          ...(lineupPresets ? { lineupPresets } : {}),
        }));
      }
      const elements = doc.steps[0]?.elements ?? [];
      set({
        document: doc,
        guestImportSeq: null,
        elements,
        selectedIds: [],
        history: [{ elements, selectedIds: [] }],
        historyIndex: 0,
        cloudProjectId: null,
        currentStepIndex: 0,
        plainPitchLinesBackup: null,
      });
      persistCloudProjectId(null, doc.createdAt);
      if (blankForSameTeams) return;
      // Reset tutorial for new empty board
      import("../useUIStore")
        .then(({ useUIStore }) => {
          if (elements.length === 0) {
            useUIStore.getState().setShowTutorial(true);
          }
        })
        .catch(() => {});
    },

    updateTeamSettings: (team, settings) => {
      const { document } = get();
      const currentSettings = document.teamSettings ?? DEFAULT_TEAM_SETTINGS;

      const updatedTeamSettings = {
        ...currentSettings,
        [team]: {
          ...(currentSettings[team] ?? DEFAULT_TEAM_SETTINGS[team]),
          ...settings,
        },
      };

      set({
        document: {
          ...document,
          teamSettings: updatedTeamSettings,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    getTeamSettings: () => get().document.teamSettings,

    rotatePitch: () => {
      const { orientation, view, flipped } = get().document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;
      const upright = orientation === "landscape";
      // A whole pitch looks the same after half a turn; the goal of a smaller one changes ends.
      const changesEnds = upright && (view === "half" || view === "penalty-area");
      get().updatePitchSettings({
        orientation: upright ? "portrait" : "landscape",
        ...(changesEnds ? { flipped: !flipped } : {}),
      }, true);
    },

    updatePitchSettings: (settings, turnClockwise) => {
      const { document, elements } = get();
      const currentSettings = document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;

      const updatedPitchSettings = {
        ...currentSettings,
        ...settings,
      };

      // Check if orientation changed - transform element positions
      let transformedElements = elements;
      let newSteps = document.steps;

      if (
        settings.orientation &&
        settings.orientation !== currentSettings.orientation
      ) {
        const padding = DEFAULT_PITCH_CONFIG.padding;
        // The view decides the size of the board, so it also decides its middle.
        const view = updatedPitchSettings.view;
        const { width: fromInnerW, height: fromInnerH } = getPitchDimensions(currentSettings.orientation, currentSettings.view);
        const { width: toInnerW, height: toInnerH } = getPitchDimensions(settings.orientation, view);
        // The whole pitch turns clockwise into portrait. Half and penalty boards
        // turn the other way, because their goal goes from the right to the top.
        const isCrop = view === "half" || view === "penalty-area";
        const clockwise = turnClockwise ?? (settings.orientation === "portrait") !== isCrop;

        // Transform point: fromCenter → rotate 90° → toCenter
        const transformInnerPoint = (x: number, y: number) => {
          // 1. Move to fromCenter
          const dx = x - fromInnerW / 2;
          const dy = y - fromInnerH / 2;

          // 2. Rotate 90°
          let rx: number, ry: number;
          if (clockwise) {
            rx = -dy;
            ry = dx;
          } else {
            rx = dy;
            ry = -dx;
          }

          // 3. Move to toCenter
          return {
            x: rx + toInnerW / 2,
            y: ry + toInnerH / 2,
          };
        };

        const transformStagePoint = (p: Position): Position => {
          const relX = p.x - padding;
          const relY = p.y - padding;
          const t = transformInnerPoint(relX, relY);
          return { x: t.x + padding, y: t.y + padding };
        };

        // Transform single element
        const transformBoardElement = (el: BoardElement): BoardElement => {
          // Things turn together with their places (degrees grow clockwise).
          const rotationDelta = clockwise ? 90 : -90;

          // A) Position elements (except zone, arrow, drawing)
          if ("position" in el && el.position && el.type !== "zone") {
            const next: any = {
              ...el,
              position: transformStagePoint(el.position as Position),
            };
            if (el.motionPath) next.motionPath = el.motionPath.map(transformStagePoint);

            // Unified rotation rule: rotate ANY element with numeric 'rotation' property
            // except things drawn standing, which would fall over.
            if ("rotation" in el && typeof (el as any).rotation === "number" && !standsUpright(el)) {
              next.rotation =
                ((el as any).rotation + rotationDelta + 360) % 360;
            }

            // Orientation transform: players always get transformed (even with undefined orientation —
            // createPlayer omits the field, so 'orientation' in el is false, but we must still rotate).
            // Default orientation 0 (north) must be explicitly rotated so cones align after pitch flip.
            if (el.type === "player") {
              const currentOrientation = (el as any).orientation ?? 0;
              next.orientation = (currentOrientation + rotationDelta + 360) % 360;
              // Turning the pitch is not the coach turning the player.
              next.directionSet = hasSetDirection(el);
            } else if (
              "orientation" in el &&
              (el as any).orientation !== undefined
            ) {
              // Other element types with explicit orientation (future extensibility)
              next.orientation =
                ((((el as any).orientation + rotationDelta) % 360) + 360) % 360;
            }

            // Text exception: force rotation to 0 (text must remain readable/upright)
            if (el.type === "text") {
              if ("rotation" in next) {
                next.rotation = 0;
              }
            }

            return next;
          }

          // B) Zone - transform center + swap + recalculate top-left
          if (el.type === "zone") {
            const p = el.position as Position;
            const w = el.width ?? 0;
            const h = el.height ?? 0;

            // B2) Polygon zone - transform every vertex, then recompute bbox.
            if (
              (el as any).shape === "polygon" &&
              Array.isArray((el as any).points)
            ) {
              const pts = (el as any).points as number[];
              const absTransformed: number[] = [];
              for (let i = 0; i < pts.length; i += 2) {
                const t = transformStagePoint({
                  x: p.x + pts[i],
                  y: p.y + pts[i + 1],
                });
                absTransformed.push(t.x, t.y);
              }
              const xs: number[] = [];
              const ys: number[] = [];
              for (let i = 0; i < absTransformed.length; i += 2) {
                xs.push(absTransformed[i]);
                ys.push(absTransformed[i + 1]);
              }
              const minX = Math.min(...xs);
              const minY = Math.min(...ys);
              const maxX = Math.max(...xs);
              const maxY = Math.max(...ys);
              const rel: number[] = [];
              for (let i = 0; i < absTransformed.length; i += 2) {
                rel.push(
                  absTransformed[i] - minX,
                  absTransformed[i + 1] - minY,
                );
              }
              return {
                ...el,
                position: { x: minX, y: minY },
                width: Math.max(1, maxX - minX),
                height: Math.max(1, maxY - minY),
                points: rel,
              } as any;
            }

            const center = { x: p.x + w / 2, y: p.y + h / 2 };
            const newCenter = transformStagePoint(center);

            const newW = h;
            const newH = w;

            return {
              ...el,
              position: {
                x: newCenter.x - newW / 2,
                y: newCenter.y - newH / 2,
              },
              width: newW,
              height: newH,
            } as any;
          }

          // C) Arrow - transform both endpoints
          if (isArrowElement(el)) {
            return {
              ...el,
              startPoint: transformStagePoint(el.startPoint),
              endPoint: transformStagePoint(el.endPoint),
              ...(el.curveControl ? { curveControl: transformStagePoint(el.curveControl) } : {}),
            } as any;
          }

          // D) Drawing - transform all points in the flat array [x1, y1, x2, y2, ...]
          if (el.type === "drawing") {
            const transformedPoints: number[] = [];
            for (let i = 0; i < el.points.length; i += 2) {
              const x = el.points[i];
              const y = el.points[i + 1];
              const transformed = transformStagePoint({ x, y });
              transformedPoints.push(transformed.x, transformed.y);
            }
            return {
              ...el,
              points: transformedPoints,
            } as any;
          }

          return el;
        };

        // Transform ALL steps to maintain consistency
        const { currentStepIndex } = get();
        newSteps = withCurrentStepElements(document.steps, currentStepIndex, elements).map((step) => ({
          ...step,
          elements: step.elements.map(transformBoardElement),
        }));

        transformedElements = newSteps[currentStepIndex]?.elements ?? [];
      }

      set({
        elements: structuredClone(transformedElements),
        document: {
          ...document,
          steps: newSteps,
          pitchSettings: updatedPitchSettings,
          updatedAt: new Date().toISOString(),
        },
      });

      if (transformedElements !== elements) {
        get().pushHistory();
      } else {
        get().markDirty();
      }
    },

    applyPitchBoard: (board, shift) => {
      const { document, plainPitchLinesBackup, currentStepIndex, elements } = get();
      const currentSettings = document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;
      const currentLines = currentSettings.lines ?? DEFAULT_LINE_SETTINGS;
      const enteringPlain = board.view === 'plain';
      const leavingPlain = currentSettings.view === 'plain' || isPlainPitchLines(currentLines);
      let nextBackup = plainPitchLinesBackup;
      let nextLines = currentLines;

      if (enteringPlain) {
        // Keep the user's own line settings for when they leave Blank Pitch.
        if (currentSettings.view !== 'plain' && !isPlainPitchLines(currentLines)) {
          nextBackup = structuredClone(currentLines);
        }
        nextLines = board.lines ?? PLAIN_PITCH_LINES;
      } else if (leavingPlain) {
        nextLines = plainPitchLinesBackup ?? DEFAULT_LINE_SETTINGS;
        nextBackup = null;
      } else if (board.lines) {
        nextLines = board.lines;
      }

      const updatedPitchSettings: PitchSettings = {
        ...currentSettings,
        view: board.view,
        projection: board.projection,
        lines: nextLines,
        // orientation is intentionally preserved — boards react to pion/poziom.
      };
      // With `shift` the drawing moves to its place on the new board; without it every step is cleared.
      const newSteps = withCurrentStepElements(document.steps, currentStepIndex, elements).map((step) => ({
        ...step,
        elements: shift ? step.elements.map((el) => shiftElement(el, shift)) : [],
      }));
      const newElements = structuredClone(newSteps[currentStepIndex]?.elements ?? []);
      set({
        elements: newElements,
        selectedIds: [],
        plainPitchLinesBackup: nextBackup,
        document: {
          ...document,
          steps: newSteps,
          pitchSettings: updatedPitchSettings,
          updatedAt: new Date().toISOString(),
        },
        // Undo must not bring back places that belong to the other board.
        ...(shift ? { history: [], historyIndex: -1 } : {}),
      });
      get().pushHistory();
    },

    setCaptionStyle: (style) => {
      get().keepForUndo();
      const { document } = get();
      set({
        document: { ...document, captionStyle: { ...document.captionStyle, ...style }, updatedAt: new Date().toISOString() },
      });
      get().pushHistory();
    },

    setCaptionLook: (target, change, scope) => {
      get().keepForUndo();
      const { document, elements, currentStepIndex } = get();
      const all = scope === 'all';
      const parts = { plate: change.color !== undefined || change.background !== undefined, size: change.size !== undefined };
      const nextElements = target === 'title' ? elements : elements.map((el) => {
        if (el.id !== target || !isTextElement(el)) return el;
        if (!all) return withOwnLook(el, change);
        const { look: _own, ...plain } = followProject(el, parts);
        return plain;
      });
      const steps = document.steps.map((step, i) => {
        if (i !== currentStepIndex || target !== 'title') return step;
        const { titleLook, ...rest } = step;
        return all ? rest : { ...rest, titleLook: { ...titleLook, ...change } };
      });
      set({
        elements: nextElements,
        document: {
          ...document,
          steps,
          ...(all ? { captionStyle: { ...document.captionStyle, ...change } } : {}),
          updatedAt: new Date().toISOString(),
        },
      });
      get().pushHistory();
    },

    resetCaptionLooks: () => {
      get().keepForUndo();
      const { document, elements, currentStepIndex } = get();
      const { align } = document.captionStyle ?? {};
      set({
        elements: elements.map((el) => {
          if (!isTextElement(el) || !el.look) return el;
          const { look: _own, ...plain } = el;
          return plain;
        }),
        document: {
          ...document,
          captionStyle: align ? { align } : {},
          steps: document.steps.map((step, i) => {
            if (i !== currentStepIndex || !step.titleLook) return step;
            const { titleLook: _own, ...rest } = step;
            return rest;
          }),
          updatedAt: new Date().toISOString(),
        },
      });
      get().pushHistory();
    },

    getPitchSettings: () => get().document.pitchSettings,

    updatePlayerOrientationSettings: (settings) => {
      const { document } = get();
      const currentSettings =
        document.playerOrientationSettings ??
        DEFAULT_PLAYER_ORIENTATION_SETTINGS;
      if (settings.followBall === false && currentSettings.followBall) {
        // Players stay turned as they are seen now, also after an undo.
        const { elements, currentStepIndex, history } = get();
        const steps = withCurrentStepElements(document.steps, currentStepIndex, elements)
          .map((step) => ({ ...step, elements: keepDirections(step.elements) }));
        set({
          elements: keepDirections(elements),
          history: history.map((entry) => ({ ...entry, elements: keepDirections(entry.elements) })),
          document: {
            ...document,
            steps,
            playerOrientationSettings: { ...currentSettings, ...settings },
            updatedAt: new Date().toISOString(),
          },
        });
        get().markDirty();
        return;
      }

      const updatedSettings = {
        ...currentSettings,
        ...settings,
      };

      set({
        document: {
          ...document,
          playerOrientationSettings: updatedSettings,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    getPlayerOrientationSettings: () => {
      const settings =
        get().document.playerOrientationSettings ??
        DEFAULT_PLAYER_ORIENTATION_SETTINGS;
      // Normalize: docs saved before showVision field existed have showVision=undefined.
      // Contract: showVision must be an explicit boolean; undefined is treated as false (opt-in).
      return settings.showVision === undefined
        ? { ...settings, showVision: false }
        : settings;
    },

    updatePlayerDefaults: (updates) => {
      const { document } = get();
      const currentDefaults =
        document.playerDefaults ?? DEFAULT_PLAYER_DEFAULTS;
      set({
        document: {
          ...document,
          playerDefaults: { ...currentDefaults, ...updates },
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    getPlayerDefaults: () => {
      return get().document.playerDefaults ?? DEFAULT_PLAYER_DEFAULTS;
    },

    // PR-ARROW-NUMBER: Auto-numbering toggle
    toggleAutoNumbering: () => {
      const wasOff = get().isAutoNumbering === false;

      set((state) => ({
        isAutoNumbering: !state.isAutoNumbering,
      }));

      // Jeśli włączono numerację — przelicz numery istniejących strzałek
      // renumberAllArrows NIE woła pushHistory — dostępny przez AppState (full store)
      if (wasOff) {
        get().renumberAllArrows();
      }

      // JEDEN pushHistory dla toggle
      get().pushHistory();
    },

    saveToCloud: async (trigger: SaveTrigger = "other") => {
      if (!isSupabaseEnabled()) return false;

      // PR-L5-MINI: Check if online before attempting save
      const { useUIStore } = await import("../useUIStore");
      const isOnline = useUIStore.getState().isOnline;

      if (!isOnline) {
        logger.debug("[Cloud save] Skipped - offline");
        return false;
      }

      const saveSnapshot = async () => {
        // Read state only once this write is at the head of the queue. Reading
        // it earlier let two queued saves of a new project both see
        // cloudProjectId === null and INSERT two rows.
        const { document, elements, cloudProjectId, currentStepIndex } = get();
        set({ isSaving: true });
        let op: SaveOp = cloudProjectId ? "update" : "create";
        let targetProjectId = cloudProjectId;

        try {
          const updatedSteps = withCurrentStepElements(
            document.steps,
            currentStepIndex,
            elements,
          );

          const updatedDoc: BoardDocument = {
            ...document,
            steps: updatedSteps,
            updatedAt: new Date().toISOString(),
          };

          // A document that would not load back must never reach the database.
          // The local copy is still saved by saveDocument, so nothing is lost.
          const validation = validateBoardDocument(updatedDoc);
          if (!validation.ok || validation.warnings.length > 0) {
            reportDocumentIssues(validation, { trigger, op, projectId: targetProjectId });
          }
          if (!validation.ok) {
            logger.warn("[Cloud save] Document failed validation:", validation.errors);
            set({ isSaving: false });
            const { useUIStore } = await import("../useUIStore");
            useUIStore.getState().showSaveFailureToast();
            return false;
          }

          if (targetProjectId) {
            try {
              const project = await updateProject(targetProjectId, {
                name: document.name,
                description: updatedDoc.description ?? null,
                document: updatedDoc,
              });
              if (!project) throw new Error("Failed to update project");
            } catch (error) {
              // PGRST116 = the row is not visible any more (deleted elsewhere
              // or restored id from another account). Save as a new project
              // instead of failing forever.
              if ((error as { code?: string } | null)?.code !== "PGRST116") {
                throw error;
              }
              logger.warn("[Cloud save] Project not found, saving as new");
              targetProjectId = null;
              op = "create";
            }
          }
          if (!targetProjectId) {
            const project = await createProject({
              name: document.name,
              description: updatedDoc.description ?? null,
              document: updatedDoc,
            });
            if (!project) throw new Error("Failed to create project");
            set({ cloudProjectId: project.id });
            persistCloudProjectId(project.id, updatedDoc.createdAt);
          }

          // A cloud request may finish after the user has already typed another
          // change. Never replace that newer local document with the snapshot
          // captured at the beginning of this save.
          set((state) => ({
            isSaving: false,
            document:
              state.document.updatedAt === document.updatedAt
                ? updatedDoc
                : state.document,
          }));
          noteSaveSucceeded(trigger, op);
          return true;
        } catch (error) {
          // Reported through saveMonitoring (tagged, rate-limited), not
          // logger.error, which would send a second untagged event.
          logger.warn("Cloud save error:", error);
          reportSaveFailure(error, {
            trigger,
            op,
            projectId: targetProjectId,
            stepCount: document.steps.length,
            elementCount: elements.length,
          });
          set({ isSaving: false });

          // PR-L5-MINI: Show save failure toast (rate-limited)
          const { useUIStore } = await import("../useUIStore");
          useUIStore.getState().showSaveFailureToast();

          return false;
        }
      };

      // Keep writes ordered. A slow autosave must never arrive after a newer
      // explicit save and overwrite the latest exercise or session metadata.
      return enqueueCloudWrite(saveSnapshot);
    },

    loadFromCloud: async (projectId: string) => {
      if (!isSupabaseEnabled()) return false;

      try {
        const project = await getProject(projectId);
        if (!project) return false;

        const doc = {
          ...project.document,
          lastOpenedAt: new Date().toISOString(),
        };
        const elements = doc.steps[0]?.elements ?? [];

        set({
          document: doc,
          guestImportSeq: null,
          elements,
          selectedIds: [],
          cloudProjectId: projectId,
          history: [{ elements: structuredClone(elements), selectedIds: [] }],
          historyIndex: 0,
          currentStepIndex: 0,
          isDirty: false,
          plainPitchLinesBackup: null,
        });
        persistCloudProjectId(projectId, doc.createdAt);
        // Keep the local copy in sync with the opened project so a reload
        // restores this project, not the previously edited one.
        saveToLocalStorage(doc);

        // Record lastOpenedAt through the write queue so it can never land
        // after (and overwrite) a newer autosave of the same project.
        void enqueueCloudWrite(() =>
          updateProject(projectId, { document: doc }),
        ).catch(() => {});

        return true;
      } catch (error) {
        logger.error("Cloud load error:", error);
        return false;
      }
    },

    renameCloudProject: async (projectId, name) => {
      if (!isSupabaseEnabled()) return false;

      // The open project keeps its name in the document: change it there and
      // let autosave persist it with the rest of the board.
      if (get().cloudProjectId === projectId) {
        set((state) => ({
          document: { ...state.document, name, updatedAt: new Date().toISOString() },
        }));
        get().markDirty();
        return true;
      }

      // The name lives both in the row and in the document. Renaming only the
      // row would be undone by the next save after the project is opened.
      return enqueueCloudWrite(async () => {
        try {
          const project = await getProject(projectId);
          if (!project) return false;
          const document = { ...project.document, name };
          const valid = validateBoardDocument(document).ok;
          return Boolean(await updateProject(projectId, valid ? { name, document } : { name }));
        } catch (error) {
          logger.error("Cloud rename error:", error);
          return false;
        }
      });
    },

    fetchCloudProjects: async () => {
      if (!isSupabaseEnabled()) return;

      try {
        const projects = await getProjects();
        set({ cloudProjects: projects });
      } catch (error) {
        logger.error("Fetch projects error:", error);
      }
    },

    fetchCloudFolders: async () => {
      if (!isSupabaseEnabled()) return;

      try {
        const folders = await getFolders();
        set({ cloudFolders: folders });
      } catch (error) {
        logger.error("Fetch folders error:", error);
      }
    },

    createCloudFolder: async (name: string, color = "#3b82f6") => {
      if (!isSupabaseEnabled()) return false;

      try {
        const folder = await createFolder({ name, color });
        if (folder) {
          await get().fetchCloudFolders();
          return true;
        }
        return false;
      } catch (error) {
        logger.error("Create folder error:", error);
        return false;
      }
    },

    adoptLocalDocument: () => {
      // Only a board that was edited is stored locally; the untouched demo
      // board is not, so it never turns into a project on its own.
      if (get().cloudProjectId || !isSupabaseEnabled() || !hasLocalStorageDocument()) {
        return false;
      }
      get().markDirty();
      return true;
    },

    markDirty: () => {
      set((state) => ({ isDirty: true, changeSeq: state.changeSeq + 1 }));
      // Update project save status to 'unsaved'
      import("../useUIStore")
        .then(({ useUIStore }) => {
          useUIStore.getState().setProjectSaveStatus("unsaved");
        })
        .catch(() => {});
      get().scheduleAutoSave();
    },

    scheduleAutoSave: () => {
      const state = get();

      if (state.autoSaveTimer) {
        clearTimeout(state.autoSaveTimer);
      }

      const timer = setTimeout(() => {
        get().performAutoSave();
      }, 2000);

      set({ autoSaveTimer: timer });
    },

    performAutoSave: async () => {
      const state = get();
      if (!state.isDirty) return;

      logger.debug("[Autosave] Saving...");

      // Update status to 'saving'
      import("../useUIStore")
        .then(({ useUIStore }) => {
          useUIStore.getState().setProjectSaveStatus("saving");
        })
        .catch(() => {});

      // Always save locally regardless of cloud outcome
      state.saveDocument();
      const seqAtSave = get().changeSeq;

      let cloudSuccess = true;
      const { useAuthStore } = await import("../useAuthStore");
      if (isSupabaseEnabled() && useAuthStore.getState().isAuthenticated) {
        try {
          const ok = await state.saveToCloud("autosave");
          if (!ok) {
            logger.warn("[Autosave] Cloud save returned false");
            cloudSuccess = false;
          } else {
            logger.debug("[Autosave] Saved to cloud");
          }
        } catch (error) {
          logger.error("[Autosave] Cloud save failed:", error);
          cloudSuccess = false;
        }
      }

      if (cloudSuccess) {
        // Generate thumbnail if throttled (max once per 30s)
        const THUMBNAIL_THROTTLE_MS = 30000;
        const now = Date.now();
        if (now - state.lastThumbnailTs >= THUMBNAIL_THROTTLE_MS) {
          set({ lastThumbnailTs: now });
          // Fire-and-forget
          get()
            .generateThumbnail()
            .catch(() => {});
        }

        // Only edits made while the save was in flight keep the doc dirty.
        // (Comparing updatedAt was always true because saveToCloud stamps a
        // fresh updatedAt, which left the badge stuck on "Unsaved".)
        const hasNewerChanges = get().changeSeq !== seqAtSave;
        set({
          isDirty: hasNewerChanges,
          lastSavedAt: new Date().toISOString(),
        });

        import("../useUIStore")
          .then(({ useUIStore }) => {
            useUIStore
              .getState()
              .setProjectSaveStatus(hasNewerChanges ? "unsaved" : "saved");
          })
          .catch(() => {});
      } else {
        // Keep isDirty = true so autosave retries on next timer cycle.
        // Don't regenerate timer here — the existing markDirty/scheduleAutoSave
        // from the original user action will re-trigger via the 2s debounce.
        // Only log and notify.
        logger.warn("[Autosave] Cloud save failed — will retry");

        import("../useUIStore")
          .then(({ useUIStore }) => {
            useUIStore.getState().setProjectSaveStatus("error");
          })
          .catch(() => {});
      }
    },

    /** Manual save (Cmd+S) — saves locally, to cloud, and always generates thumbnail.
     *  Returns true if cloud save succeeded (or was not attempted), false on failure. */
    manualSave: async (): Promise<boolean> => {
      const state = get();

      // Update status
      import("../useUIStore")
        .then(({ useUIStore }) => {
          useUIStore.getState().setProjectSaveStatus("saving");
        })
        .catch(() => {});

      state.saveDocument();
      const seqAtSave = get().changeSeq;

      let cloudSuccess = true;
      const { useAuthStore } = await import("../useAuthStore");
      if (isSupabaseEnabled() && useAuthStore.getState().isAuthenticated) {
        try {
          const ok = await state.saveToCloud("manual");
          if (!ok) {
            logger.warn("[Manual save] Cloud save returned false");
            cloudSuccess = false;
          } else {
            logger.debug("[Manual save] Saved to cloud");
          }
        } catch (error) {
          logger.error("[Manual save] Cloud save failed:", error);
          cloudSuccess = false;
        }
      }

      // Always generate thumbnail on manual save (only if cloud success)
      if (cloudSuccess) {
        set({ lastThumbnailTs: Date.now() });
        await get()
          .generateThumbnail()
          .catch(() => {});
      }

      // A failed cloud save must stay dirty so autosave retries; edits made
      // during the save also keep the document dirty.
      const hasNewerChanges = get().changeSeq !== seqAtSave;
      const stillDirty = !cloudSuccess || hasNewerChanges;
      set({
        isDirty: stillDirty,
        ...(cloudSuccess ? { lastSavedAt: new Date().toISOString() } : {}),
      });

      import("../useUIStore")
        .then(({ useUIStore }) => {
          useUIStore
            .getState()
            .setProjectSaveStatus(
              !cloudSuccess ? "error" : hasNewerChanges ? "unsaved" : "saved",
            );
        })
        .catch(() => {});

      if (hasNewerChanges) get().scheduleAutoSave();

      return cloudSuccess;
    },

    /** Generate and upload thumbnail using registered generator */
    generateThumbnail: async () => {
      if (!thumbnailGenerator) return;
      const blob = await thumbnailGenerator();
      if (!blob) return;

      const { cloudProjectId } = get();
      if (!cloudProjectId) return;

      // Upload then persist the resulting URL onto the project so cards
      // in the drawer actually show a preview (works on Supabase + devCloud).
      const thumbnailUrl = await uploadThumbnail(cloudProjectId, blob);
      if (thumbnailUrl) {
        try {
          await updateProject(cloudProjectId, { thumbnail_url: thumbnailUrl });
        } catch (err) {
          logger.error("Failed to persist thumbnail_url:", err);
        }
      }
    },

    clearAutoSaveTimer: () => {
      const timer = get().autoSaveTimer;
      if (timer) {
        clearTimeout(timer);
        set({ autoSaveTimer: null });
      }
    },

    flushLocalSave: () => {
      // The untouched demo board is never dirty, so it is not stored here.
      if (!get().isDirty) return;
      get().saveDocument();
    },

    // ─── Squad bench actions ──────────────────────────────────────
    getSquad: () => {
      return boardSquad(get().document, useUIStore.getState().coachingProfile.squad);
    },

    addSquadPlayer: (name, number, team, isGoalkeeper) => {
      const { document } = get();
      const currentSquad = get().getSquad();
      if (currentSquad.filter((player) => player.team === team).length >= PREMIUM_SQUAD_PER_TEAM_LIMIT) return;
      const newPlayer = createSquadPlayer(name, number, team, isGoalkeeper);
      set({
        document: {
          ...document,
          squad: [...currentSquad, newPlayer],
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    addSquadPlayers: (players) => {
      if (players.length === 0) return;
      const { document } = get();
      const currentSquad = get().getSquad();
      const teamCounts = new Map<Team, number>();
      currentSquad.forEach((player) => teamCounts.set(player.team, (teamCounts.get(player.team) ?? 0) + 1));
      const acceptedPlayers = players.filter((player) => {
        const count = teamCounts.get(player.team) ?? 0;
        if (count >= PREMIUM_SQUAD_PER_TEAM_LIMIT) return false;
        teamCounts.set(player.team, count + 1);
        return true;
      });
      if (acceptedPlayers.length === 0) return;
      const newPlayers = acceptedPlayers.map((player) => createSquadPlayer(
        player.name,
        player.number,
        player.team,
        player.isGoalkeeper,
      ));
      set({
        document: {
          ...document,
          squad: [...currentSquad, ...newPlayers],
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    removeSquadPlayer: (id) => {
      const { document } = get();
      const currentSquad = get().getSquad();
      set({
        document: {
          ...document,
          squad: currentSquad.filter((p) => p.id !== id),
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    updateSquadPlayer: (id, updates) => {
      const { document } = get();
      const currentSquad = get().getSquad();
      const currentPlayer = currentSquad.find((player) => player.id === id);
      if (!currentPlayer) return;
      if (
        updates.team
        && updates.team !== currentPlayer.team
        && currentSquad.filter((player) => player.team === updates.team).length >= PREMIUM_SQUAD_PER_TEAM_LIMIT
      ) return;
      set({
        document: {
          ...document,
          squad: currentSquad.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    saveLineupPreset: (slot, team, name) => {
      if (slot < 0 || slot >= 50) return false;
      const { document, elements } = get();
      const players = elements.filter(
        (element): element is PlayerElement =>
          isPlayerElement(element) && element.team === team,
      );
      if (players.length === 0) return false;
      const presets = [...(document.lineupPresets ?? [])];
      while (presets.length <= slot) presets.push(null);
      presets[slot] = {
        name:
          name?.trim() ||
          `${document.teamSettings?.[team]?.name ?? "Team"} ${slot + 1}`,
        team,
        players: structuredClone(players),
        updatedAt: new Date().toISOString(),
        shortcut: presets[slot]?.shortcut ?? (slot < 9 ? slot + 1 : null),
      };
      set({
        document: {
          ...document,
          lineupPresets: presets,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
      return true;
    },

    applyLineupPreset: (slot) => {
      const { document, elements } = get();
      const preset = document.lineupPresets?.[slot];
      if (!preset) return false;
      const retained = elements.filter(
        (element) => !isPlayerElement(element) || element.team !== preset.team,
      );
      const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const players = preset.players.map((player, index) => ({
        ...structuredClone(player),
        id: `lineup-${nonce}-${index}`,
      }));
      set({
        elements: [...retained, ...players],
        groups: withoutGroupMembers(get().groups, new Set(
          elements.filter(el => isPlayerElement(el) && el.team === preset.team).map(el => el.id),
        )),
        selectedIds: players.map((player) => player.id),
      });
      get().pushHistory();
      get().markDirty();
      return true;
    },

    renameLineupPreset: (slot, name) => {
      const trimmedName = name.trim();
      const { document } = get();
      const preset = document.lineupPresets?.[slot];
      if (!preset || !trimmedName) return false;
      const presets = [...(document.lineupPresets ?? [])];
      presets[slot] = { ...preset, name: trimmedName, updatedAt: new Date().toISOString() };
      set({ document: { ...document, lineupPresets: presets, updatedAt: new Date().toISOString() } });
      get().markDirty();
      return true;
    },

    removeLineupPreset: (slot) => {
      const { document } = get();
      if (!document.lineupPresets?.[slot]) return false;
      const presets = document.lineupPresets
        .map((preset, index) => {
          if (!preset || preset.shortcut !== undefined) return preset;
          return { ...preset, shortcut: index < 9 ? index + 1 : null };
        })
        .filter((_, index) => index !== slot);
      set({ document: { ...document, lineupPresets: presets, updatedAt: new Date().toISOString() } });
      get().markDirty();
      return true;
    },

    setLineupPresetShortcut: (slot, shortcut) => {
      const { document } = get();
      const target = document.lineupPresets?.[slot];
      if (!target || (shortcut !== null && (shortcut < 1 || shortcut > 9))) return false;
      const presets = (document.lineupPresets ?? []).map((preset, index) => {
        if (!preset) return preset;
        const effectiveShortcut = preset.shortcut === undefined && index < 9 ? index + 1 : preset.shortcut;
        if (index === slot) return { ...preset, shortcut, updatedAt: new Date().toISOString() };
        if (shortcut !== null && effectiveShortcut === shortcut) return { ...preset, shortcut: null };
        return preset;
      });
      set({ document: { ...document, lineupPresets: presets, updatedAt: new Date().toISOString() } });
      get().markDirty();
      return true;
    },

    setSquad: (squad) => {
      const { document } = get();
      const teamCounts = new Map<Team, number>();
      const limitedSquad = squad.filter((player) => {
        const count = teamCounts.get(player.team) ?? 0;
        if (count >= PREMIUM_SQUAD_PER_TEAM_LIMIT) return false;
        teamCounts.set(player.team, count + 1);
        return true;
      });
      set({
        document: {
          ...document,
          squad: limitedSquad,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    setSquadVisible: (visible) => {
      const { document } = get();
      set({
        document: {
          ...document,
          squadVisible: visible,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },

    toggleSquadVisible: () => {
      const { document } = get();
      set({
        document: {
          ...document,
          squadVisible: !document.squadVisible,
          updatedAt: new Date().toISOString(),
        },
      });
      get().markDirty();
    },
  };
};
