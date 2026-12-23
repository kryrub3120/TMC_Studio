/**
 * BoardPage - Main board page component
 * Pure composition - orchestrates all board-related sections
 */

import { selectPitchBoard } from './selectPitchBoard';
import { useRef, useEffect, useState, type ReactNode } from 'react';
import {
  RightInspector, 
  SmartBottomBar,
  CommandPaletteModal, 
  CheatSheetOverlay, 
  ShortcutsHint, 
  EmptyStateOverlay, 
  ToastHint, 
  ZoomWidget,
  OfflineBanner,
  FloatingHelpButton,
  HelpSidebar,
  TutorialOverlay,
  SquadBench,
  PitchPanel,
  LayersTab,
  ObjectsTab,
  useTranslation,
} from '@tmc/ui';
import type { TutorialStep } from '@tmc/ui';
import type { PitchBoardPreset, TextElement } from '@tmc/core';
import { getPitchBoardId, DEFAULT_PITCH_SETTINGS, DEFAULT_TEAM_SETTINGS, FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT, isTextElement } from '@tmc/core';
import { getCanvasContextMenuItems, getContextMenuHeader } from '../../utils/canvasContextMenu';
import { ANIMATION_ENABLED, QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { ShowHost } from '../../stage/ShowHost';
import { setThumbnailGenerator } from '../../store/slices/documentSlice';

import { BoardTopBarSection, type BoardTopBarSectionProps } from './BoardTopBarSection';
import { BoardCanvasSection } from './BoardCanvasSection';
import { BoardEditOverlays } from './BoardEditOverlays';
import { TextAlignToolbar } from './TextAlignToolbar';
import { CanvasContextMenuOverlay, FocusModeExitBar } from './BoardOverlays';
import { useBoardPageState, type BoardPageProps } from '../routes/useBoardPageState';
import { useBoardPageHandlers } from './useBoardPageHandlers';
import { useDragTrail } from '../../hooks/useDragTrail';
import { subscribeToProgress, usePlaybackStore } from '../../store/usePlaybackStore';
import { useAnimationPlayback, useStageEventHandlers, useContextMenuHandler } from './useBoardPageEffects';
import { FocusSettings } from './FocusSettings';
import { EffectsButton } from './MotionBar';
import { RotatePitchButton } from './RotatePitchButton';
import { confirmRemoveMove } from './removeMove';
import { hasAutoFacing } from '../../utils/autoFacing';
import { useScreenLock } from '../../hooks/useScreenLock';
import { useViewportSync } from '../../hooks/useViewportSync';
import { hasCoarsePointer, shouldShowTutorial } from './tutorialVisibility';
import { WORK_PANELS, useWorkbench, type WorkPanel } from '../workbench/workbench';
import { WorkTopBar } from '../workbench/WorkTopBar';
import { WorkRail } from '../workbench/WorkRail';
import { WorkPanelFrame } from '../workbench/WorkPanelFrame';
import { LibrarySlot } from '../workbench/LibrarySlot';
import { AddPanel } from '../workbench/AddPanel';
import { SquadPanel } from '../workbench/SquadPanel';
import { PropertiesCard } from '../workbench/PropertiesCard';
import { StepCaption } from '../workbench/StepCaption';
import { auditShortcutConflicts } from '../../shortcuts/shortcutMap';

export { type BoardPageProps } from '../routes/useBoardPageState';

/** What the menu offers where there is no library, as on the admin board. */
const BOARD_PANELS = ['add', 'squad', 'pitch', 'layers'] as const;

export function BoardPage(props: BoardPageProps) {
  const { t } = useTranslation();
  const openShow = () => {
    state.pause();
    usePlaybackStore.getState().setShowOpen(true);
  };
  // Dev-time shortcut audit
  useEffect(() => { auditShortcutConflicts(); }, []);
  const {
    onOpenProjectsDrawer,
    onCloseProjectsDrawer,
    onCloseSettingsModal,
    onOpenAuthModal,
    onOpenSettingsModal,
    onOpenPricingModal,
    onRenameProject,
    onNewAnimation,
    appVersion,
    onNavigateFooter,
  } = props;

  // ─── Viewport transform ref (PR-UX-3 ETAP 1) ───────────────────────
  // BoardCanvasSection writes this every render; useStageEventHandlers reads it
  // to convert Stage screen coords → world coords without re-render coupling.
  const viewportTransformRef = useRef({ panX: 0, panY: 0, zoom: 1 });

  // State hook
  const state = useBoardPageState(props);
  const isExportingAnimation = usePlaybackStore((s) => s.isExporting);
  const isWide = useWorkbench();
  /** The menu at the side with its panels; phones and Focus have their own layout. */
  const isWorkbench = isWide && !state.focusMode;
  const workPanel = useUIStore((s) => s.workPanel);
  const isPanelWide = useUIStore((s) => s.isPanelWide);
  const { setWorkPanel, setPanelWide } = useUIStore.getState();

  // Board (pitch) selection from the TopBar dropdown. Switching a board resets
  // the drawing — confirm first, but only when there are elements to lose.
  const activeBoardId = getPitchBoardId(state.pitchSettings ?? DEFAULT_PITCH_SETTINGS);
  const handleSelectBoard = (board: PitchBoardPreset) => selectPitchBoard(board, t);

  // ─── First element celebration ─────────────────────────────────────
  const [showCelebration, setShowCelebration] = useState(false);
  // Tutorial-driven: which toolbar dropdown to force open for the active step.
  const [tutorialMenu, setTutorialMenu] = useState<string | null>(null);
  const [resizingTextId, setResizingTextId] = useState<string | null>(null);
  const prevElementCount = useRef(0);
  useEffect(() => {
    if (prevElementCount.current === 0 && state.elements.length > 0) {
      setShowCelebration(true);
      const timer = setTimeout(() => setShowCelebration(false), 2200);
      return () => clearTimeout(timer);
    }
    prevElementCount.current = state.elements.length;
  }, [state.elements.length]);
  
  // Handlers hook
  const dragTrail = useDragTrail();
  const handlers = useBoardPageHandlers({
    ...state,
    takeDragTrail: dragTrail.take,
    handleExportPNG: state.exportController.exportPNG,
    handleExportAllSteps: state.exportController.exportAllSteps,
    handleExportGIF: state.exportController.exportGIF,
    handleExportPDF: state.exportController.exportPDF,
    handleExportSVG: state.exportController.exportSVG,
    stepsCount: state.boardDoc.steps.length,
    hideMenu: state.contextMenu.hideMenu,
    menuElementId: state.contextMenu.menuState.elementId,
    clearSelection: state.clearSelection,
  });

  const speed = usePlaybackStore((s) => s.speed);
  const nextSpeed = usePlaybackStore((s) => s.nextSpeed);

  // Animation playback
  useAnimationPlayback({
    isPlaying: state.isPlaying && !isExportingAnimation,
    isLooping: state.isLooping,
    stepDuration: state.stepDuration / speed,
    stepsCount: state.stepsData.length,
    pause: state.pause,
    goToStep: state.goToStep,
    nextStep: state.nextStep,
    setAnimationProgress: state.setAnimationProgress,
  });

  // Stage event handlers
  const stageHandlers = useStageEventHandlers({
    drawingController: state.drawingController,
    canvasEventsController: state.canvasEventsController,
    activeTool: state.activeTool,
    clearSelection: state.clearSelection,
    marqueeStart: state.canvasEventsController.marqueeStart,
    // ✅ ETAP 1: Stable getter for viewport transform (no re-render on pan/zoom)
    getViewportTransform: () => viewportTransformRef.current,
  });

  // Context menu handler
  const contextMenuHandler = useContextMenuHandler({
    elements: state.elements,
    selectedIds: state.selectedIds,
    selectElement: state.selectElement,
    clearSelection: state.clearSelection,
    showMenu: state.contextMenu.showMenu,
  });

  const rotatePitch = useBoardStore((s) => s.rotatePitch);
  // Beside the steps the zoom does not cover the pitch. A narrow or upright screen has
  // no room there, but it has some under the pitch.
  const zoomInBar = (state.breakpoint === 'lg' || state.breakpoint === 'xl') && (isWorkbench || !state.bottomBarCollapsed);
  const zoomProps = {
    zoom: state.zoom,
    locked: state.viewportLocked,
    onZoomIn: state.zoomIn,
    onZoomOut: state.zoomOut,
    onZoomFit: state.zoomFit,
    onToggleLock: () => state.toggleViewportLock?.(),
  };

  // Viewport sync (responsive breakpoints)
  useViewportSync();
  useScreenLock();

  // ─── Register thumbnail generator (Sprint G) ──────────────────────
  useEffect(() => {
    setThumbnailGenerator(async () => {
      const stage = state.stageRef.current;
      if (!stage) return null;
      try {
        const canvas = stage.toCanvas({ pixelRatio: 0.25 });
        return await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, 'image/png');
        });
      } catch {
        return null;
      }
    });
    return () => setThumbnailGenerator(null);
  }, [state.stageRef]);

  // Tutorial trigger (Sprint F): show once per user (rules in tutorialVisibility.ts).
  // New boards include an initial lineup, so this cannot depend on elements.length.
  const tutorialModalOpen = props.tutorialModalOpen ?? false;
  const startedFromContentImport = props.startedFromContentImport ?? false;
  useEffect(() => {
    state.setShowTutorial(shouldShowTutorial({
      tutorialCompleted: state.tutorialCompleted,
      forceVisible: state.tutorialForceVisible,
      isPrintMode: state.isPrintMode,
      cheatSheetVisible: state.cheatSheetVisible,
      helpSidebarOpen: state.helpSidebarOpen,
      modalOpen: tutorialModalOpen,
      startedFromContentImport,
      coarsePointer: hasCoarsePointer(),
      focusMode: state.focusMode,
    }));
  }, [
    state.tutorialCompleted, state.tutorialForceVisible, state.isPrintMode, state.focusMode,
    state.cheatSheetVisible, state.helpSidebarOpen, state.setShowTutorial,
    tutorialModalOpen, startedFromContentImport,
  ]);

  const handleTutorialDismiss = () => {
    setTutorialMenu(null);
    onCloseProjectsDrawer();
    onCloseSettingsModal();
    state.setTutorialCompleted(true);
    state.setShowTutorial(false);
    // UX-C: restore user's original Squad Bench preference after tutorial
    if (tutorialSquadPreference !== null) {
      state.setSquadVisible(tutorialSquadPreference);
      tutorialSquadPreference = null;
    }
  };

  const handleTutorialComplete = () => {
    setTutorialMenu(null);
    onCloseProjectsDrawer();
    onCloseSettingsModal();
    state.setTutorialCompleted(true);
    state.setShowTutorial(false);
    // UX-C: restore user's original Squad Bench preference after tutorial
    if (tutorialSquadPreference !== null) {
      state.setSquadVisible(tutorialSquadPreference);
      tutorialSquadPreference = null;
    }
  };

  // UX-C: track original Squad Bench preference for tutorial restore
  let tutorialSquadPreference: boolean | null = null;

  // Reveal the real element each tutorial step describes, so the coach sees the
  // actual panel open — not just a label floating over a collapsed strip.
  const handleTutorialStepShow = (step: TutorialStep) => {
    // Open the real toolbar dropdown for steps that describe one, so the coach
    // sees the actual menu — not a mock. null closes any open tutorial menu.
    const menuForDemo: Record<string, string> = {
      shortcuts: 'players',
      arrows: 'arrows',
      equipment: 'equipment',
      export: 'export',
    };
    setTutorialMenu(menuForDemo[step.demo] ?? null);
    const showsPanel = isWorkbench && step.demo !== 'save';

    // Full-screen overlays (Projects drawer + Settings modal): open only on the
    // step that describes them, and make sure they're closed on every other step.
    if (step.demo === 'save') onOpenProjectsDrawer();
    else onCloseProjectsDrawer();
    if (step.demo === 'team') onOpenSettingsModal();
    else onCloseSettingsModal();
    if (showsPanel) {
      setWorkPanel(step.demo === 'squad' ? 'squad' : 'add');
      if (menuForDemo[step.demo]) {
        requestAnimationFrame(() => document.querySelector(step.targetSelector ?? '')?.scrollIntoView({ block: 'nearest' }));
      }
    }

    switch (step.demo) {
      case 'orientation': {
        if (!state.inspectorOpen) state.setInspectorOpen(true);
        // Select a player so the Inspector shows the real orientation/vision
        // controls instead of the empty quick-actions panel.
        const firstPlayer = state.elements.find((el: any) => el.type === 'player');
        if (firstPlayer) state.selectElement(firstPlayer.id, false);
        break;
      }
      case 'squad':
        // UX-C: save original preference, temporarily show bench
        if (tutorialSquadPreference === null) {
          tutorialSquadPreference = state.squadVisible;
        }
        if (!state.squadVisible) state.setSquadVisible(true);
        break;
      case 'steps':
        if (state.bottomBarHeight < 140) state.setBottomBarHeight(140);
        break;
      default:
        break;
    }
  };

  const handleRestartTutorial = () => {
    state.replayTutorial();
    state.setHelpSidebarOpen(false);
  };

  // Single selected, non-editing text element — drives the floating
  // alignment mini-toolbar (mouse-friendly counterpart to Alt+Left/Right).
  const selectedTextForAlignToolbar: TextElement | undefined = (() => {
    if (state.isPlaying || state.selectedIds.length !== 1) return undefined;
    const el = state.elements.find((e) => e.id === state.selectedIds[0]);
    if (!el || !isTextElement(el)) return undefined;
    if (state.editOverlay.text.editingId === el.id) return undefined;
    if (resizingTextId === el.id) return undefined;
    return el;
  })();

  // Screen (page) position for the toolbar, read straight from Konva's own
  // rendered transform via getClientRect — deliberately NOT reusing the
  // CSS calc()-based getStyleForPosition/getTextStyle formula, which only
  // accounts for the raw user zoom and not the separate `fitZoom`/pan that
  // BoardCanvasSection computes internally for "fit to view". That mismatch
  // is what sent the toolbar flying off to an unrelated part of the board.
  // getClientRect({relativeTo: stage}) already reflects the real, current
  // zoom+pan Konva is applying, so this stays correct at any viewport state.
  const alignToolbarScreenPos = (() => {
    if (!selectedTextForAlignToolbar) return null;
    const stage = state.stageRef.current;
    if (!stage) return null;
    const node = stage.findOne('#' + selectedTextForAlignToolbar.id);
    if (!node) return null;
    const stageBox = stage.container().getBoundingClientRect();
    const nodeBox = node.getClientRect({ relativeTo: stage });
    return {
      left: stageBox.left + nodeBox.x + nodeBox.width / 2,
      top: stageBox.top + nodeBox.y,
    };
  })();

  const selectionProps = {
    selectedElement: state.inspectorElement,
    onUpdateElement: handlers.handleUpdateElement,
    onSetArrowDefault: handlers.handleSetArrowDefault,
    onSetZoneDefault: handlers.handleSetZoneDefault,
    onSetElementDefault: handlers.handleSetElementDefault,
    onToggleSelectedLock: state.toggleSelectedLock,
    onQuickAction: handlers.handleQuickAction,
    playerOrientationSettings: state.playerOrientationSettings,
    onUpdatePlayerOrientation: state.updatePlayerOrientationSettings,
    isAutoNumbering: state.isAutoNumbering,
    onToggleAutoNumbering: handlers.contextMenuActions.onToggleAutoNumbering,
    onRenumberArrows: () => {
      useBoardStore.getState().renumberAllArrowsWithHistory();
    },
    onUpdateSelectedElements: (u: { opacity?: number; showLabel?: boolean }) => useBoardStore.getState().updateSelectedElements(u),
    labelInputRef: state.labelInputRef,
    selectedCount: state.selectedIds.length,
  };
  const layerProps = {
    groups: state.groups,
    layerVisibility: state.layerVisibility,
    onSelectGroup: state.selectGroup,
    onToggleGroupLock: state.toggleGroupLock,
    onToggleGroupVisibility: state.toggleGroupVisibility,
    onRenameGroup: state.renameGroup,
  };
  const selected = state.elements.find((element) => element.id === state.selectedIds[0]);
  const selectedAt = !selected ? 0
    : 'startPoint' in selected ? (selected.startPoint.x + selected.endPoint.x) / 2
      : 'points' in selected && selected.type === 'drawing' ? selected.points[0]
        : 'position' in selected ? selected.position.x : 0;
  const isSelectionOnTheRight = selectedAt > state.canvasWidth / 2;

  const closePanel = () => setWorkPanel(null);
  const toggleWide = () => setPanelWide(!isPanelWide);
  const frame = (panel: WorkPanel, content: ReactNode, widen?: () => void) => (
    <WorkPanelFrame title={t(`workbench.items.${panel}`)} testId={`panel-${panel}`} onClose={closePanel}
      isWide={isPanelWide} onToggleWide={widen}>{content}</WorkPanelFrame>
  );
  const panels: Record<WorkPanel, () => ReactNode> = {
    library: () => <LibrarySlot isWide={isPanelWide} />,
    add: () => frame('add', <AddPanel />),
    squad: () => frame('squad', <SquadPanel isPro={state.authIsPro} isWide={isPanelWide} onUpgrade={() => onOpenPricingModal()}
      onOpenSettings={() => onOpenSettingsModal('squad')} onEditLineup={(slot) => { props.onEditLineupPreset(slot, 'bench'); }} />, toggleWide),
    exercise: () => frame('exercise', props.coachingPanels?.exercise),
    plan: () => frame('plan', props.coachingPanels?.plan),
    pitch: () => frame('pitch', (
      <div className="p-4">
        <PitchPanel pitchSettings={state.pitchSettings ?? DEFAULT_PITCH_SETTINGS} onUpdatePitch={state.updatePitchSettings}
          onSelectBoard={handleSelectBoard} onRotatePitch={rotatePitch} isPrintMode={state.isPrintMode} onTogglePrintMode={state.togglePrintMode} />
      </div>
    )),
    layers: () => frame('layers', (
      <>
        <LayersTab {...layerProps} onToggle={state.toggleLayerVisibility} />
        <div className="border-t border-border">
          <ObjectsTab elements={state.elementsList} selectedElement={state.inspectorElement} layerVisibility={state.layerVisibility}
            onSelectElement={(id) => state.selectElement(id, false)} />
        </div>
      </>
    )),
  };
  const isPanelAvailable = !!workPanel && (!!props.coachingPanels || (BOARD_PANELS as readonly WorkPanel[]).includes(workPanel));
  const openPanel = isPanelAvailable && panels[workPanel]();

  const topBarProps: BoardTopBarSectionProps = {
    tutorialMenu: tutorialMenu,
    projectName: state.boardDoc.name,
    isSaved: state.isSaved,
    isSyncing: state.isSaving,
    stepInfo: state.boardDoc.steps.length > 1 ? t('bottomSteps.counter', { current: state.currentStepIndex + 1, total: state.boardDoc.steps.length }) : undefined,
    authIsPro: state.authIsPro,
    authIsAuthenticated: state.authIsAuthenticated,
    userInitials: state.authUser?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || (state.authIsAuthenticated ? 'U' : '?'),
    focusMode: state.focusMode,
    theme: state.theme,
    isOnline: state.isOnline,
    onExport: (format) => {
      switch (format) {
        case 'png': state.exportController.exportPNG(); break;
        case 'png-all': state.exportController.exportAllSteps(); break;
        case 'jpg': state.exportController.exportJPG(); break;
        case 'pdf': state.exportController.exportPDF(); break;
        case 'gif': state.exportController.exportGIF(); break;
        case 'svg': state.exportController.exportSVG(); break;
      }
    },
    onToggleFocus: state.toggleFocusMode,
    onToggleTheme: state.toggleTheme,
    onOpenPalette: state.openCommandPalette,
    onOpenHelp: () => {
        // Mutex: close Inspector on mobile when opening CheatSheet
        if (!state.cheatSheetVisible && state.inspectorOpen && (state.breakpoint === 'sm' || state.breakpoint === 'md')) {
          state.setInspectorOpen(false);
        }
        state.toggleCheatSheet();
      },
    onSelectArrowTool: (type) => {
      const tool = type === 'pass'
        ? 'arrow-pass'
        : type === 'run'
          ? 'arrow-run'
          : type === 'shoot'
            ? 'arrow-shoot'
            : 'arrow-dribble';
      state.setActiveTool(tool);
    },
    onSelectZoneTool: (shape) => {
      state.setActiveTool(
        shape === 'ellipse' ? 'zone-ellipse' : shape === 'polygon' ? 'zone-polygon' : 'zone'
      );
    },
    onAddEquipment: state.addEquipmentAtCursor,
    onAddBall: (variant) => (variant === 'cluster' ? state.addBallGroupAtCursor() : state.addBallAtCursor()),
    onAddPlayer: (team) => state.addPlayerAtCursor(team),
    onOpenSquadSettings: () => onOpenSettingsModal('squad'),
    onOpenProjects: onOpenProjectsDrawer,
    onSelectBoard: handleSelectBoard,
    activeBoardId: activeBoardId,
    onRenameProject: onRenameProject,
    onNewAnimation: onNewAnimation,
    onToggleInspector: state.toggleInspector,
    onOpenAccount: state.authIsAuthenticated ? onOpenSettingsModal : onOpenAuthModal,
    onUpgrade: onOpenPricingModal,
    onLogout: state.authIsAuthenticated ? state.signOut : undefined,
    onOpenSettings: () => onOpenSettingsModal('preferences'),
    // DEV-ONLY: "Test login" plan switcher in the account menu.
    // Remove this prop (and useAuthStore.devLogin) once done testing.
    onDevLogin: import.meta.env.DEV ? state.devLogin : undefined,
    // DEV-ONLY: "Clear dev data" button in the account menu.
    // Remove this prop (and useAuthStore.devClearData) once done testing.
    onClearDevData: import.meta.env.DEV ? state.devClearData : undefined,
  };

  return (
    <div className="board-page h-screen flex flex-col bg-bg overflow-hidden">
      {isWorkbench
        ? <WorkTopBar {...topBarProps} canUndo={state.canUndo} canRedo={state.canRedo} onUndo={state.undo} onRedo={state.redo}
            onVideo={QUICK_ANIMATION_ENABLED ? openShow : undefined} />
        : <BoardTopBarSection {...topBarProps} />}
      {props.lineupEdit && (
        <div className="z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-accent/30 bg-surface px-3 py-2 shadow-sm sm:px-5" data-testid="lineup-edit-bar">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent" />
              <p className="truncate text-sm font-semibold text-text">{t('settings.editingLineup')}: {props.lineupEdit.name}</p>
            </div>
            <p className="mt-0.5 pl-[18px] text-xs text-muted">{t('settings.editingLineupHint')}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={props.lineupEdit.onCancel} className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:border-accent">{t('settings.cancelLineupEdit')}</button>
            <button type="button" onClick={props.lineupEdit.onSave} className="rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-[#062016]">{t('settings.saveLineupChanges')}</button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
      {isWorkbench && !state.isPrintMode && (
        <WorkRail items={props.coachingPanels ? WORK_PANELS : BOARD_PANELS} active={workPanel}
          onPick={(item) => setWorkPanel(item === workPanel || item === 'board' ? null : item)}
          onHelp={state.toggleHelpSidebar} onOpenSettings={() => onOpenSettingsModal('preferences')}
          onOpenPalette={state.openCommandPalette} onOpenShortcuts={() => state.setCheatSheetVisible(true)}
          onNavigate={onNavigateFooter} version={appVersion} />
      )}
      <div className="relative flex min-w-0 flex-1 flex-col">
      {/* Main content */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {isWorkbench && !state.isPrintMode && openPanel}
        {/* Canvas area */}
      <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden p-2 sm:p-3 relative"
        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
        onDrop={(e) => {
          e.preventDefault();
          try {
            const data = JSON.parse(e.dataTransfer.getData('text/plain'));
            if (data && data.name !== undefined && data.number !== undefined) {
              const stage = state.stageRef.current;
              const rect = stage?.container().getBoundingClientRect();
              const { panX, panY, zoom } = viewportTransformRef.current;
              const dropPosition = rect && zoom > 0
                ? {
                    x: (e.clientX - rect.left - panX) / zoom,
                    y: (e.clientY - rect.top - panY) / zoom,
                  }
                : undefined;
              state.addPlayerFromSquad(data.team, data.name, data.number, dropPosition, data.isGoalkeeper === true || data.number === 1);
            }
          } catch { /* not a squad player drop */ }
        }}
      >
          <BoardCanvasSection
            coachPro={state.authIsPro}
            onManageSquad={() => onOpenSettingsModal('squad')}
            stageRef={state.stageRef}
            canvasWidth={state.canvasWidth}
            canvasHeight={state.canvasHeight}
            zoom={state.effectiveZoom}
            pitchConfig={state.pitchConfig}
            pitchSettings={state.pitchSettings}
            teamSettings={state.teamSettings ?? DEFAULT_TEAM_SETTINGS}
            playerOrientationSettings={state.playerOrientationSettings}
            gridVisible={state.gridVisible}
            layerVisibility={state.layerVisibility}
            hiddenByGroup={state.hiddenByGroup}
            elements={state.elements}
            selectedIds={state.selectedIds}
            isElementLocked={state.isElementLocked}
            isPlaying={state.isPlaying}
            activeTool={state.activeTool}
            isPrintMode={state.isPrintMode}
            marqueeStart={state.canvasEventsController.marqueeStart}
            marqueeEnd={state.canvasEventsController.marqueeEnd}
            drawingStart={state.drawingController.drawingStart}
            drawingEnd={state.drawingController.drawingEnd}
            freehandPoints={state.drawingController.freehandPoints}
            polygonPoints={state.drawingController.polygonPoints}
            polygonCursor={state.drawingController.polygonCursor}
            nextStepElements={state.boardDoc.steps[state.currentStepIndex + 1]?.elements ?? null}
            previousStepElements={QUICK_ANIMATION_ENABLED ? state.boardDoc.steps[state.currentStepIndex - 1]?.elements : undefined}
            stepOutline={state.boardDoc.steps[state.currentStepIndex]?.outline}
            stepOutlines={state.boardDoc.steps[state.currentStepIndex]?.outlines}
            autoFacing={hasAutoFacing(state.boardDoc)}
            emptyStateOverlay={
              // The "Add" panel already offers the same and the card would cover the pitch beside it.
              isWorkbench && workPanel === 'add' ? null : <EmptyStateOverlay
                isVisible={state.elements.length === 0}
                showCelebration={showCelebration}
                onAddPlayer={() => state.addPlayerAtCursor('home')}
                onAddBall={state.addBallAtCursor}
                onAddArrow={() => state.addArrowAtCursor(state.defaultArrowType)}
                onOpenPalette={state.openCommandPalette}
              />
            }
            onStageClick={stageHandlers.handleStageClick}
            onStageMouseDown={stageHandlers.handleStageMouseDown}
            onStageMouseMove={stageHandlers.handleStageMouseMove}
            onStageMouseUp={stageHandlers.handleStageMouseUp}
            onViewportPanStart={state.canvasEventsController.cancelMarquee}
            onStageDblClick={stageHandlers.handleStageDblClick}
            onContextMenu={contextMenuHandler}
            onElementSelect={handlers.handleElementSelect}
            onElementDragEnd={handlers.handleElementDragEnd}
            onElementDragStart={(id, mouseX, mouseY) => state.canvasEventsController.startMultiDrag(id, mouseX ?? 0, mouseY ?? 0)}
            onStageDragStart={dragTrail.start}
            onStageDragMove={dragTrail.move}
            onResizeZone={state.resizeZone}
            onUpdateZonePoints={state.updateZonePoints}
            onRotateEquipment={(id, delta) => {
              const store = useBoardStore.getState();
              if (store.selectedIds.length === 1 && store.selectedIds[0] === id) store.rotateSelected(delta);
            }}
            onResizeEquipment={state.setEquipmentScale}
            onUpdateArrowEndpoint={state.updateArrowEndpoint}
            onPlayerQuickEdit={handlers.handlePlayerQuickEdit}
            onTextDoubleClick={handlers.handleTextDoubleClick}
            onResizeText={(id, boxWidth, position) => {
              useBoardStore.getState().updateTextProperties(id, { boxWidth, ...(position ? { position } : {}) });
            }}
            onTextResizeStateChange={(id, isResizing) => {
              setResizingTextId((current) => (isResizing ? id : current === id ? null : current));
            }}
            pushHistory={state.pushHistory}
            onOrientationPreview={handlers.handleOrientationPreview}
            onOrientationCommit={handlers.handleOrientationCommit}
            useNewCanvas={state.USE_NEW_CANVAS}
            activeCanvasInteraction={state.activeCanvasInteraction}
            viewportTransformRef={viewportTransformRef}
          />

          {!state.authIsPro && !state.isPrintMode && !state.focusMode && (
            <div
              className="pointer-events-none absolute bottom-5 right-20 z-[2] select-none rounded-md border border-border/60 bg-surface/70 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-muted/70 shadow-sm backdrop-blur"
              aria-hidden="true"
            >
              TMC STUDIO
            </div>
          )}

          {QUICK_ANIMATION_ENABLED && <ShowHost hiddenIds={state.hiddenByGroup} onSignIn={onOpenAuthModal} onSeePro={() => onOpenPricingModal()} />}

          {/* Shortcuts Hint (one-time) */}
          {!state.focusMode && !isWorkbench && (
            <ShortcutsHint
              isVisible={!state.hasSeenShortcutsHint && !state.cheatSheetVisible}
              onDismiss={() => state.setHasSeenShortcutsHint(true)}
              onClick={() => {
                state.setCheatSheetVisible(true);
                state.setHasSeenShortcutsHint(true);
              }}
            />
          )}

          {/* Floating Cheat Sheet — its trigger is in the menu of the workbench */}
          {!state.focusMode && (!isWorkbench || state.cheatSheetVisible) && (
            <CheatSheetOverlay
              isVisible={state.cheatSheetVisible}
              onClose={state.toggleCheatSheet}
              showAnimationShortcuts={ANIMATION_ENABLED}
            />
          )}

          {/* Floating Help Button (Sprint E) */}
          {!state.focusMode && !isWorkbench && (
            <FloatingHelpButton
              onClick={state.toggleHelpSidebar}
              isPrintMode={state.isPrintMode}
            />
          )}

          {/* Help Sidebar (Sprint E) */}
          <HelpSidebar
            isOpen={!state.focusMode && state.helpSidebarOpen}
            onClose={() => state.setHelpSidebarOpen(false)}
            onZoomFit={state.zoomFit}
            onToggleFocus={state.toggleFocusMode}
            onTogglePrint={state.togglePrintMode}
            saveStatus={state.projectSaveStatus}
            isPrintMode={state.isPrintMode}
            onRestartTutorial={handleRestartTutorial}
            plan={state.plan}
            onOpenPricing={props.onOpenPricingModal}
            onOpenTeamPanel={() => props.onOpenSettingsModal('club')}
            onOpenSettings={props.onOpenSettingsModal}
            onOpenAuthModal={props.onOpenAuthModal}
          />

          {/* Tutorial Overlay (Sprint F + H1) — role-aware, controlled by state.showTutorial */}
          {state.showTutorial && (
            <TutorialOverlay
              isVisible={true}
              onDismiss={handleTutorialDismiss}
              onComplete={handleTutorialComplete}
              onStepShow={handleTutorialStepShow}
              plan={state.plan}
            />
          )}

          {/* Zoom Widget */}
          {!state.focusMode && !zoomInBar && <ZoomWidget {...zoomProps} />}

          {/* Edit overlays (text + player number) */}
          <BoardEditOverlays
            text={{
              elementExists: !!state.editOverlay.text.element,
              value: state.editOverlay.text.value,
              onChange: state.editOverlay.text.setValue,
              onKeyDown: state.editOverlay.text.onKeyDown,
              onBlur: state.editOverlay.text.save,
              style: state.editOverlay.overlay.getTextStyle(),
              inputStyle: state.editOverlay.text.element ? {
                fontSize: state.editOverlay.text.element.fontSize,
                fontWeight: state.editOverlay.text.element.bold ? 'bold' : 'normal',
                fontFamily: state.editOverlay.text.element.fontFamily,
              } : null,
              hintText: t('textEdit.hint'),
            }}
            player={{
              elementExists: !!state.editOverlay.player.element,
              value: state.editOverlay.player.value,
              onChange: state.editOverlay.player.setValue,
              onKeyDown: state.editOverlay.player.onKeyDown,
              onBlur: state.editOverlay.player.save,
              style: state.editOverlay.overlay.getPlayerStyle(),
            }}
          />

          {/* Text format mini-toolbar (bold/italic/align) — floats above a selected, non-editing text element */}
          {selectedTextForAlignToolbar && alignToolbarScreenPos && (
            <TextAlignToolbar
              visible
              style={alignToolbarScreenPos}
              align={selectedTextForAlignToolbar.textAlign ?? 'left'}
              onSetAlign={(align) => {
                useBoardStore.getState().updateTextProperties(selectedTextForAlignToolbar.id, { textAlign: align });
              }}
              bold={!!selectedTextForAlignToolbar.bold}
              italic={!!selectedTextForAlignToolbar.italic}
              onToggleBold={() => {
                useBoardStore.getState().updateTextProperties(selectedTextForAlignToolbar.id, { bold: !selectedTextForAlignToolbar.bold });
              }}
              onToggleItalic={() => {
                useBoardStore.getState().updateTextProperties(selectedTextForAlignToolbar.id, { italic: !selectedTextForAlignToolbar.italic });
              }}
            />
          )}

          {/* Context Menu */}
          <CanvasContextMenuOverlay
            visible={state.contextMenu.menuState.visible}
            x={state.contextMenu.menuState.x}
            y={state.contextMenu.menuState.y}
            header={getContextMenuHeader(state.elements.find(el => el.id === state.contextMenu.menuState.elementId) ?? null, t)}
            items={getCanvasContextMenuItems(
              state.elements.find(el => el.id === state.contextMenu.menuState.elementId) ?? null,
              {
                ...handlers.contextMenuActions,
                isAutoNumbering: state.isAutoNumbering,
              },
              state.selectedIds.length,
              t
            )}
            onClose={state.contextMenu.hideMenu}
          />
          {isWorkbench && !state.isPrintMode && !state.isPlaying && (
            <PropertiesCard {...selectionProps} side={isSelectionOnTheRight ? 'left' : 'right'}
              isOpen={state.inspectorOpen} onToggle={state.toggleInspector} />
          )}
        </div>

        {/* Right Inspector */}
        {!state.focusMode && !isWorkbench && (
        <RightInspector
          {...selectionProps}
          {...layerProps}
          isOpen={state.inspectorOpen}
          width={state.inspectorWidth}
          onWidthChange={state.setInspectorWidth}
          activeTab={state.inspectorActiveTab}
          onActiveTabChange={state.setInspectorActiveTab}
          onToggle={() => {
            // Mutex: close CheatSheet when Inspector opens
            if (!state.inspectorOpen && state.cheatSheetVisible) {
              state.setCheatSheetVisible(false);
            }
            state.toggleInspector();
          }}
          breakpoint={state.breakpoint}
          elements={state.elementsList}
          onSelectElement={(id) => state.selectElement(id, false)}
          onToggleLayerVisibility={state.toggleLayerVisibility}
        />
        )}
      </div>

      {!state.focusMode && <>
      {/* Squad Bench — pełnowymiarowy pasek w normalnym flow, tuż nad animacją.
          Bierze tylko tyle wysokości, ile ma treści (cienki gdy zwinięty), więc
          obszar roboczy (wiersz flex-1) automatycznie się do niego dokleja —
          brak rezerwowanej pustej przestrzeni. */}
      {!isWorkbench && <div className="relative z-40 w-full shrink-0 overflow-visible border-t border-border bg-surface">
        <SquadBench
          squad={state.squad}
          visible={state.squadVisible}
          canAccess={state.authIsPro}
          freeLimit={FREE_SQUAD_LIMIT}
          premiumPerTeamLimit={PREMIUM_SQUAD_PER_TEAM_LIMIT}
          onToggle={state.toggleSquadVisible}
          onOpenSettings={() => onOpenSettingsModal('squad')}
          onDragStart={() => {}}
          teamSettings={state.teamSettings}
          onQuickAddPlayer={(name, number, team, isGoalkeeper) => state.addSquadPlayer(name, number, team, isGoalkeeper)}
          onRemovePlayer={(id) => state.removeSquadPlayer(id)}
          lineupPresets={state.boardDoc.lineupPresets}
          onApplyLineupPreset={(slot) => useBoardStore.getState().applyLineupPreset(slot)}
          onEditLineupPreset={(slot) => { props.onEditLineupPreset(slot, 'bench'); }}
        />
      </div>}
      <SmartBottomBar
        stepsOnly={isWorkbench}
        elementCount={state.elements.length}
        canUndo={state.canUndo}
        canRedo={state.canRedo}
        onUndo={state.undo}
        onRedo={state.redo}
        onAddPlayer={() => state.addPlayerAtCursor('home')}
        onAddBall={state.addBallAtCursor}
        onAddArrow={() => state.addArrowAtCursor(state.defaultArrowType)}
        onOpenPalette={state.openCommandPalette}
        animationEnabled={ANIMATION_ENABLED}
        steps={state.stepsData}
        currentStepIndex={state.currentStepIndex}
        isPlaying={state.isPlaying}
        isLooping={state.isLooping}
        duration={state.stepDuration}
        onStepSelect={state.goToStep}
        onAddStep={state.addStep}
        onDeleteStep={(index) => confirmRemoveMove(index, t)}
        onDuplicateStep={state.duplicateStep}
        onMoveStep={state.moveStep}
        onRenameStep={state.renameStep}
        onPlay={state.play}
        onPause={state.pause}
        onOpenShow={QUICK_ANIMATION_ENABLED ? openShow : undefined}
        onPrevStep={state.prevStep}
        onNextStep={state.nextStep}
        onToggleLoop={state.toggleLoop}
        onDurationChange={state.setStepDuration}
        speed={speed}
        onSpeedChange={nextSpeed}
        subscribeProgress={subscribeToProgress}
        stepInfo={state.boardDoc.steps.length > 1 ? t('bottomSteps.counter', { current: state.currentStepIndex + 1, total: state.boardDoc.steps.length }) : undefined}
        height={isWorkbench ? 76 : state.bottomBarHeight}
        onHeightChange={isWorkbench ? undefined : state.setBottomBarHeight}
        collapsed={!isWorkbench && state.bottomBarCollapsed}
        onToggleCollapsed={isWorkbench ? undefined : state.toggleBottomBarCollapsed}
        trailing={zoomInBar ? <>{isWorkbench && ANIMATION_ENABLED && <StepCaption />}{QUICK_ANIMATION_ENABLED && <EffectsButton />}<RotatePitchButton /><ZoomWidget {...zoomProps} inline /></> : undefined}
        version={appVersion}
        onNavigate={onNavigateFooter}
      />

      </>}
      </div>
      </div>
      {/* Command Palette */}
      <CommandPaletteModal
        isOpen={state.commandPaletteOpen}
        onClose={state.closeCommandPalette}
        actions={handlers.commandActions}
      />

      {/* Toast */}
      <ToastHint message={state.activeToast?.message ?? null} />

      {state.focusMode && !state.isPrintMode && <FocusSettings pitchSettings={state.pitchSettings}
        onUpdatePitch={state.updatePitchSettings} onSelectBoard={handleSelectBoard}
        onRotatePitch={rotatePitch}
        onNewAnimation={onNewAnimation} onRename={onRenameProject} onOpenProjects={onOpenProjectsDrawer}
        saveState={!state.isOnline ? 'offline' : state.isSaving ? 'saving' : state.isSaved ? 'saved' : 'unsaved'} />}
      {/* Focus Mode Exit */}
      <FocusModeExitBar
        focusMode={state.focusMode}
        onExitFocusMode={state.toggleFocusMode}
      />
      
      {/* Offline Banner (PR-L5-MINI) */}
      <OfflineBanner isVisible={!state.isOnline} />
    </div>
  );
}
