import { createPortal } from 'react-dom';
/**
 * BoardPage - Main board page component
 * Pure composition - orchestrates all board-related sections
 */

import { toBoard } from '../../utils/boardView';
import type { ViewportTransform } from './BoardCanvasSection';
import { RailPitch } from './RailPitch';
import { useAuthStore } from '../../store/useAuthStore';
import { RailCoaching } from '../coaching/RailCoaching';
import { SessionPanel } from '../coaching/SessionPanel';
import { BoardRail, type BoardPanel } from './BoardRail';
import { useUIStore, type ActiveTool } from '../../store/useUIStore';
import { SquadStrip } from './SquadStrip';
import { PhoneBar } from './PhoneBar';
import { ViewButton, ViewStrip } from './ViewStrip';
import { boardCanvas } from '../../utils/exportUtils';
import { selectPitchBoard } from './selectPitchBoard';
import { useRef, useEffect, useState, type ComponentProps } from 'react';
import {
  BoardTools,
  RightInspector,
  SmartBottomBar,
  BoardFooterLinks,
  CommandPaletteModal, 
  ShortcutsStrip,
  Tooltips,
  EmptyStateOverlay, 
  ToastHint, 
  ZoomWidget,
  OfflineBanner,
  TutorialOverlay,
  useTranslation,
  SETTINGS_PANEL_SPACE,
  useLayer,
  CloseButton,
} from '@tmc/ui';
import type { TutorialStep } from '@tmc/ui';
import type { PitchBoardPreset, TextElement } from '@tmc/core';
import { getPitchBoardId, DEFAULT_PITCH_SETTINGS, DEFAULT_TEAM_SETTINGS, isTextElement, planDisplayName } from '@tmc/core';
import { ANIMATION_ENABLED, QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { useBoardStore } from '../../store';
import { ShowHost } from '../../stage/ShowHost';
import { setThumbnailGenerator } from '../../store/slices/documentSlice';

import { BoardTopBarSection } from './BoardTopBarSection';
import { BoardCanvasSection } from './BoardCanvasSection';
import { BoardEditOverlays } from './BoardEditOverlays';
import { TextLookSheet } from './TextLookSheet';
import { TextAlignToolbar } from './TextAlignToolbar';
import { useNodeAnchor } from './useNodeAnchor';
import { FocusModeExitBar } from './BoardOverlays';
import { useBoardPageState, type BoardPageProps } from '../routes/useBoardPageState';
import { useBoardPageHandlers } from './useBoardPageHandlers';
import { useDragTrail } from '../../hooks/useDragTrail';
import { subscribeToProgress, usePlaybackStore } from '../../store/usePlaybackStore';
import { useAnimationPlayback, useStageEventHandlers, useContextMenuHandler } from './useBoardPageEffects';
import { FocusSettings } from './FocusSettings';
import { EffectsButton } from './MotionBar';
import { useEffectPanel } from './effectPanel';
import { RotatePitchButton } from './RotatePitchButton';
import { confirmRemoveMove } from './removeMove';
import { hasAutoFacing } from '../../utils/autoFacing';
import { useScreenLock } from '../../hooks/useScreenLock';
import { useViewportSync } from '../../hooks/useViewportSync';
import { hasCoarsePointer, shouldShowTutorial } from './tutorialVisibility';
import { auditShortcutConflicts, findShortcut } from '../../shortcuts/shortcutMap';
import { shortcutKey, shortcutStripGroups } from '../../shortcuts/shortcutList';

export { type BoardPageProps } from '../routes/useBoardPageState';

// The zoom changes with every frame of a pinch: only what shows it listens, not the whole page.
function BoardZoomWidget(props: Omit<ComponentProps<typeof ZoomWidget>, 'zoom' | 'inline'>) {
  return <ZoomWidget {...props} zoom={useUIStore((s) => s.zoom)} inline />;
}

function PhoneZoomFit({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  const zoomed = useUIStore((s) => s.zoom !== 1);
  if (!zoomed) return null;
  return (
    <button type="button" data-testid="phone-zoom-fit" onClick={onClick}
      className="absolute bottom-4 left-4 z-20 min-h-11 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-text shadow-md">
      {t('phoneBar.fit')}
    </button>
  );
}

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
  const viewportTransformRef = useRef<ViewportTransform>({ panX: 0, panY: 0, zoom: 1 });

  // State hook
  const state = useBoardPageState(props);
  const isExportingAnimation = usePlaybackStore((s) => s.isExporting);
  const { focusMode } = state;

  // Board (pitch) selection from the TopBar dropdown. Switching a board resets
  // the drawing — confirm first, but only when there are elements to lose.
  const activeBoardId = getPitchBoardId(state.pitchSettings ?? DEFAULT_PITCH_SETTINGS);
  const handleSelectBoard = (board: PitchBoardPreset) => selectPitchBoard(board, t);

  // Tutorial-driven: which toolbar dropdown to force open for the active step.
  const [tutorialMenu, setTutorialMenu] = useState<string | null>(null);
  const [resizingTextId, setResizingTextId] = useState<string | null>(null);
  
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
    speed,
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
    openProperties: () => {
      if (focusMode) return;
      // The panel has no room beside a wide panel on the left.
      setPanel(null);
      state.setInspectorOpen(true);
    },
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

  // The tutorial opens only from Help (rules in tutorialVisibility.ts).
  const tutorialModalOpen = props.tutorialModalOpen ?? false;
  // Reserve the tour layout on the first render, before its overlay mounts.
  const tutorialVisible = shouldShowTutorial({
    forceVisible: state.tutorialForceVisible,
    isPrintMode: state.isPrintMode,
    cheatSheetVisible: state.cheatSheetVisible,
    modalOpen: tutorialModalOpen,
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
  };

  const handleTutorialComplete = () => {
    setTutorialMenu(null);
    onCloseProjectsDrawer();
    onCloseSettingsModal();
    state.setTutorialCompleted(true);
    state.setShowTutorial(false);
  };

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
  // rendered transform, which includes the fit zoom and pan of the canvas.
  const alignToolbarScreenPos = useNodeAnchor(state.stageRef, selectedTextForAlignToolbar?.id);

  const rail = !props.embedded && (state.breakpoint === 'lg' || state.breakpoint === 'xl') && !tutorialVisible && !state.showTutorial;
  // From a tablet up the editor shows the bar of Focus. A phone and the tour keep the old one.
  const sharedBar = QUICK_ANIMATION_ENABLED && !props.embedded && !props.library && state.breakpoint !== 'sm' &&
    window.innerHeight > 500 && !tutorialVisible && !state.showTutorial;
  // A phone, standing or lying, has its own two rows; the tour keeps the old bar it points at.
  const planReturn = useUIStore((s) => s.planReturn);
  const showOpen = usePlaybackStore((s) => s.isShowOpen);
  const phoneBar = QUICK_ANIMATION_ENABLED && !props.embedded && !props.library &&
    (state.breakpoint === 'sm' || window.innerHeight <= 500) && !tutorialVisible && !state.showTutorial;
  // A tablet has one set of bars for the normal view, Focus and 2.5D: Focus only takes the left menu away.
  // Also with a list under the pitch: the left menu must not go when "Sessions" opens its list.
  const tablet = QUICK_ANIMATION_ENABLED && !props.embedded && !phoneBar && state.breakpoint !== 'sm' && window.innerHeight > 500 &&
    !tutorialVisible && !state.showTutorial && hasCoarsePointer();
  // A narrow window of a mouse has no room for the tool menus at the top either: it gets the menu too.
  const leftRail = rail || tablet || sharedBar;
  /** Focus of a mouse hides the bars; a tablet keeps them. */
  const bare = focusMode && !tablet;
  // Over a phone board the effects take the place of the mark.
  const effectsOverMark = useEffectPanel((s) => s.isBarOpen) && phoneBar;
  const [barTarget, setBarTarget] = useState<HTMLDivElement | null>(null);
  /** A film in 2.5D: its play, steps and time bar take the place of the tools. One picture keeps the bar. */
  const showControls = tablet && showOpen && state.boardDoc.steps.length > 1;
  // A button of the bar, tapped under the 2.5D view, goes back to the board and does its work there.
  useEffect(() => {
    if (!barTarget || !tablet || !showOpen) return;
    const back = (event: Event) => {
      if ((event.target as Element).closest('button')) usePlaybackStore.getState().setShowOpen(false);
    };
    barTarget.addEventListener('click', back, true);
    return () => barTarget.removeEventListener('click', back, true);
  }, [barTarget, tablet, showOpen]);
  const [panel, setPanel] = useState<Exclude<BoardPanel, 'library' | 'graphics'> | null>(null);
  const [expanded, setExpanded] = useState(false);
  /** The text whose colour, plate and size are being chosen. */
  const [lookFor, setLookFor] = useState<string | null>(null);
  const bottomStrip = useUIStore((s) => s.bottomStrip);
  const setBottomStrip = useUIStore((s) => s.setBottomStrip);
  const squadStrip = bottomStrip === 'squad' || bottomStrip === 'forms' ? bottomStrip : null;
  // Opened from the rail, from the bar or, on a phone, from the players menu.
  const squadShown = !props.embedded && !bare && squadStrip !== null;
  const viewShown = !bare && bottomStrip === 'view';
  // The view strip stands above the bar, so its button closes it and undo stays; a phone has no room.
  const stripShown = squadShown || (viewShown && phoneBar);
  // The settings panel takes the right side; a wide left panel would squeeze the pitch.
  useEffect(() => {
    if (props.settingsOpen) setPanel(null);
  }, [props.settingsOpen]);
  const helpOpened = useRef(false);
  if (!props.settingsOpen) helpOpened.current = false;
  // Only on entering Focus: the panel can still be opened from inside it.
  useEffect(() => {
    if (focusMode) onCloseSettingsModal();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusMode]);
  const guest = useAuthStore((s) => !s.isAuthenticated);
  const section = props.librarySection ?? 'all';
  const libraryMark: BoardPanel = section === 'all' ? 'library' : section === 'graphic' ? 'graphics' : section;
  // Exercise and Konspekt are a thin bar under the pitch, not a side panel.
  // The session stands beside the pitch, so it has its own state and the strips leave it open.
  const sessionOpen = useUIStore((s) => s.session !== null);
  const closeSession = useUIStore((s) => s.closeSession);
  const coachingKind = bottomStrip === 'exercise' ? 'exercise' as const : sessionOpen ? 'session' as const : null;
  // Without the left menu (a phone, an upright tablet) only the plan has a bar.
  const planOnly = !rail && !props.embedded && !tutorialVisible && !state.showTutorial && (window.innerHeight > 500 || phoneBar) && sessionOpen;
  const coachingBar = !focusMode && props.coaching ? (rail ? coachingKind : planOnly ? 'session' as const : null) : null;
  // A phone lying down is a phone too: a panel under the pitch would leave no pitch.
  const coachLayout = rail ? 'wide' as const : state.breakpoint === 'sm' || window.innerHeight <= 500 ? 'phone' as const : 'portrait' as const;
  const exerciseBar = coachingBar === 'exercise';
  const planShown = coachingBar === 'session';
  // The settings of a chosen element take the place of the plan; "← Session" leads back.
  const inPlace = planShown && coachLayout !== 'phone' && state.selectedIds.length > 0 && state.inspectorOpen;
  const [portraitHost, setPortraitHost] = useState<HTMLDivElement | null>(null);
  const [coachPanelHost, setCoachPanelHost] = useState<HTMLDivElement | null>(null);
  const [coachPanel, setCoachPanel] = useState(false);
  const [sheetHost, setSheetHost] = useState<HTMLDivElement | null>(null);
  const [pitchArea, setPitchArea] = useState<HTMLDivElement | null>(null);
  // What back (and Escape) closes. A Focus the tablet starts in is not a step to undo.
  const startedInFocus = useRef(focusMode);
  if (!focusMode) startedInFocus.current = false;
  useLayer(focusMode && !startedInFocus.current, () => useUIStore.getState().toggleFocusMode(), { escape: true });
  useLayer(rail && !focusMode && panel !== null, () => setPanel(null), { escape: true });
  useLayer(!props.embedded && (squadStrip !== null || bottomStrip === 'view' || bottomStrip === 'shortcuts' || exerciseBar),
    () => setBottomStrip(null));
  // "Add to the plan" goes on to name and date the plan.
  const [askPlanName, setAskPlanName] = useState(false);
  useEffect(() => {
    if (!sessionOpen) setAskPlanName(false);
  }, [sessionOpen]);
  // "Add to Board" belongs to the board: a list of saved work or the plan of a training puts it away.
  const awayFromBoard = !!props.library;
  useEffect(() => {
    if (awayFromBoard) setPanel((open) => (open === 'add' ? null : open));
  }, [awayFromBoard]);
  const selectPanel = (next: BoardPanel) => {
    // One wide panel at a time: opening a left one closes the account panel.
    if (next !== panel) onCloseSettingsModal();
    // A guest has one board and no lists, so Drills and Sessions open its bar as before.
    const list = next === 'library' ? 'all' : next === 'graphics' ? 'graphic'
      : !guest && (next === 'exercise' || next === 'session') ? next : null;
    if (list) {
      // Opening it replaces whatever strip was there.
      if (props.library && section === list) {
        onCloseProjectsDrawer();
        // The list stood where the bar of the open drill or plan was.
        if (useBoardStore.getState().document.projectType === list && !(list === 'exercise' && sessionOpen)) {
          setBottomStrip(list as 'exercise' | 'session');
        }
      }
      else onOpenProjectsDrawer(list);
      return;
    }
    // One strip at the bottom at a time, and the side panel stays as it was.
    if (next === 'squad' || next === 'formations' || next === 'exercise' || next === 'session') {
      const strip = next === 'formations' ? 'forms' : next;
      onCloseProjectsDrawer();
      if (strip === 'session' && sessionOpen) closeSession();
      else setBottomStrip(bottomStrip === strip ? null : strip);
      return;
    }
    setExpanded(false);
    const side = next as Exclude<BoardPanel, 'library' | 'graphics'>;
    setPanel(side === panel ? null : side);
  };
  const draw = (tool: ActiveTool) => {
    state.setActiveTool(tool);
    state.toggleFocusMode();
  };
  const tools = {
    onAddPlayer: state.addPlayerAtCursor,
    onAddEquipment: state.addEquipmentAtCursor,
    onAddBall: (variant: 'single' | 'cluster') => variant === 'cluster' ? state.addBallGroupAtCursor() : state.addBallAtCursor(),
    onOpenSquadSettings: () => { onCloseProjectsDrawer(); setBottomStrip('squad'); },
    onOpenFormations: () => { onCloseProjectsDrawer(); setBottomStrip('forms'); },
    onSelectBoard: handleSelectBoard,
    activeBoardId,
  };
  // Keep the pitch usable beside a wide panel. The inspector handle swaps panels.
  const compactInspector = rail && panel !== null && !hasCoarsePointer();
  const inspector = (
    <RightInspector
      isOpen={!props.settingsOpen && !compactInspector && state.inspectorOpen}
      // In the place of the plan its frame sets the width, so the pitch does not move.
      width={state.inspectorWidth}
      onWidthChange={inPlace ? undefined : state.setInspectorWidth}
      // Escape is one step: the strip under the pitch goes first.
      keepOnEscape={() => {
        const strip = useUIStore.getState().bottomStrip;
        // Beside a session Escape only puts the element down; the plan comes back.
        return planShown || (strip !== null && strip !== 'library');
      }}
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
      phone={phoneBar}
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
        // A phone, standing or lying: the wider bar has no room for its buttons.
        phone={phoneBar && !rail ? {
          onOpenSquad: () => { onCloseProjectsDrawer(); setBottomStrip('squad'); },
          onOpenFormations: () => { onCloseProjectsDrawer(); setBottomStrip('forms'); },
          onOpenPlan: () => onOpenProjectsDrawer('session'),
          onAddToPlan: props.coaching && state.boardDoc.projectType !== 'session' ? () => {
            onCloseProjectsDrawer();
            useUIStore.setState({ planAsk: 'board' });
            setBottomStrip('session');
          } : undefined,
          onNewPlan: props.onCreateProject && (() => { onCloseProjectsDrawer(); void props.onCreateProject!('session'); }),
          onNewBoard: props.onCreateProject && (() => { onCloseProjectsDrawer(); useUIStore.setState({ planReturn: false }); void props.onCreateProject!(); }),
          onBackToPlan: planReturn && state.boardDoc.projectType !== 'session' ? () => {
            useUIStore.setState({ planReturn: false, planAsk: 'return' });
            setBottomStrip('session');
          } : undefined,
        } : undefined}
        rail={leftRail}
        tablet={tablet}
        tutorialMenu={tutorialMenu}
        projectName={state.boardDoc.projectType === 'session'
          ? planDisplayName(state.boardDoc.name, state.boardDoc.sessionPlanDetails?.date) : state.boardDoc.name}
        isSaved={state.isSaved}
        isSyncing={state.isSaving}
        stepInfo={state.boardDoc.steps.length > 1 ? t('bottomSteps.counter', { current: state.currentStepIndex + 1, total: state.boardDoc.steps.length }) : undefined}
        authIsPro={state.authIsPro}
        authIsAuthenticated={state.authIsAuthenticated}
        userInitials={state.authUser?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || (state.authIsAuthenticated ? 'U' : '?')}
        focusMode={state.focusMode}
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
        onSaveImage={QUICK_ANIMATION_ENABLED ? () => { useUIStore.getState().pause(); usePlaybackStore.getState().setShowOpen(true, true); } : undefined}
        onSaveFilm={QUICK_ANIMATION_ENABLED && state.boardDoc.steps.length > 1 ? () => { useUIStore.getState().pause(); usePlaybackStore.getState().setShowOpen(true, false, 'save'); } : undefined}
        onToggleFocus={state.toggleFocusMode}
        onOpenPalette={state.openCommandPalette}
        onOpenHelp={() => {
          // The same button closes what it opened.
          if (props.settingsOpen && helpOpened.current) return onCloseSettingsModal();
          helpOpened.current = true;
          onOpenSettingsModal('faq');
        }}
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
        onOpenAccount={() => { helpOpened.current = false; if (props.settingsOpen) onCloseSettingsModal(); else onOpenSettingsModal(); }}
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
              const { panX, panY, zoom, turn = 0, board = { width: 0, height: 0 } } = viewportTransformRef.current;
              const dropPosition = rect && zoom > 0
                ? toBoard({ x: e.clientX - rect.left, y: e.clientY - rect.top }, { x: panX, y: panY }, zoom, turn, board)
                : undefined;
              state.addPlayerFromSquad(data.team, data.name, data.number, dropPosition, data.isGoalkeeper === true || data.number === 1);
            }
          } catch { /* not a squad player drop */ }
        }}
      >
        {leftRail && !focusMode && <>
          <BoardRail showAdd={!awayFromBoard} active={props.library ? libraryMark : panel} strip={squadStrip === 'forms' ? 'formations' : squadStrip ?? coachingKind} onSelect={selectPanel} />
          {panel && (
            <aside data-testid="board-panel" aria-label={t(`boardRail.${panel}`)}
              className={`order-last flex min-h-0 shrink-0 flex-col border-l border-border bg-surface text-text ${expanded ? 'w-[min(42vw,540px)]' : 'w-[300px]'}`}>
              <div className="flex min-h-14 items-center border-b border-border pl-4 pr-2.5">
                <h2 className="mr-auto text-sm font-semibold">{t(`boardRail.${panel}`)}</h2>
                <button type="button" className="h-11 w-11 rounded-lg hover:bg-surface2" data-testid="panel-resize"
                  aria-label={t(expanded ? 'boardRail.shrink' : 'boardRail.expand')} onClick={() => setExpanded(!expanded)}>
                  {expanded ? '→←' : '↔'}
                </button>
                <CloseButton className="my-1" aria-label={t('boardRail.close')} onClick={() => setPanel(null)} />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {panel === 'pitch' && <RailPitch pitchSettings={state.pitchSettings}
                  onUpdatePitch={state.updatePitchSettings} onSelectBoard={handleSelectBoard}
                  onRotatePitch={rotatePitch} onTogglePrintMode={state.togglePrintMode} isPrintMode={state.isPrintMode} />}
                {panel === 'add' && (
                  <BoardTools {...tools} onAddText={state.addTextAtCursor} onDraw={draw}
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
      <div ref={setPitchArea} className={`flex-1 flex min-w-0 min-h-0 overflow-hidden p-2 sm:p-3 relative ${props.library ? `[&_.coach-bottom]:hidden ${focusMode ? 'md:pt-[68px]' : ''}` : ''}`}>
          <BoardCanvasSection
            switchInHeader={leftRail}
            phone={phoneBar}
            coachPro={state.authIsPro}
            onManageSquad={() => onOpenSettingsModal('squad')}
            stageRef={state.stageRef}
            canvasWidth={state.canvasWidth}
            canvasHeight={state.canvasHeight}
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
            barTarget={sharedBar && !bare && !exerciseBar ? barTarget : null}
            barTools={<>
              <RotatePitchButton />
              <ViewButton />
              <BoardZoomWidget {...zoomProps} />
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
            onElementSelect={(id, add) => { if (!state.canvasEventsController.justDragged()) handlers.handleElementSelect(id, add); }}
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
            onStyleText={setLookFor}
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

          {!state.authIsPro && !state.isPrintMode && !focusMode && !effectsOverMark && (
            <div
              className="pointer-events-none absolute bottom-5 right-20 z-[2] select-none rounded-md border border-border/60 bg-surface/70 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-muted/70 shadow-sm backdrop-blur"
              aria-hidden="true"
            >
              TMC STUDIO
            </div>
          )}

          {QUICK_ANIMATION_ENABLED && <ShowHost hiddenIds={state.hiddenByGroup} onComparePlans={() => onOpenPricingModal()} onSavePdf={state.exportController.exportPDF}
            area={(phoneBar && !focusMode && hasCoarsePointer() || tablet) && !exerciseBar ? pitchArea : null} />}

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
          {/* A phone zooms with two fingers and only needs the way back. */}
          {!focusMode && phoneBar && <PhoneZoomFit onClick={state.zoomFit} />}
          {!focusMode && !phoneBar && ((!zoomInBar && !sharedBar) || exerciseBar) && (
            <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end rounded-lg max-md:right-[68px] border border-border bg-surface/95 py-1 pl-1 shadow-md backdrop-blur-md sm:flex-row sm:items-center">
              <ViewButton />
              <BoardZoomWidget {...zoomProps} />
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

          {selectedTextForAlignToolbar && lookFor === selectedTextForAlignToolbar.id && (
            <TextLookSheet id={selectedTextForAlignToolbar.id} onClose={() => setLookFor(null)} />
          )}

          {/* Text format mini-toolbar (bold/italic/align) — floats above a selected, non-editing text element */}
          {selectedTextForAlignToolbar && alignToolbarScreenPos && (
            <TextAlignToolbar
              visible
              style={alignToolbarScreenPos}
              look={lookFor === selectedTextForAlignToolbar.id}
              onToggleLook={() => setLookFor((open) => (open === selectedTextForAlignToolbar.id ? null : selectedTextForAlignToolbar.id))}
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
          <div ref={setSheetHost} className="contents" />
        </div>
        {props.library}
        {/* An upright tablet has the panel under the pitch. */}
        <div ref={setPortraitHost} className="contents" />
        </div>

        {/* The panel of the plan or exercise bar */}
        <div ref={setCoachPanelHost} className="contents" />
        {/* Right Inspector */}
        {!focusMode && !props.library && !coachPanel && !inPlace && (!rail || state.selectedIds.length > 0) && inspector}
        {inPlace && !props.settingsOpen && (() => {
          const back = <div className="flex min-h-14 shrink-0 items-center justify-end border-b border-border px-2">
            <CloseButton data-testid="session-back" back={t('boardRail.session')} onClick={() => useBoardStore.getState().clearSelection()} />
          </div>;
          if (coachLayout === 'wide') {
            return <div data-session-inspector className="my-2 mr-2 flex min-h-0 w-[360px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface [@media(pointer:fine)]:w-[400px]">
              {back}<div className="flex min-h-0 flex-1 [&_[data-tour=inspector]]:w-full [&_[data-tour=inspector]]:border-l-0 [&_[data-tour=inspector]>div]:!w-full">{inspector}</div>
            </div>;
          }
          // Under an upright tablet's pitch, where the plan was.
          return portraitHost && createPortal(
            <div data-session-inspector className="mx-2 mb-2 flex h-[460px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface">
              {back}<div className="flex min-h-0 flex-1 [&_[data-tour=inspector]]:w-full [&_[data-tour=inspector]>div]:!w-full">{inspector}</div>
            </div>, portraitHost);
        })()}
      </div>

      {/* The library strip takes the place of the bench and playback bar. */}
      {!props.library && <div className="relative shrink-0" data-testid="board-bottom">
      {/* The strip lies on the hidden bar, so the board keeps its size. */}
      <div className={stripShown || shortcutsOpen ? 'invisible' : 'contents'} {...(stripShown || shortcutsOpen ? { inert: true } : {})}>
      {!bare && <>
      {exerciseBar && props.coaching && (
        <RailCoaching {...props.coaching} layout={coachLayout} panelHost={coachLayout === 'wide' ? coachPanelHost : coachLayout === 'portrait' ? portraitHost : document.body}
          onPanel={setCoachPanel} onClose={() => setBottomStrip(null)}
          onBrowse={() => onOpenProjectsDrawer('exercise')} onPlan={() => { setAskPlanName(true); setBottomStrip('session'); }}
          onLimit={() => onOpenPricingModal()} />
      )}
      {planShown && props.coaching && (
        <SessionPanel {...props.coaching} layout={coachLayout} sheetHost={sheetHost}
          panelHost={coachLayout === 'wide' ? coachPanelHost : coachLayout === 'portrait' ? portraitHost : document.body}
          hidden={inPlace || props.settingsOpen || showOpen} leftOpen={panel !== null}
          askName={askPlanName} onClose={closeSession}
          onSignIn={onOpenAuthModal} onAllLinks={() => onOpenSettingsModal('links')}
          onDrawNew={props.onCreateProject && state.authIsAuthenticated ? () => {
            closeSession();
            useUIStore.setState({ planReturn: true });
            void props.onCreateProject!();
          } : undefined}
          onLimit={() => onOpenPricingModal()} />
      )}
      {sharedBar && !exerciseBar && (
        <div className="relative shrink-0 border-t border-border bg-surface" data-tour="timeline">
          <button type="button" data-testid="bar-collapse" onClick={state.toggleBottomBarCollapsed}
            // Beside an open session the arrow stands on the left, clear of its panel.
            className={`absolute ${planShown ? 'left-3' : 'right-3'} top-0 z-10 -translate-y-full rounded-t-md border border-b-0 border-border bg-surface px-2 py-0.5 text-[10px] text-muted hover:text-text [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11`}
            aria-label={t(state.bottomBarCollapsed ? 'smartBottom.expand' : 'smartBottom.collapse')}
            data-tip={t(state.bottomBarCollapsed ? 'smartBottom.expand' : 'smartBottom.collapse')}>
            {state.bottomBarCollapsed ? '▲' : '▼'}
          </button>
          <div ref={setBarTarget} className={state.bottomBarCollapsed || showControls ? 'hidden' : 'relative z-20'} />
          {/* The 2.5D view puts its play, steps and time bar where the tools were. */}
          {showControls && <div className="show-dock justify-center px-3 py-2" ref={usePlaybackStore.getState().setDock} />}
          {!focusMode && <BoardFooterLinks version={appVersion} onNavigate={onNavigateFooter} />}
        </div>
      )}
      {phoneBar && !exerciseBar && <PhoneBar onSelectBoard={handleSelectBoard} activeBoardId={activeBoardId}
        onRotatePitch={rotatePitch} onTogglePrint={state.togglePrintMode} isPrintMode={state.isPrintMode}
        onOpenShow={openShow} />}
      {!sharedBar && !phoneBar && !exerciseBar && <SmartBottomBar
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
        trailing={zoomInBar ? <>{QUICK_ANIMATION_ENABLED && <EffectsButton />}<RotatePitchButton /><ViewButton /><BoardZoomWidget {...zoomProps} /></> : undefined}
        version={appVersion}
        onNavigate={onNavigateFooter}
      />}

      </>}
      </div>
      {squadShown && <SquadStrip pro={state.authIsPro} />}
      {viewShown && (phoneBar ? <ViewStrip history /> : <div className="view-above over-bar"><ViewStrip /></div>)}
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
      <ToastHint toast={state.activeToast} onClose={useUIStore.getState().clearToast} closeLabel={t('common.close')} />

      {focusMode && !tablet && <FocusSettings pitchSettings={state.pitchSettings}
        isPrintMode={state.isPrintMode} onTogglePrintMode={state.togglePrintMode}
        onUpdatePitch={state.updatePitchSettings} onSelectBoard={handleSelectBoard}
        onRotatePitch={rotatePitch}
        onNewAnimation={onNewAnimation} onOpenHelp={() => onOpenSettingsModal('faq')} onRename={onRenameProject} onOpenProjects={onOpenProjectsDrawer}
        onShare={QUICK_ANIMATION_ENABLED ? openShare : undefined}
        saveState={!state.isOnline ? 'offline' : state.isSaving ? 'saving' : state.isSaved ? 'saved' : 'unsaved'} />}
      {/* Focus Mode Exit */}
      <FocusModeExitBar
        focusMode={state.focusMode && !tablet}
        onExitFocusMode={state.toggleFocusMode}
      />
      
      {/* Offline Banner (PR-L5-MINI) */}
      <OfflineBanner isVisible={!state.isOnline} />
    </div>
  );
}
