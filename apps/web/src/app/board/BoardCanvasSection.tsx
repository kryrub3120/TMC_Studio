/**
 * BoardCanvasSection - Canvas rendering section for BoardPage
 * Contains CanvasShell, Stage, and all canvas layers.
 *
 * True Virtual Canvas Model:
 * - Stage fills the container (width=containerW, height=containerH), scale=1, x=y=0
 * - Root Group inside Stage holds transform: scaleX/Y=effectiveZoom, x/y=panOffset
 * - World coords stable: worldX = (screenX - panX) / zoom
 * - Wheel, two fingers, pinch or Ctrl/Cmd+wheel = zoom to cursor point
 * - Space+drag = pan (modifies panOffset directly)
 * - Fit = reset pan so pitch centered, zoom=1
 */

import { WatchOverlay } from '../coaching/WatchOverlay';
import { paintTeams } from '../../stage/buildShow';
import { shownPitch } from '../../utils/printView';
import { ReactNode, useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, MutableRefObject, type CSSProperties } from 'react';
import type Konva from 'konva';
import { DEFAULT_PITCH_SETTINGS, DEFAULT_TEAM_SETTINGS, hasSetDirection, isBallElement, isPlayerElement } from '@tmc/core';
import type { BoardElement, Position, PitchSettings, TeamSettings, PlayerOrientationSettings, PlayerOutline } from '@tmc/core';
import { createPortal, flushSync } from 'react-dom';
import { CoachDock } from './CoachDock';
import { SquadStrip } from './SquadStrip';
import { ViewButton, ViewStrip } from './ViewStrip';
import { EffectPanels } from './EffectPanels';
import { useEffectPanel } from './effectPanel';
import { MotionBar, StepTitle } from './MotionBar';
import { DragLoupe, useDragLoupe } from './DragLoupe';
import { BoardHost } from './boardHost';
import { OutlinePick } from './OutlinePick';
import { ViewSwitch } from './ViewSwitch';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { SelectionTrash } from './SelectionTrash';
import { ZoneTools } from './ZoneTools';
import { EquipmentTools } from './EquipmentTools';
import { TouchTools } from './TouchTools';
import { CanvasShell } from '../../components/CanvasShell';
import { BoardCanvas } from '../../components/Canvas/BoardCanvas';
import { CanvasAdapter, type CanvasAdapterProps } from './canvas/CanvasAdapter';
import { hasCoarsePointer } from './tutorialVisibility';
import { useTranslation, useLayer } from '@tmc/ui';
import { useUIStore, ZOOM_MIN, ZOOM_MIN_UNDER_CONTROLS, ZOOM_MAX, ZOOM_STEP } from '../../store/useUIStore';
import { useBoardStore } from '../../store';
import { zoomToCursorPan, clampPanOffset, centerPanOffset } from '../../utils/viewportUtils';
import { useTouchGestures } from '../../hooks/useTouchGestures';
import { seenSize, toBoard, toScreen, type BoardSize, type Turn } from '../../utils/boardView';
import { useScreenTurn, useViewTurn, useViewTurnStore } from '../../store/useViewTurnStore';
import { ViewTurnButtons } from './ViewTurnButtons';

export interface BoardCanvasSectionProps {
  switchInHeader?: boolean;
  /** The phone bar has its own way to 2,5D. */
  phone?: boolean;
  squadTarget?: HTMLElement | null;
  coachPro: boolean;
  onManageSquad: () => void;
  // Canvas config
  stageRef: React.RefObject<Konva.Stage | null>;
  canvasWidth: number;
  canvasHeight: number;
  pitchConfig: ReturnType<typeof import('@tmc/core').getPitchDimensions>;
  pitchSettings: PitchSettings;
  teamSettings: TeamSettings;
  playerOrientationSettings: PlayerOrientationSettings;
  gridVisible: boolean;
  layerVisibility: {
    zones: boolean;
    arrows: boolean;
    homePlayers: boolean;
    awayPlayers: boolean;
    ball: boolean;
    labels: boolean;
    equipment: boolean;
    drawings: boolean;
  };
  hiddenByGroup: Set<string>;
  
  // Board state
  elements: BoardElement[];
  selectedIds: string[];
  isElementLocked?: (id: string) => boolean;
  isPlaying: boolean;
  activeTool: string | null;
  isPrintMode: boolean;
  /** Where the editor keeps the bottom bar, under the board; in Focus it floats over the pitch. */
  barTarget?: HTMLElement | null;
  /** Zoom and view controls of the bar under the board. */
  barTools?: ReactNode;
  /** A right click: the wheel to open, in screen pixels. */
  menu?: { x: number; y: number; elementId: string | null; seq: number };
  onMenuClose: () => void;
  
  // Marquee state
  marqueeStart: Position | null;
  marqueeEnd: Position | null;
  
  // Drawing state
  drawingStart: Position | null;
  drawingEnd: Position | null;
  freehandPoints: number[] | null;
  polygonPoints: number[] | null;
  polygonCursor: Position | null;
  
  // Animation state
  nextStepElements: BoardElement[] | null;
  previousStepElements?: BoardElement[];
  /** Players joined by the team shape in this step. */
  stepOutline?: readonly string[];
  stepOutlines?: readonly PlayerOutline[];
  autoFacing: boolean;
  
  // Empty state overlay
  emptyStateOverlay: ReactNode;
  
  // Event handlers
  onStageClick: (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => void;
  onStageMouseDown: (e: any) => void;
  onStageMouseMove: (e: any) => void;
  onStageMouseUp: (e: any) => void;
  onViewportPanStart?: () => void;
  onStageDblClick?: (e: any) => void;
  onStageDragStart?: CanvasAdapterProps['onStageDragStart'];
  onStageDragMove?: CanvasAdapterProps['onStageDragMove'];
  onContextMenu: (e: Konva.KonvaEventObject<PointerEvent>) => void;
  onElementSelect: (id: string, addToSelection: boolean) => void;
  onElementDragEnd: (id: string, position: Position) => void;
  onElementDragStart: (id: string, mouseX?: number, mouseY?: number) => boolean;
  onResizeZone: (id: string, position: Position, width: number, height: number) => void;
  onUpdateZonePoints?: (id: string, points: number[]) => void;
  onRotateEquipment?: (id: string, delta: number) => void;
  onResizeEquipment?: (id: string, scale: number) => void;
  onUpdateArrowEndpoint: (id: string, endpoint: 'start' | 'end' | 'control', position: Position) => void;
  onPlayerQuickEdit: (id: string, currentNumber: number | null | undefined) => void;
  onTextDoubleClick: (id: string) => void;
  onStyleText?: (id: string) => void;
  onResizeText?: (id: string, boxWidth: number, position?: Position) => void;
  onMeasureText?: (id: string, box: { width: number; height: number }) => void;
  onTextResizeStateChange?: (id: string, isResizing: boolean) => void;
  pushHistory: () => void;
  
  // ALT+Drag rotation
  onOrientationPreview: (id: string, orientation: number) => void;
  onOrientationCommit: (id: string, orientation: number, gesture: number[]) => void;
  
  
  // Feature flag
  useNewCanvas?: boolean;
  activeCanvasInteraction?: any;
  /**
   * PR-UX-3 ETAP 1: Optional ref that BoardCanvasSection keeps up-to-date with the
   * current viewport transform. Allows sibling hooks (useStageEventHandlers) to
   * read { panX, panY, zoom } without re-render coupling.
   */
  viewportTransformRef?: MutableRefObject<ViewportTransform>;
}

export interface ViewportTransform { panX: number; panY: number; zoom: number; turn?: Turn; board?: BoardSize }

// ─── Constants ──────────────────────────────────────────────────────────
/** Below this there is no board to fit; a low phone screen still shrinks it to fit. */
const MIN_CONTAINER_SIZE = 80;
const MAX_FIT_UPSCALE = 2.8; // pitch is the hero — let it fill ~85-92% of the work area on laptops/Macs
const PAN_CLAMP_MARGIN = 200;
// Ctrl/⌘ + wheel is also how a trackpad pinch arrives, in steps of a few pixels.
// Twice the fingers' own scale: one hand on a Mac trackpad has little room.
const PINCH_ZOOM_FACTOR = 0.02;
/** A mouse notch with Ctrl/⌘ is about 100 and must not jump like that: a quarter at most. */
const PINCH_STEP_MAX = 12.5;
const SCROLL_ZOOM_FACTOR = 0.0025;
/** One event never jumps further: a mouse notch is about 100, a trackpad sends many small ones. */
const SCROLL_STEP_MAX = 60;
/** Minimum drag distance (px) to initiate natural pan — below this = click (clear selection) */
const NATURAL_PAN_THRESHOLD = 5;

export function BoardCanvasSection(props: BoardCanvasSectionProps) {
  const {
    stageRef,
    canvasWidth,
    canvasHeight,
    pitchConfig,
    pitchSettings,
    teamSettings: ownTeams,
    playerOrientationSettings,
    gridVisible,
    layerVisibility,
    hiddenByGroup,
    elements,
    selectedIds,
    isElementLocked,
    isPlaying,
    activeTool,
    isPrintMode: printMode,
    menu,
    onMenuClose,
    marqueeStart,
    marqueeEnd,
    drawingStart,
    polygonPoints,
    polygonCursor,
    drawingEnd,
    freehandPoints,
    emptyStateOverlay,
    onStageClick,
    onStageMouseDown,
    onStageMouseMove,
    onStageMouseUp,
    onViewportPanStart,
    onStageDblClick,
    onStageDragStart,
    onStageDragMove,
    onContextMenu,
    onElementSelect,
    onElementDragEnd,
    onElementDragStart,
    onResizeZone,
    onUpdateZonePoints,
    onRotateEquipment,
    onResizeEquipment,
    onUpdateArrowEndpoint,
    onPlayerQuickEdit,
    onTextDoubleClick,
    onResizeText,
    onMeasureText,
    onTextResizeStateChange,
    pushHistory,
    onOrientationPreview,
    onOrientationCommit,
    nextStepElements,
    previousStepElements,
    stepOutline,
    stepOutlines,
    autoFacing,
    useNewCanvas = false,
    activeCanvasInteraction,
    viewportTransformRef,
  } = props;

  // While a PDF is made the board wears the look chosen for the file.
  const exportLook = useUIStore((s) => s.exportLook);
  const isPrintMode = exportLook ? exportLook !== 'color' : printMode;
  const teamSettings = useMemo(() => (exportLook === 'bw' ? paintTeams(ownTeams, 'bw') : ownTeams), [exportLook, ownTeams]);


  const zoom = useUIStore((s) => s.zoom);
  const setZoom = useUIStore((s) => s.setZoom);
  const viewportLocked = useUIStore(isViewLocked);
  const focusMode = useUIStore((s) => s.focusMode);
  const { t } = useTranslation();
  const snapEnabled = useUIStore((s) => s.snapEnabled);

  // On a phone or tablet the board is shown upright or lying, whichever fits the screen.
  useScreenTurn();
  const turn = useViewTurn();
  const world = useMemo(() => ({ width: canvasWidth, height: canvasHeight }), [canvasWidth, canvasHeight]);
  const { width: seenWidth, height: seenHeight } = seenSize(world, turn);
  useLayoutEffect(() => { useViewTurnStore.setState({ board: world }); }, [world]);

  // ─── zoomRef: always-fresh snapshot for ResizeObserver callback ────
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  // ─── Container measurement ───────────────────────────────────────────
  const containerRef = useRef<HTMLDivElement>(null);
  // Exposed as data attributes so E2E tests can follow animation steps.
  const currentStepIndex = useBoardStore((s) => s.currentStepIndex);
  const stepCount = useBoardStore((s) => s.document.steps.length);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = entry.contentRect.width;
        const ch = entry.contentRect.height;

        // 🎯 Auto-scale-down: when container shrinks enough that the
        // pitch would bleed outside, force zoom to fit + center.
        // Bypasses viewportLocked — even locked, the board must never
        // be cut off by browser window changes.
        const pad = cw < 768 ? 12 : 16;
        const newFitZoom = Math.min(
          (cw - pad) / seenWidth,
          (ch - pad) / seenHeight,
          MAX_FIT_UPSCALE,
        );
        if (newFitZoom > 0) {
          // fitZoom already scales the board to the available container. Keep
          // user zoom independent so the two factors are never applied twice.
          const curZoom = zoomRef.current;
          if (curZoom > 1 && !(useUIStore.getState().focusMode && hasCoarsePointer())) {
            useUIStore.getState().setZoom(1);
            const newPanX = (cw - seenWidth * newFitZoom) / 2;
            const newPanY = (ch - seenHeight * newFitZoom) / 2;
            setPanOffset({ x: newPanX, y: newPanY });
          }
        }

        setContainerSize({ width: cw, height: ch });
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [seenWidth, seenHeight, zoomRef]);

  // ─── Responsive container padding ────────────────────────────────────
  const containerPadding = useMemo(() => {
    return containerSize.width < 768 ? 12 : 16;
  }, [containerSize.width]);

  // ─── Fit-zoom computation ────────────────────────────────────────────
  // The Focus controls are overlaid on the stage. Leave room for both rows at fit zoom.
  const desktopFocus = focusMode && !!props.switchInHeader && !hasCoarsePointer();
  const focusInset = desktopFocus && containerSize.height >= 480 ? 108 : 0;
  const fitZoom = containerSize.width > MIN_CONTAINER_SIZE && containerSize.height > MIN_CONTAINER_SIZE
    ? Math.min(
        (containerSize.width - containerPadding) / seenWidth,
        (containerSize.height - containerPadding - focusInset) / seenHeight,
        MAX_FIT_UPSCALE,
      )
    : 1;

  const effectiveZoom = zoom * fitZoom;

  // A phone's Focus lays its controls over the pitch; only there may it shrink below the fit.
  const minZoom = focusMode && !props.barTarget && hasCoarsePointer() ? ZOOM_MIN_UNDER_CONTROLS : ZOOM_MIN;
  useEffect(() => {
    useUIStore.getState().setMinZoom(minZoom);
  }, [minZoom]);

  // ─── Pan state (= Group x/y offset) ─────────────────────────────────
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  
  // Refs for pan interaction (avoid re-renders during drag)
  const isPanningRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const panOffsetStartRef = useRef({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState(false);
  
  // ─── Natural panning (drag empty pitch area when zoomed in) ─────────
  const isNaturalPanRef = useRef(false);
  const naturalPanStartRef = useRef({ x: 0, y: 0 });
  const naturalPanOffsetStartRef = useRef({ x: 0, y: 0 });
  const isNaturalPanCandidateRef = useRef(false);
  const [showGrabCursor, setShowGrabCursor] = useState(false);

  // ─── ETAP 3: Track first valid container measurement for initial center ──
  const hasInitializedRef = useRef(false);

  // ─── Space key tracking ──────────────────────────────────────────────
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target instanceof Element && e.target.closest('[data-touch-layer] button')) return;
      if (e.code === 'Space' && !e.repeat) {
        // Don't prevent default here — let useKeyboardShortcuts handle that
        setSpaceHeld(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpaceHeld(false);
        isPanningRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // ─── Clamp helper ────────────────────────────────────────────────────
  const clampPan = useCallback((px: number, py: number, scale?: number) => {
    const s = scale ?? effectiveZoom;
    return clampPanOffset(
      px, py,
      seenWidth * s, seenHeight * s,
      containerSize.width, containerSize.height,
      PAN_CLAMP_MARGIN,
    );
  }, [seenWidth, seenHeight, effectiveZoom, containerSize]);

  const canStartNaturalPan = useCallback((e: React.PointerEvent) => {
    // Shift keeps the selection frame on a zoomed pitch.
    if (e.button !== 0 || e.shiftKey) return false;
    if (activeTool && activeTool !== 'select') return false;
    if (!(e.target instanceof HTMLCanvasElement)) return false;

    const stage = stageRef.current;
    if (!stage) return true;

    stage.setPointersPositions(e.nativeEvent);
    const pointer = stage.getPointerPosition();
    if (!pointer) return true;

    const hit = stage.getIntersection(pointer);
    let node: Konva.Node | null = hit;
    while (node && node !== stage) {
      if (node.draggable()) return false;
      node = node.getParent();
    }

    return true;
  }, [activeTool, stageRef]);

  // ─── Space+drag panning (desktop) + Natural panning (drag empty pitch) ──
  const handleContainerPointerDown = useCallback((e: React.PointerEvent) => {
    // Space+drag panning
    if (spaceHeld) {
      if (isViewLocked(useUIStore.getState())) return;
      isPanningRef.current = true;
      onViewportPanStart?.();
      panStartRef.current = { x: e.clientX, y: e.clientY };
      panOffsetStartRef.current = { x: panOffset.x, y: panOffset.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    // Natural panning: candidate when zoomed in enough (> 1.1 threshold to avoid accidental pan at fit)
    // fitZoom may be > 1 on large screens even though the user never zoomed.
    // Natural panning is only appropriate after an explicit user zoom.
    if (zoom > 1.05 && !isViewLocked(useUIStore.getState()) && canStartNaturalPan(e)) {
      isNaturalPanCandidateRef.current = true;
      isNaturalPanRef.current = false;
      setShowGrabCursor(false);
      naturalPanStartRef.current = { x: e.clientX, y: e.clientY };
      naturalPanOffsetStartRef.current = { x: panOffset.x, y: panOffset.y };
    }
  }, [spaceHeld, panOffset, zoom, canStartNaturalPan, onViewportPanStart]);

  const handleContainerPointerMove = useCallback((e: React.PointerEvent) => {
    // Space+drag panning
    if (isPanningRef.current) {
      if (isViewLocked(useUIStore.getState())) {
        isPanningRef.current = false;
        return;
      }
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      const clamped = clampPan(panOffsetStartRef.current.x + dx, panOffsetStartRef.current.y + dy);
      setPanOffset(clamped);
      return;
    }

    // Natural panning candidate → active after threshold
    if (isNaturalPanCandidateRef.current && !isViewLocked(useUIStore.getState())) {
      const dx = e.clientX - naturalPanStartRef.current.x;
      const dy = e.clientY - naturalPanStartRef.current.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > NATURAL_PAN_THRESHOLD) {
        isNaturalPanCandidateRef.current = false;
        isNaturalPanRef.current = true;
        setShowGrabCursor(true);
        onViewportPanStart?.();
        // Capture pointer so Konva doesn't interfere
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
    }

    // Active natural panning
    if (isNaturalPanRef.current) {
      const dx = e.clientX - naturalPanStartRef.current.x;
      const dy = e.clientY - naturalPanStartRef.current.y;
      const clamped = clampPan(naturalPanOffsetStartRef.current.x + dx, naturalPanOffsetStartRef.current.y + dy);
      setPanOffset(clamped);
    }
  }, [clampPan, onViewportPanStart]);

  const handleContainerPointerUp = useCallback((e: React.PointerEvent) => {
    // Space+drag panning
    if (isPanningRef.current) {
      isPanningRef.current = false;
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      return;
    }

    // Natural panning — on threshold-crossed pan, release
    if (isNaturalPanRef.current || isNaturalPanCandidateRef.current) {
      if (isNaturalPanRef.current) {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }
      isNaturalPanRef.current = false;
      isNaturalPanCandidateRef.current = false;
      setShowGrabCursor(false);
    }
  }, []);

  // ─── Wheel, two fingers and pinch zoom to cursor (True Virtual Canvas) ────────────
  /** A trackpad sends several events between two renders; each must see the pan the last one left. */
  const wheelPanRef = useRef(panOffset);
  wheelPanRef.current = panOffset;
  /** The zoom Safari's pinch began at, while it lasts. */
  const pinchStartZoomRef = useRef<number | null>(null);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // The point of the board under the cursor stays there.
    const zoomAt = (clientX: number, clientY: number, userZoom: number) => {
      const currentEffective = useUIStore.getState().zoom * fitZoom;
      const newUserZoom = Math.max(useUIStore.getState().minZoom, Math.min(ZOOM_MAX, userZoom));
      const newEffective = newUserZoom * fitZoom;

      // Cursor position relative to container
      const rect = container.getBoundingClientRect();
      const screenX = clientX - rect.left;
      const screenY = clientY - rect.top;

      // World point under cursor at OLD zoom
      const pan = wheelPanRef.current;
      const worldX = (screenX - pan.x) / currentEffective;
      const worldY = (screenY - pan.y) / currentEffective;

      // New pan so same world point stays under cursor
      const newPan = zoomToCursorPan(screenX, screenY, worldX, worldY, newEffective);

      wheelPanRef.current = keepInView(newPan, newEffective);
      setPanOffset(wheelPanRef.current);
      setZoom(newUserZoom);
    };

    // 🎯 BUG 2: Enforce auto-center when scaled pitch fits in container
    const keepInView = (pan: { x: number; y: number }, scale: number) => {
      const physW = seenWidth * scale;
      const physH = seenHeight * scale;
      const cw = containerSize.width;
      const ch = containerSize.height;
      return clampPanOffset(
        physW < cw ? (cw - physW) / 2 : pan.x,
        physH < ch ? (ch - physH) / 2 : pan.y,
        physW, physH,
        cw, ch,
        PAN_CLAMP_MARGIN,
      );
    };

    // What lies over the pitch keeps its own gestures.
    const isOverlay = (target: EventTarget | null) =>
      !!(target as Element).closest('[data-touch-layer], [role="dialog"], [role="menu"]');

    // A trackpad sends more events than the screen shows frames: one redraw per frame.
    let next: { x: number; y: number; zoom: number } | null = null;
    let frame = 0;
    const askZoom = (x: number, y: number, userZoom: number) => {
      next = { x, y, zoom: Math.max(useUIStore.getState().minZoom, Math.min(ZOOM_MAX, userZoom)) };
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        const asked = next;
        next = null;
        // Zoom and pan in one commit, or a frame shows the new size in the old place.
        if (asked) flushSync(() => zoomAt(asked.x, asked.y, asked.zoom));
      });
    };
    /** The zoom the last event left, painted or not yet. */
    const askedZoom = () => next?.zoom ?? useUIStore.getState().zoom;

    const handleWheel = (e: WheelEvent) => {
      // Alt + wheel turns a player; Shift + wheel scrolls sideways.
      if (e.altKey || e.shiftKey) return;
      if (isOverlay(e.target)) return;
      const pinch = e.ctrlKey || e.metaKey;
      // A mostly sideways swipe is not a zoom.
      if (!pinch && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // ETAP 4: lock prevents wheel zoom
      if (isViewLocked(useUIStore.getState())) return;
      e.preventDefault();
      e.stopPropagation();
      // Safari reports its pinch through the gesture events below.
      if (pinchStartZoomRef.current !== null) return;

      // Lines and pages (some mice in Firefox) in pixels.
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      const [max, factor] = pinch
        ? [PINCH_STEP_MAX, PINCH_ZOOM_FACTOR]
        : [SCROLL_STEP_MAX, SCROLL_ZOOM_FACTOR];
      const delta = -Math.max(-max, Math.min(max, pixels)) * factor;
      askZoom(e.clientX, e.clientY, askedZoom() * (1 + delta));
    };

    // Safari on a Mac: a trackpad pinch. A touch screen sends these too and has its own pinch.
    type GestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };
    const handleGesture = (event: Event) => {
      const e = event as GestureEvent;
      if (navigator.maxTouchPoints > 0 || isOverlay(e.target)) return;
      // Over the board a pinch never zooms the whole page.
      e.preventDefault();
      if (e.type === 'gestureend' || isViewLocked(useUIStore.getState())) {
        pinchStartZoomRef.current = null;
      } else if (e.type === 'gesturestart' || pinchStartZoomRef.current === null) {
        pinchStartZoomRef.current = askedZoom();
      } else {
        // Squared, the twin of PINCH_ZOOM_FACTOR.
        askZoom(e.clientX, e.clientY, pinchStartZoomRef.current * e.scale ** 2);
      }
    };

    const gestures = ['gesturestart', 'gesturechange', 'gestureend'];
    container.addEventListener('wheel', handleWheel, { passive: false });
    gestures.forEach((type) => container.addEventListener(type, handleGesture));
    return () => {
      cancelAnimationFrame(frame);
      container.removeEventListener('wheel', handleWheel);
      gestures.forEach((type) => container.removeEventListener(type, handleGesture));
    };
  }, [fitZoom, seenWidth, seenHeight, containerSize, setZoom]);

  // ─── Mobile: pinch zoom + two-finger pan (via hook) ────────────────
  const canStartHistoryTap = useCallback((touch: Touch) => {
    const stage = stageRef.current;
    if (!stage || isPlaying || (activeTool && activeTool !== 'select')) return false;
    if (!(touch.target as Element).closest('.konvajs-content')) return false;
    const rect = stage.container().getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    if (x < panOffset.x || y < panOffset.y || x > panOffset.x + seenWidth * effectiveZoom ||
        y > panOffset.y + seenHeight * effectiveZoom) return false;
    let node: Konva.Node | null = stage.getIntersection({x,y});
    while (node && node !== stage) {
      if (node.id() || node.draggable()) return false;
      node = node.getParent();
    }
    return true;
  }, [stageRef, isPlaying, activeTool, panOffset, seenWidth, seenHeight, effectiveZoom]);

  useTouchGestures({
    canStartHistoryTap,
    containerRef,
    canvasWidth: seenWidth,
    canvasHeight: seenHeight,
    containerSize,
    fitZoom,
    panOffset,
    setPanOffset,
    locked: viewportLocked, // ETAP 4: lock prevents pinch & two-finger pan
  });

  // ─── 🎯 BUG 2: Auto-center whenever zoom changes and scaled pitch fits ──
  // Runs on zoom change (wheel, buttons, shortcuts) to force the pitch
  // back to viewport center whenever the scaled dimensions are smaller.
  useEffect(() => {
    const eff = zoom * fitZoom;
    const physW = seenWidth * eff;
    const physH = seenHeight * eff;
    const cw = containerSize.width;
    const ch = containerSize.height;

    if (physW < cw || physH < ch) {
      setPanOffset((prev) => ({
        x: physW < cw ? (cw - physW) / 2 : prev.x,
        y: physH < ch ? (ch - physH) / 2 : prev.y,
      }));
    }
  }, [zoom, fitZoom, seenWidth, seenHeight, containerSize]);

  // ─── ETAP 3: Auto-fit on first valid container measurement ─────────
  // Centers the pitch on first load so it never sticks to top-left.
  useEffect(() => {
    if (hasInitializedRef.current) return;
    if (containerSize.width <= MIN_CONTAINER_SIZE || containerSize.height <= MIN_CONTAINER_SIZE) return;

    hasInitializedRef.current = true;
    const centerPan = centerPanOffset(
      containerSize.width, containerSize.height,
      seenWidth, seenHeight,
      effectiveZoom,
    );
    setPanOffset(centerPan);
  }, [containerSize, seenWidth, seenHeight, effectiveZoom]);

  // ─── 🎯 Auto-scale-down: on resize, if effectiveZoom > 1, force zoom & center ──
  // This runs AFTER containerSize state updates (from ResizeObserver above),
  // guaranteeing the new dimensions are available.
  // Bypasses viewportLocked — window resize must never clip the board.
  useEffect(() => {
    if (!hasInitializedRef.current) return;
    const eff = zoom * fitZoom;
    if (eff <= 1) return; // already fits — auto-center in BUG 2 effect handles it

    // Even if effective > 1, we should NOT force-zoom unless container actually shrank.
    // But this effect will also fire on user zoom-in, which is intentional.
    // So we only act when the new fitZoom makes effective > 1.
    // Actually the ResizeObserver already forced the zoom down.
    // This is just for centering after the forced zoom.
    const physW = seenWidth * eff;
    const physH = seenHeight * eff;
    const cw = containerSize.width;
    const ch = containerSize.height;

    if (physW < cw || physH < ch) {
      setPanOffset((prev) => ({
        x: physW < cw ? (cw - physW) / 2 : prev.x,
        y: physH < ch ? (ch - physH) / 2 : prev.y,
      }));
    }
  }, [containerSize, zoom, fitZoom, seenWidth, seenHeight]);

  // ─── Center pan when zoomFit (zoom=1 transition) is explicitly called ──
  // Uses a ref to track previous zoom and only fires on transition TO 1.
  const prevZoomRef = useRef(zoom);
  useEffect(() => {
    const prevZoom = prevZoomRef.current;
    prevZoomRef.current = zoom;
    // Only act when zoom transitions TO 1 (zoomFit) from a different value
    if (zoom === 1 && prevZoom !== 1 && hasInitializedRef.current) {
      const center = centerPanOffset(
        containerSize.width,
        containerSize.height,
        seenWidth,
        seenHeight,
        effectiveZoom, // = 1 * fitZoom = fitZoom
      );
      setPanOffset(center);
    }
  }, [zoom, containerSize, seenWidth, seenHeight, effectiveZoom]);

  // ─── A turned board starts fitted, in the middle ───────────────────
  const shownTurn = useRef(turn);
  useEffect(() => {
    if (shownTurn.current === turn) return;
    shownTurn.current = turn;
    useUIStore.getState().setZoom(1);
    setPanOffset(centerPanOffset(containerSize.width, containerSize.height, seenWidth, seenHeight, fitZoom));
  }, [turn, containerSize, seenWidth, seenHeight, fitZoom]);

  /** The board point under a point of its container. */
  const under = (x: number, y: number) => toBoard({ x, y }, panOffset, effectiveZoom, turn, world);

  // ─── Group transform (panOffset IS groupPan directly) ───────────────
  // In True Virtual Canvas: panOffset = {x: groupPanX, y: groupPanY}
  const groupPan = panOffset;

  // ─── Keep viewportTransformRef up-to-date (PR-UX-3 ETAP 1) ─────────
  // Runs on every render where effectiveZoom or panOffset changes.
  // This ref is read by useStageEventHandlers to convert screen→world.
  if (viewportTransformRef) {
    viewportTransformRef.current = {
      panX: groupPan.x,
      panY: groupPan.y,
      zoom: effectiveZoom,
      turn,
      board: world,
    };
  }

  // ─── Cursor style ────────────────────────────────────────────────────
  const toolCursor = activeTool && activeTool !== 'select'
    ? (activeTool === 'text' ? 'cursor-text' : 'cursor-crosshair')
    : '';
  const hasNaturalPan = zoom > 1.05 && !spaceHeld;
  const cursorClass = spaceHeld
    ? (isPanningRef.current ? 'cursor-grabbing' : 'cursor-grab')
    : showGrabCursor
      ? 'cursor-grabbing'
      : hasNaturalPan && !toolCursor && (!activeTool || activeTool === 'select')
        ? 'cursor-grab'
        : toolCursor;

  const boardPitch = useMemo(() => shownPitch(pitchSettings, isPrintMode), [pitchSettings, isPrintMode]);
  const [touchTarget, setTouchTarget] = useState<string | Position>();
  const [touchPoint, setTouchPoint] = useState<Position>();
  const [touchDragging, setTouchDragging] = useState(false);
  const [extended, setExtended] = useState(false);
  const [heldAt, setHeldAt] = useState<Position>();
  const tap = useRef<{ pointerId: number; x: number; y: number; time: number; id?: string } | undefined>(undefined);
  const previousTap = useRef<Position & { time: number; id?: string } | undefined>(undefined);
  const editable = !isPlaying && (!activeTool || activeTool === 'select');
  useEffect(() => {
    tap.current = undefined;
    previousTap.current = undefined;
    setTouchTarget(undefined);
    onMenuClose();
  }, [currentStepIndex, editable, focusMode, onMenuClose]);
  // Zooming moves everything from under the wheel.
  useEffect(() => {
    setTouchTarget(undefined);
    onMenuClose();
  }, [zoom, onMenuClose]);
  // Where the right click fell, fixed at the moment of the click.
  const clicked = useMemo(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!menu || !rect) return undefined;
    return under(menu.x - rect.left, menu.y - rect.top);
    // Only a new click moves the wheel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu?.seq]);
  useEffect(() => {
    if (!menu) return;
    // While a tool draws or the animation plays there is no wheel to open.
    if (!editable) {
      onMenuClose();
      return;
    }
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest?.('[data-touch-layer]') && !containerRef.current?.contains(e.target as Node)) onMenuClose();
    };
    window.addEventListener('pointerdown', outside, true);
    return () => window.removeEventListener('pointerdown', outside, true);
  }, [menu, editable, onMenuClose, containerRef]);
  const target = elements.find((el) => el.id === touchTarget);
  const singleTarget = target && selectedIds.length === 1 && selectedIds[0] === target.id ? target : undefined;
  const selectedTool = editable && !touchDragging && !marqueeStart ? singleTarget : undefined;
  const player = singleTarget && isPlayerElement(singleTarget) && !isElementLocked?.(singleTarget.id)
    ? singleTarget : undefined;
  // A held finger opens the wheel on anything else, too.
  const held = extended && singleTarget && !player ? singleTarget : undefined;
  const mouseWheel = editable && menu && clicked ? { target: elements.find((el) => el.id === menu.elementId) } : undefined;
  const wheelTarget = mouseWheel ? mouseWheel.target : player ?? held;
  const centred = wheelTarget && (isPlayerElement(wheelTarget) || isBallElement(wheelTarget) || wheelTarget.type === 'equipment')
    ? wheelTarget.position : undefined;
  const origin = mouseWheel
    ? centred ?? clicked
    : player?.position ?? (held ? centred ?? heldAt : typeof touchTarget === 'object' ? touchTarget : undefined);
  /** In Focus the wheel of a tapped spot needs the room of the bars; under the board they are out of its way. */
  // A bar docked under the pitch keeps its tools: emptying it would make the pitch jump under the finger.
  const focusBars = !focusMode || !!props.barTarget || !!mouseWheel || !origin || !!wheelTarget;
  const closeWheel = () => {
    setTouchTarget(undefined);
    onMenuClose();
  };
  useLayer(editable && Boolean(origin), closeWheel);
  const single = selectedIds.length === 1 ? elements.find((el) => el.id === selectedIds[0]) : undefined;
  const deletableCount = selectedIds.filter((id) => !isElementLocked?.(id)).length;
  const singleTap = selectedIds.length === 1 && touchTarget === selectedIds[0] ? touchPoint : undefined;
  // The strip of shirts takes the place of the bottom bar, on everything but a phone.
  const squadStrip = useUIStore((s) => (s.bottomStrip === 'squad' || s.bottomStrip === 'forms') && s.breakpoint !== 'sm') && editable;
  const viewStrip = useUIStore((s) => s.bottomStrip === 'view');
  const effectPanel = useEffectPanel((s) => s.panel);
  const effectsOpen = useEffectPanel((s) => s.isBarOpen);
  const middle = under(containerSize.width / 2, containerSize.height / 2);
  const viewCenter = {
    x: Math.max(0, Math.min(canvasWidth, middle.x)),
    y: Math.max(0, Math.min(canvasHeight, middle.y)),
  };
  function selectInkAt(x: number, y: number) {
    const nodeId = stageRef.current?.getIntersection({ x, y })?.id();
    const drawing = elements.find((el) => el.type === 'drawing' && 'drawing-' + el.id === nodeId);
    if (!drawing) return false;
    onElementSelect(drawing.id, false);
    setTouchTarget(undefined);
    return true;
  }
  function changeFocusZoom(step: number) {
    const next = Math.max(minZoom, Math.min(ZOOM_MAX, zoom + step));
    const x = containerSize.width / 2;
    const y = containerSize.height / 2;
    setPanOffset(zoomToCursorPan(x, y, (x - panOffset.x) / effectiveZoom,
      (y - panOffset.y) / effectiveZoom, next * fitZoom));
    setZoom(next);
  }
  const loupe = useDragLoupe(!!props.phone, elements, (point) => toScreen(point, panOffset, effectiveZoom, turn, world), teamSettings);
  function beginTap(e: React.PointerEvent) {
    loupe.stop();
    tap.current = undefined;
    setTouchTarget(undefined);
    onMenuClose();
    if (
      !editable ||
      // A right click (on a Mac also Ctrl + click) opens the wheel by itself.
      (e.pointerType === 'mouse' && (e.button !== 0 || e.ctrlKey)) ||
      // A mouse click only chooses, in Focus too.
      (e.pointerType !== 'touch' && e.pointerType !== 'pen') ||
      !e.isPrimary ||
      !(e.target as Element).closest('.konvajs-content')
    ) {
      previousTap.current = undefined;
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    stage.setPointersPositions(e.nativeEvent);
    const point = stage.getPointerPosition();
    if (!point) return;
    let node: Konva.Node | null = stage.getIntersection(point);
    while (node && node !== stage && !node.id() && !node.draggable()) node = node.getParent();
    tap.current = {
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
      id: node && node !== stage ? node.id() || 'blocked' : undefined,
    };
  }
  function finishTap(e: React.PointerEvent) {
    loupe.stop();
    setTouchDragging(false);
    const start = tap.current;
    tap.current = undefined;
    if (!start || start.pointerId !== e.pointerId || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 10) return;
    const prev = previousTap.current;
    previousTap.current = undefined;
    // Commit on release so a held player can still be dragged without opening a panel.
    const held = e.timeStamp - start.time >= 500;
    setExtended(held);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const pos = under(x, y);
    const repeated = prev && prev.id === start.id && e.timeStamp - prev.time < 350 &&
      Math.hypot(start.x - prev.x, start.y - prev.y) < 24;
    if (start.id) {
      setHeldAt(pos);
      if (!held && !repeated) previousTap.current = { x: start.x, y: start.y, time: e.timeStamp, id: start.id };
      setTouchPoint({ x: e.clientX, y: e.clientY });
      setTouchTarget(start.id);
      return;
    }
    if (held || repeated) {
      if (pos.x >= 0 && pos.y >= 0 && pos.x <= canvasWidth && pos.y <= canvasHeight) setTouchTarget(pos);
    } else previousTap.current = { x: start.x, y: start.y, time: e.timeStamp };
  }

  // A computer has room for a cloud of every effect of the step.
  const desktopClouds = !hasCoarsePointer() && window.innerWidth >= 1024;
  const panels = <EffectPanels desktop={desktopClouds} view={{ pan: panOffset, scale: effectiveZoom, center: viewCenter }} />;

  // One bar for the editor and Focus: only its place differs.
  // A tablet's Focus keeps the bar under the pitch, as the normal view does.
  const docked = !focusMode || !!props.barTarget;
  const bottomBar = (
        <div data-touch-layer="" className={docked ? 'coach-bottom docked' : 'coach-bottom'}
          onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <div className="coach-above">
            {!docked && !props.coachPro && <span className="coach-mark" aria-hidden="true">TMC STUDIO</span>}
            {QUICK_ANIMATION_ENABLED && focusBars && <>
              {!squadStrip && editable && panels}
            </>}
            {!docked && viewStrip && !props.phone && <div className="view-above"><ViewStrip /></div>}
          </div>
          {!docked && viewStrip && props.phone ? <ViewStrip history /> : !docked && squadStrip ? <SquadStrip pro={props.coachPro} /> : <>
          {focusBars && (
            <CoachDock pan={panOffset} scale={effectiveZoom} width={canvasWidth} height={canvasHeight}
              pro={props.coachPro} manage={props.onManageSquad} dismissTools={() => setTouchTarget(undefined)}
              squadInRail={docked && props.switchInHeader} />
          )}
          {QUICK_ANIMATION_ENABLED && focusBars && <MotionBar stepArrows={desktopFocus || (docked && !hasCoarsePointer())} center={viewCenter} dismissTools={() => setTouchTarget(undefined)} />}
          {docked ? (
            <div data-testid="bar-zoom" className="coach-pill coach-group coach-zoom dark">
              <div className="coach-tools">{props.barTools}</div>
            </div>
          ) : <div data-testid="focus-zoom" className="coach-pill coach-group coach-zoom">
            <button type="button" aria-label={t('zoom.outAria')} disabled={zoom <= minZoom}
              onClick={() => changeFocusZoom(-ZOOM_STEP)}>−</button>
            <output>{Math.round(zoom * 100)}%</output>
            <button type="button" aria-label={t('zoom.inAria')} disabled={zoom >= ZOOM_MAX}
              onClick={() => changeFocusZoom(ZOOM_STEP)}>+</button>
            <ViewButton dark />
          </div>}
          </>}
        </div>
  );

  return (
    <BoardHost.Provider value={containerRef}>
    <div
      ref={containerRef}
      data-testid="board-viewport"
      data-pitch-view={pitchSettings.view}
      data-element-count={elements.length}
      data-home-player-count={elements.filter((element) => isPlayerElement(element) && element.team === 'home').length}
      data-selected-count={selectedIds.length}
      data-view-locked={viewportLocked}
      data-user-zoom={zoom.toFixed(3)}
      data-pan-x={panOffset.x.toFixed(2)}
      data-pan-y={panOffset.y.toFixed(2)}
      data-view-turn={turn}
      data-marquee-active={marqueeStart !== null ? 'true' : 'false'}
      data-step-index={currentStepIndex}
      data-step-count={stepCount}
      data-playing={isPlaying ? 'true' : 'false'}
      className={`absolute inset-0 overflow-hidden flex items-center justify-center shadow-canvas rounded-[20px] border border-border/50 bg-surface/50 backdrop-blur-sm ${cursorClass}`}
      // Where the pitch lies, so that the caption can stand at its foot.
      style={{
        touchAction: 'none',
        '--pitch-x': `${panOffset.x + (seenWidth * effectiveZoom) / 2}px`,
        '--pitch-w': `${seenWidth * effectiveZoom}px`,
        '--pitch-foot': `${containerSize.height - panOffset.y - seenHeight * effectiveZoom}px`,
      } as CSSProperties}
      onPointerDownCapture={e=>{if(!(e.target as HTMLElement).closest('[data-touch-layer]'))beginTap(e)}}
      onPointerMoveCapture={e => {
        loupe.move(e);
        const start = tap.current;
        if (start && Math.hypot(start.x - e.clientX, start.y - e.clientY) > 10) {
          if (start.id) loupe.start(e, start);
          setTouchDragging(true);
          tap.current = undefined;
          previousTap.current = undefined;
        }
      }}
      onContextMenuCapture={e => {
        // The browser's own menu has no place on the pitch.
        if ((e.target as Element).closest('.konvajs-content')) e.preventDefault();
        if (tap.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onPointerCancel={() => {
        loupe.stop();
        setTouchDragging(false);
        tap.current = undefined;
        previousTap.current = undefined;
      }}
      onPointerUpCapture={finishTap}
      onPointerDown={handleContainerPointerDown}
      onPointerMove={handleContainerPointerMove}
      onPointerUp={handleContainerPointerUp}
    >
      <ViewTurnButtons />
      <WatchOverlay />
      <CanvasShell emptyStateOverlay={focusMode ? null : emptyStateOverlay}>
        {useNewCanvas ? (
          <BoardCanvas
            ref={stageRef}
            width={canvasWidth}
            height={canvasHeight}
            elements={elements}
            selectedIds={selectedIds}
            isElementLocked={isElementLocked}
            pitchConfig={pitchConfig}
            pitchSettings={pitchSettings ?? DEFAULT_PITCH_SETTINGS}
            teamSettings={teamSettings ?? DEFAULT_TEAM_SETTINGS}
            gridVisible={gridVisible}
            layerVisibility={{
              zones: layerVisibility.zones,
              arrows: layerVisibility.arrows,
              homePlayers: layerVisibility.homePlayers,
              awayPlayers: layerVisibility.awayPlayers,
              ball: layerVisibility.ball,
              equipment: layerVisibility.equipment,
              text: layerVisibility.labels,
              drawings: layerVisibility.drawings,
            }}
            hiddenByGroup={hiddenByGroup}
            isPlaying={isPlaying}
            freehandPoints={freehandPoints ? freehandPoints.map((val, idx) => idx % 2 === 0 ? { x: val, y: freehandPoints[idx + 1] ?? 0 } : null).filter((p): p is { x: number; y: number } => p !== null) : null}
            freehandType={
              activeTool === 'highlighter' ? 'highlighter' :
              activeTool === 'drawing' ? 'drawing' :
              null
            }
            marqueeStart={marqueeStart}
            marqueeEnd={marqueeEnd}
            onStageClick={onStageClick}
            onStageMouseDown={onStageMouseDown}
            onStageMouseMove={onStageMouseMove}
            onStageMouseUp={onStageMouseUp}
            onElementSelect={activeCanvasInteraction?.handleElementSelect}
            onElementDragEnd={activeCanvasInteraction?.handleElementDragEnd}
            onElementDragStart={activeCanvasInteraction?.handleDragStart}
            snapEnabled={snapEnabled}
            onResizeZone={onResizeZone}
            onRotateEquipment={onRotateEquipment}
            onResizeEquipment={onResizeEquipment}
            onUpdateArrowEndpoint={onUpdateArrowEndpoint}
            onPlayerQuickEdit={(id) => {
              const player = elements.find(el => el.id === id && isPlayerElement(el));
              if (player && isPlayerElement(player)) {
                onPlayerQuickEdit(id, player.number);
              }
            }}
          />
        ) : (
          <CanvasAdapter
            stageRef={stageRef}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            containerWidth={containerSize.width || canvasWidth}
            containerHeight={containerSize.height || canvasHeight}
            groupZoom={effectiveZoom}
            groupPan={groupPan}
            viewTurn={turn}
            pitchConfig={pitchConfig}
            pitchSettings={boardPitch}
            teamSettings={teamSettings}
            playerOrientationSettings={playerOrientationSettings}
            gridVisible={gridVisible}
            zoom={zoom}
            layerVisibility={layerVisibility}
            hiddenByGroup={hiddenByGroup}
            elements={elements}
            selectedIds={selectedIds}
            isElementLocked={isElementLocked}
            isPlaying={isPlaying}
            activeTool={activeTool}
            isPrintMode={isPrintMode}
            marqueeStart={marqueeStart}
            marqueeEnd={marqueeEnd}
            drawingStart={drawingStart}
            drawingEnd={drawingEnd}
            freehandPoints={freehandPoints}
            polygonPoints={polygonPoints}
            polygonCursor={polygonCursor}
            onStageClick={onStageClick}
            onStageMouseDown={onStageMouseDown}
            onStageMouseMove={onStageMouseMove}
            onStageMouseUp={onStageMouseUp}
            onStageDblClick={onStageDblClick}
            onStageDragStart={onStageDragStart}
            onStageDragMove={onStageDragMove}
            onContextMenu={onContextMenu}
            onElementSelect={onElementSelect}
            onElementDragEnd={onElementDragEnd}
            onElementDragStart={onElementDragStart}
            snapEnabled={snapEnabled}
            onResizeZone={onResizeZone}
            onUpdateZonePoints={onUpdateZonePoints}
            onRotateEquipment={onRotateEquipment}
            onResizeEquipment={onResizeEquipment}
            onUpdateArrowEndpoint={onUpdateArrowEndpoint}
            onPlayerQuickEdit={onPlayerQuickEdit}
            onTextDoubleClick={onTextDoubleClick}
            onResizeText={onResizeText}
            onMeasureText={onMeasureText}
            onTextResizeStateChange={onTextResizeStateChange}
            pushHistory={pushHistory}
            onOrientationPreview={onOrientationPreview}
            onOrientationCommit={onOrientationCommit}
            nextStepElements={nextStepElements}
            previousStepElements={previousStepElements}
            stepOutline={stepOutline}
            stepOutlines={stepOutlines}
            autoFacing={autoFacing}
          />
        )}
      </CanvasShell>
      <DragLoupe at={loupe.at} />
      {!props.switchInHeader && !props.phone && !focusMode && QUICK_ANIMATION_ENABLED && <ViewSwitch className="on-board" />}
      {/* On the pitch, at its foot: where the file will write it too. */}
      {QUICK_ANIMATION_ENABLED && focusBars && !effectPanel && (focusMode || !!props.barTarget || props.phone) && <StepTitle />}
      {focusMode && !props.barTarget ? bottomBar : props.barTarget && createPortal(bottomBar, props.barTarget)}
      {!focusMode && !props.barTarget && effectsOpen && editable && QUICK_ANIMATION_ENABLED && (
        <div data-touch-layer="" className="coach-bottom"
          onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <div className="coach-above justify-center">
            {panels}
          </div>
          <MotionBar effectsOnly center={viewCenter} dismissTools={() => setTouchTarget(undefined)} />
        </div>
      )}
      {singleTap && !origin && ((selectedTool?.type === 'zone' && !selectedTool.spotlight) || selectedTool?.type === 'equipment') && (
        <div data-touch-layer="" data-testid="selection-options"
          className="absolute top-[72px] z-30 max-h-[60%] max-w-[min(94%,340px)] overflow-auto overscroll-contain rounded-3xl"
          style={singleTap.x < containerSize.width / 2 ? { right: 12 } : { left: 12 }}>
          {selectedTool.type === 'zone'
            ? <ZoneTools zone={selectedTool} onClose={() => setTouchTarget(undefined)} />
            : <EquipmentTools equipment={selectedTool} onClose={() => setTouchTarget(undefined)} />}
        </div>
      )}
      {editable && !origin && deletableCount > 0 && !marqueeStart && !touchDragging && hasCoarsePointer() && (
        <SelectionTrash stageRef={stageRef} ids={selectedIds} count={deletableCount}
          ballId={single && isBallElement(single) && elements.some(isPlayerElement) ? single.id : undefined}
          bentId={single && currentStepIndex > 0 && 'motionPath' in single && single.motionPath?.length ? single.id : undefined}
          follower={single && isPlayerElement(single) && playerOrientationSettings?.followBall
            ? { id: single.id, follows: !hasSetDirection(single) } : undefined}
          touch={singleTap} close={() => setTouchTarget(undefined)} />
      )}
      {editable&&origin&&<div data-touch-layer="" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}>
      <TouchTools selectInkAt={selectInkAt} mouse={!!mouseWheel} key={mouseWheel ? 'menu-' + menu!.seq : wheelTarget?.id ?? 'field'} origin={origin} target={wheelTarget} pan={panOffset} scale={effectiveZoom} width={containerSize.width} height={containerSize.height} close={closeWheel} editText={id => onTextDoubleClick?.(id)} styleText={props.onStyleText}/>
      </div>}
      {editable && <OutlinePick />}
    </div>
    </BoardHost.Provider>
  );
}


// Focus only overrides the effective lock. Keep the saved preference intact.
function isViewLocked(state: ReturnType<typeof useUIStore.getState>) {
  return state.viewportLocked || (state.focusMode && hasCoarsePointer());
}
