/**
 * BoardPage - Main board page component
 * Pure composition - orchestrates all board-related sections
 */

import { RailPitch } from './RailPitch';
import { RailCoaching } from '../coaching/RailCoaching';
import { BoardRail, type BoardPanel } from './BoardRail';
import { useUIStore, type ActiveTool } from '../../store/useUIStore';
import { SquadStrip } from './SquadStrip';
import { ViewButton, ViewStrip } from './ViewStrip';
import { boardCanvas } from '../../utils/exportUtils';
import { selectPitchBoard } from './selectPitchBoard';
import { useRef, useEffect, useState } from 'react';
import {
  BoardTools,
  RightInspector,
  SmartBottomBar,
  BoardFooterLinks,
  CommandPaletteModal, 
  ShortcutsStrip,
  Tooltips,
  ShortcutsHint, 
  EmptyStateOverlay, 
  ToastHint, 
  ZoomWidget,
  OfflineBanner,
  TutorialOverlay,
  SquadBench,
  useTranslation,
  SETTINGS_PANEL_SPACE,
} from '@tmc/ui';
import type { TutorialStep } from '@tmc/ui';
import type { PitchBoardPreset, TextElement } from '@tmc/core';
import { getPitchBoardId, DEFAULT_PITCH_SETTINGS, DEFAULT_TEAM_SETTINGS, FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT, isTextElement } from '@tmc/core';
import { ANIMATION_ENABLED, QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { useBoardStore } from '../../store';
import { ShowHost } from '../../stage/ShowHost';
import { setThumbnailGenerator } from '../../store/slices/documentSlice';

import { BoardTopBarSection } from './BoardTopBarSection';
import { BoardCanvasSection } from './BoardCanvasSection';
import { BoardEditOverlays } from './BoardEditOverlays';
import { TextAlignToolbar } from './TextAlignToolbar';
import { FocusModeExitBar } from './BoardOverlays';
import { useBoardPageState, type BoardPageProps } from '../routes/useBoardPageState';
import './printBars.css';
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
import { auditShortcutConflicts, findShortcut } from '../../shortcuts/shortcutMap';
import { shortcutKey, shortcutStripGroups } from '../../shortcuts/shortcutList';

export { type BoardPageProps } from '../routes/useBoardPageState';

export function BoardPage(props: BoardPageProps) {
  const { t } = useTranslation();
  const openShow = () => {
    state.pause();
    usePlaybackStore.getState().setShowOpen(true);
  };
  /** The show with "share" open: the animation is what gets posted. */
  const openShare = () => {
    useUIStore.getState().pause();
    usePlaybackStore.getState().setShowOpen(true, false, 'share');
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
  const { focusMode } = state;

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
  const shortcutOverrides = useUIStore((s) => s.shortcutOverrides);
  const resolveShortcut = (id: string) => findShortcut(id)
    ? { name: t(`shortcutNames.${id}`), keys: shortcutKey(id, shortcutOverrides)! }
    : null;
  // The strip takes the place of the bottom bar, so the pitch keeps its size.
  const shortcutsOpen = state.cheatSheetVisible;
  // Beside the steps the zoom does not cover the pitch. A narrow or upright screen has
  // no room there, but it has some under the pitch.
  const zoomInBar = (state.breakpoint === 'lg' || state.breakpoint === 'xl') && !state.bottomBarCollapsed;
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
      // The print view is not the project: keep the picture it had.
      if (!stage || useUIStore.getState().isPrintMode) return null;
      try {
        const canvas = boardCanvas(stage, { width: state.canvasWidth, height: state.canvasHeight }, 0.25);
        return await new Promise<Blob | null>((resolve) => {
          canvas.toBlob(resolve, 'image/png');
        });
      } catch {
        return null;
      }
    });
    return () => setThumbnailGenerator(null);
  }, [state.stageRef, state.canvasWidth, state.canvasHeight]);

  // Tutorial trigger (Sprint F): show once per user (rules in tutorialVisibility.ts).
  // New boards include an initial lineup, so this cannot depend on elements.length.
  const tutorialModalOpen = props.tutorialModalOpen ?? false;
  const startedFromContentImport = props.startedFromContentImport ?? false;
  // Reserve the tour layout on the first render, before its overlay mounts.
  const tutorialVisible = shouldShowTutorial({
    tutorialCompleted: state.tutorialCompleted,
    forceVisible: state.tutorialForceVisible,
    isPrintMode: state.isPrintMode,
    cheatSheetVisible: state.cheatSheetVisible,
    modalOpen: tutorialModalOpen,
    startedFromContentImport,
    coarsePointer: hasCoarsePointer(),
  });
  const setShowTutorial = state.setShowTutorial;
  useEffect(() => {
    setShowTutorial(tutorialVisible);
  }, [setShowTutorial, tutorialVisible]);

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

    // Full-screen overlays (Projects drawer + Settings modal): open only on the
    // step that describes them, and make sure they're closed on every other step.
    if (step.demo === 'save') onOpenProjectsDrawer();
    else onCloseProjectsDrawer();
    if (step.demo === 'team') onOpenSettingsModal();
    else onCloseSettingsModal();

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

  // Print view shows light bars; the theme the user chose comes back with the grass.
  const theme = useUIStore((s) => s.theme);
  useEffect(() => {
    if (!state.isPrintMode) return;
    const html = window.document.documentElement;
    html.classList.remove('dark');
    html.classList.add('print-view');
    return () => {
      html.classList.remove('print-view');
      html.classList.toggle('dark', useUIStore.getState().theme === 'dark');
    };
  }, [state.isPrintMode, theme]);
  const rail = !props.embedded && (state.breakpoint === 'lg' || state.breakpoint === 'xl') && !tutorialVisible && !state.showTutorial;
  // From a tablet up the editor shows the bar of Focus. A phone and the tour keep the old one.
  const sharedBar = QUICK_ANIMATION_ENABLED && !props.embedded && !props.library && state.breakpoint !== 'sm' &&
    window.innerHeight > 500 && !tutorialVisible && !state.showTutorial;
  const [barTarget, setBarTarget] = useState<HTMLDivElement | null>(null);
  const [panel, setPanel] = useState<Exclude<BoardPanel, 'library'> | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [benchTarget, setBenchTarget] = useState<HTMLDivElement | null>(null);
  const bottomStrip = useUIStore((s) => s.bottomStrip);
  const setBottomStrip = useUIStore((s) => s.setBottomStrip);
  const squadStrip = bottomStrip === 'squad' || bottomStrip === 'forms' ? bottomStrip : null;
  // The rail opens it; where there is no rail, the bench stays as it was.
  const squadShown = rail && !focusMode && squadStrip !== null;
  const viewShown = !focusMode && bottomStrip === 'view';
  const stripShown = squadShown || viewShown;
  // The settings panel takes the right side; a wide left panel would squeeze the pitch.
  useEffect(() => {
    if (props.settingsOpen) setPanel(null);
  }, [props.settingsOpen]);
  // Only on entering Focus: the panel can still be opened from inside it.
  useEffect(() => {
    if (focusMode) onCloseSettingsModal();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMode]);
  // Exercise and Konspekt are a thin bar under the pitch, not a side panel.
  const coachingKind = bottomStrip === 'exercise' || bottomStrip === 'session' ? bottomStrip : null;
  const coachingBar = rail && !focusMode && props.coaching ? coachingKind : null;
  const selectPanel = (next: BoardPanel) => {
    // One wide panel at a time: opening a left one closes the account panel.
    if (next !== panel) onCloseSettingsModal();
    if (next === 'library') {
      // Opening it replaces whatever strip was there.
      if (props.library) onCloseProjectsDrawer();
      else onOpenProjectsDrawer('all');
      return;
    }
    // One strip at the bottom at a time, and the side panel stays as it was.
    if (next === 'squad' || next === 'formations' || next === 'exercise' || next === 'session') {
      const strip = next === 'formations' ? 'forms' : next;
      onCloseProjectsDrawer();
      setBottomStrip(bottomStrip === strip ? null : strip);
      return;
    }
    setExpanded(false);
    setPanel(next === panel ? null : next);
  };
  const draw = (tool: ActiveTool) => {
    state.setActiveTool(tool);
    state.toggleFocusMode();
  };
  const tools = {
    onAddPlayer: state.addPlayerAtCursor,
    onAddEquipment: state.addEquipmentAtCursor,
    onAddBall: (variant: 'single' | 'cluster') => variant === 'cluster' ? state.addBallGroupAtCursor() : state.addBallAtCursor(),
    onOpenSquadSettings: () => onOpenSettingsModal('squad'),
    onSelectBoard: handleSelectBoard,
    activeBoardId,
  };
  // Keep the pitch usable beside a wide panel. The inspector handle swaps panels.
  const compactInspector = rail && panel !== null && !hasCoarsePointer();
  const inspector = (
    <RightInspector
      isOpen={!props.settingsOpen && !compactInspector && state.inspectorOpen}
      width={state.inspectorWidth}
      onWidthChange={state.setInspectorWidth}
      onToggle={() => {
        if (compactInspector) {
          setPanel(null);
          state.setInspectorOpen(true);
          return;
        }
        state.toggleInspector();
      }}
      labelInputRef={state.labelInputRef}
      breakpoint={state.breakpoint}
      selectedCount={state.selectedIds.length}
      selectedElement={state.inspectorElement}
      onUpdateElement={handlers.handleUpdateElement}
      onSetArrowDefault={handlers.handleSetArrowDefault}
      onSetZoneDefault={handlers.handleSetZoneDefault}
      onSetElementDefault={handlers.handleSetElementDefault}
      onToggleSelectedLock={state.toggleSelectedLock}
      onQuickAction={handlers.handleQuickAction}
      playerOrientationSettings={state.playerOrientationSettings}
      onUpdatePlayerOrientation={state.updatePlayerOrientationSettings}
      isAutoNumbering={state.isAutoNumbering}
      onToggleAutoNumbering={handlers.toggleAutoNumbering}
      onRenumberArrows={() => {
        useBoardStore.getState().renumberAllArrowsWithHistory();
      }}
      onUpdateSelectedElements={(u) => useBoardStore.getState().updateSelectedElements(u)}
    />
  );

  return (
    <div className="board-page h-screen flex flex-col bg-bg overflow-hidden">
      {/* Top Bar */}
      <BoardTopBarSection
        rail={rail}
        tutorialMenu={tutorialMenu}
        projectName={state.boardDoc.name}
        isSaved={state.isSaved}
        isSyncing={state.isSaving}
        stepInfo={state.boardDoc.steps.length > 1 ? t('bottomSteps.counter', { current: state.currentStepIndex + 1, total: state.boardDoc.steps.length }) : undefined}
        authIsPro={state.authIsPro}
        authIsAuthenticated={state.authIsAuthenticated}
        userInitials={state.authUser?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || (state.authIsAuthenticated ? 'U' : '?')}
        focusMode={state.focusMode}
        theme={state.theme}
        isOnline={state.isOnline}
        onExport={(format) => {
          switch (format) {
            case 'video': useUIStore.getState().pause(); usePlaybackStore.getState().setShowOpen(true, false, 'save'); break;
            case 'png': state.exportController.exportPNG(); break;
            case 'png-all': state.exportController.exportAllSteps(); break;
            case 'jpg': state.exportController.exportJPG(); break;
            case 'pdf': state.exportController.exportPDF(); break;
            case 'gif': state.exportController.exportGIF(); break;
            case 'svg': state.exportController.exportSVG(); break;
          }
        }}
        onShare={QUICK_ANIMATION_ENABLED ? openShare : undefined}
        onToggleFocus={state.toggleFocusMode}
        onToggleTheme={state.toggleTheme}
        onOpenPalette={state.openCommandPalette}
        onOpenHelp={() => onOpenSettingsModal('faq')}
        onToggleShortcuts={state.toggleCheatSheet}
        shortcutsOpen={shortcutsOpen}
        onSelectArrowTool={(type) => {
          const tool = type === 'pass'
            ? 'arrow-pass'
            : type === 'run'
              ? 'arrow-run'
              : type === 'shoot'
                ? 'arrow-shoot'
                : 'arrow-dribble';
          state.setActiveTool(tool);
        }}
        onSelectZoneTool={(shape) => {
          state.setActiveTool(
            shape === 'ellipse' ? 'zone-ellipse' : shape === 'polygon' ? 'zone-polygon' : 'zone'
          );
        }}
        {...tools}
        onOpenProjects={onOpenProjectsDrawer}
        onRenameProject={onRenameProject}
        onNewAnimation={onNewAnimation}
        onToggleInspector={state.toggleInspector}
        onOpenAccount={() => (props.settingsOpen ? onCloseSettingsModal() : onOpenSettingsModal())}
        onSignIn={onOpenAuthModal}
        avatarUrl={state.authUser?.avatar_url}
        accountOpen={props.settingsOpen}
      />
      {/* Everything under the top bar makes room for the account and settings panel. */}
      <div className={`flex min-h-0 flex-1 flex-col ${props.settingsOpen ? SETTINGS_PANEL_SPACE : ''}`}>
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

      {/* Main content */}
      <div className="flex-1 flex min-h-0 overflow-hidden"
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
        {rail && !focusMode && <>
          <BoardRail benchRef={setBenchTarget} active={props.library ? 'library' : panel} strip={squadStrip === 'forms' ? 'formations' : coachingKind ?? squadStrip} onSelect={selectPanel} />
          {panel && (
            <aside data-testid="board-panel" aria-label={t(`boardRail.${panel}`)}
              className={`flex min-h-0 shrink-0 flex-col border-r border-border bg-surface text-text ${expanded ? 'w-[min(42vw,540px)]' : 'w-[300px]'}`}>
              <div className="flex items-center border-b border-border pl-4 pr-1">
                <h2 className="mr-auto text-sm font-semibold">{t(`boardRail.${panel}`)}</h2>
                <button type="button" className="h-11 w-11 rounded-lg hover:bg-surface2" data-testid="panel-resize"
                  aria-label={t(expanded ? 'boardRail.shrink' : 'boardRail.expand')} onClick={() => setExpanded(!expanded)}>
                  {expanded ? '→←' : '↔'}
                </button>
                <button type="button" className="h-11 w-11 rounded-lg text-xl hover:bg-surface2"
                  aria-label={t('boardRail.close')} onClick={() => setPanel(null)}>×</button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {panel === 'add' && <div className="flex flex-wrap gap-2 p-3 pb-0">
                  {(['drawing', 'highlighter'] as const).map(tool => (
                    <button type="button" key={tool} data-testid={`rail-${tool}`} onClick={() => draw(tool)}
                      className="min-h-11 rounded-lg bg-surface2 px-3 text-xs font-medium hover:text-accent">
                      {t(tool === 'drawing' ? 'shortcuts.freehand-draw' : 'shortcuts.highlighter')}
                    </button>
                  ))}
                </div>}
                {panel === 'pitch' && <RailPitch pitchSettings={state.pitchSettings}
                  onUpdatePitch={state.updatePitchSettings} onSelectBoard={handleSelectBoard}
                  onRotatePitch={rotatePitch} onTogglePrintMode={state.togglePrintMode} isPrintMode={state.isPrintMode} />}
                {panel === 'add' && (
                  <BoardTools {...tools} onAddText={state.addTextAtCursor}
                    onSelectArrowTool={type => draw(type === 'pass' ? 'arrow-pass' : type === 'run' ? 'arrow-run' : type === 'shoot' ? 'arrow-shoot' : 'arrow-dribble')}
                    onSelectZoneTool={shape => draw(shape === 'ellipse' ? 'zone-ellipse' : shape === 'polygon' ? 'zone-polygon' : 'zone')} />
                )}
              </div>
            </aside>
          )}
        </>}
        {/* Canvas area, with the project strip under the pitch when it is open */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
      {/* The strip replaces the Focus bottom dock too: over a smaller pitch it would cover it. */}
      <div className={`flex-1 flex min-w-0 min-h-0 overflow-hidden p-2 sm:p-3 relative ${props.library ? `[&_.coach-bottom]:hidden ${focusMode ? 'md:pt-[68px]' : ''}` : ''}`}>
          <BoardCanvasSection
            switchInHeader={rail}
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
            barTarget={sharedBar && !focusMode && !coachingBar ? barTarget : null}
            barTools={<>
              <RotatePitchButton />
              <ViewButton />
              <ZoomWidget {...zoomProps} inline />
            </>}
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
              <EmptyStateOverlay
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
            menu={state.contextMenu.menuState.visible ? state.contextMenu.menuState : undefined}
            onMenuClose={state.contextMenu.hideMenu}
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

          {!state.authIsPro && !state.isPrintMode && !focusMode && (
            <div
              className="pointer-events-none absolute bottom-5 right-20 z-[2] select-none rounded-md border border-border/60 bg-surface/70 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-muted/70 shadow-sm backdrop-blur"
              aria-hidden="true"
            >
              TMC STUDIO
            </div>
          )}

          {QUICK_ANIMATION_ENABLED && <ShowHost hiddenIds={state.hiddenByGroup} onComparePlans={() => onOpenPricingModal()} onSavePdf={state.exportController.exportPDF} />}

          {/* Shortcuts Hint (one-time) */}
          {!state.focusMode && (
            <ShortcutsHint
              isVisible={!state.hasSeenShortcutsHint && !state.cheatSheetVisible}
              onDismiss={() => state.setHasSeenShortcutsHint(true)}
              onClick={() => {
                state.setCheatSheetVisible(true);
                state.setHasSeenShortcutsHint(true);
              }}
            />
          )}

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
          {!focusMode && ((!zoomInBar && !sharedBar) || coachingBar) && (
            <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end rounded-lg border border-border bg-surface/95 py-1 pl-1 shadow-md backdrop-blur-md sm:flex-row sm:items-center">
              <ViewButton />
              <ZoomWidget {...zoomProps} inline />
            </div>
          )}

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
        </div>
        {props.library}
        </div>

        {/* Right Inspector */}
        {!focusMode && !props.library && (!rail || state.selectedIds.length > 0) && inspector}
      </div>

      {/* The library strip takes the place of the bench and playback bar. */}
      {!props.library && <div className="relative shrink-0" data-testid="board-bottom">
      {/* The strip lies on the hidden bar, so the board keeps its size. */}
      <div className={stripShown || shortcutsOpen ? 'invisible' : 'contents'} {...(stripShown || shortcutsOpen ? { inert: '' } : {})}>
      {!focusMode && <>
      {/* Expanded bench stays above playback controls. The desktop rail hosts collapsed actions. */}
      {(!coachingBar || !state.squadVisible) && <div className={rail && !state.squadVisible ? 'contents' : 'relative z-40 w-full shrink-0 overflow-visible border-t border-border bg-surface'}>
        <SquadBench
          collapsedTarget={rail ? benchTarget : null}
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
      {coachingBar && props.coaching && (
        <RailCoaching key={coachingBar} {...props.coaching} kind={coachingBar} onClose={() => setBottomStrip(null)}
          onBrowse={() => onOpenProjectsDrawer(coachingBar)} onPlan={() => setBottomStrip('session')}
          onLimit={() => onOpenPricingModal()} />
      )}
      {sharedBar && !coachingBar && (
        <div className="relative shrink-0 border-t border-border bg-surface" data-tour="timeline">
          <button type="button" data-testid="bar-collapse" onClick={state.toggleBottomBarCollapsed}
            className="absolute right-3 top-0 z-10 -translate-y-full rounded-t-md border border-b-0 border-border bg-surface px-2 py-0.5 text-[10px] text-muted hover:text-text [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
            aria-label={t(state.bottomBarCollapsed ? 'smartBottom.expand' : 'smartBottom.collapse')}
            data-tip={t(state.bottomBarCollapsed ? 'smartBottom.expand' : 'smartBottom.collapse')}>
            {state.bottomBarCollapsed ? '▲' : '▼'}
          </button>
          <div ref={setBarTarget} className={state.bottomBarCollapsed ? 'hidden' : 'relative z-20'} />
          <BoardFooterLinks version={appVersion} onNavigate={onNavigateFooter} />
        </div>
      )}
      {!sharedBar && !coachingBar && <SmartBottomBar
        desktopRail={rail && !hasCoarsePointer()}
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
        onShare={QUICK_ANIMATION_ENABLED ? openShare : undefined}
        onPrevStep={state.prevStep}
        onNextStep={state.nextStep}
        onToggleLoop={state.toggleLoop}
        onDurationChange={state.setStepDuration}
        speed={speed}
        onSpeedChange={nextSpeed}
        subscribeProgress={subscribeToProgress}
        stepInfo={state.boardDoc.steps.length > 1 ? t('bottomSteps.counter', { current: state.currentStepIndex + 1, total: state.boardDoc.steps.length }) : undefined}
        height={state.bottomBarHeight}
        onHeightChange={state.setBottomBarHeight}
        collapsed={state.bottomBarCollapsed}
        onToggleCollapsed={state.toggleBottomBarCollapsed}
        trailing={zoomInBar ? <>{QUICK_ANIMATION_ENABLED && <EffectsButton />}<RotatePitchButton /><ViewButton /><ZoomWidget {...zoomProps} inline /></> : undefined}
        version={appVersion}
        onNavigate={onNavigateFooter}
      />}

      </>}
      </div>
      {squadShown && <SquadStrip pro={state.authIsPro} />}
      {viewShown && <ViewStrip />}
      {shortcutsOpen && (
        <div className="absolute inset-x-2 bottom-1.5 z-50">
          <ShortcutsStrip
            groups={shortcutStripGroups(t, shortcutOverrides, ANIMATION_ENABLED)}
            onClose={() => state.setCheatSheetVisible(false)}
            onUndo={state.undo} onRedo={state.redo} canUndo={state.canUndo} canRedo={state.canRedo}
          />
        </div>
      )}
      </div>}
      <Tooltips resolve={resolveShortcut} />
      </div>
      {/* Command Palette */}
      <CommandPaletteModal
        isOpen={state.commandPaletteOpen}
        onClose={state.closeCommandPalette}
        actions={handlers.commandActions}
      />

      {/* Toast */}
      <ToastHint message={state.activeToast?.message ?? null} />

      {focusMode && <FocusSettings pitchSettings={state.pitchSettings}
        isPrintMode={state.isPrintMode} onTogglePrintMode={state.togglePrintMode}
        onUpdatePitch={state.updatePitchSettings} onSelectBoard={handleSelectBoard}
        onRotatePitch={rotatePitch}
        onNewAnimation={onNewAnimation} onOpenHelp={() => onOpenSettingsModal('faq')} onRename={onRenameProject} onOpenProjects={onOpenProjectsDrawer}
        onShare={QUICK_ANIMATION_ENABLED ? openShare : undefined}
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
