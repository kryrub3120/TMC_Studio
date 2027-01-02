/**
 * useBoardPageEffects - Animation, interpolation, and event handling hooks
 * Extracted from App.tsx for modularity
 *
 * PR-UX-3 ETAP 1: Stage event handlers now convert screen→world via
 * getCanvasWorldCoords() instead of passing raw Stage pointer positions.
 * The caller provides getViewportTransform() — a stable getter (via useRef)
 * that returns the current { panX, panY, zoom } without causing re-renders.
 */

import { stepSeconds } from '@tmc/core';
import { outlineUnder } from './outlineHit';
import { useEffectPanel } from './effectPanel';
import { useCallback, useRef } from 'react';
import type Konva from 'konva';
import type { Position, BoardElement } from '@tmc/core';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { useAnimationPlayback as useAnimationPlaybackCore } from '../../hooks/useAnimationPlayback';
import { getCanvasWorldCoords } from '../../utils/viewportUtils';
import type { ViewportTransform } from './BoardCanvasSection';

// Animation playback hook (wrapper for backward compatibility)
export interface AnimationPlaybackInput {
  isPlaying: boolean;
  isLooping: boolean;
  stepDuration: number;
  /** Playback speed; `stepDuration` already has it, own times of steps do not. */
  speed: number;
  stepsCount: number;
  pause: () => void;
  goToStep: (index: number) => void;
  nextStep: () => void;
  setAnimationProgress: (progress: number) => void;
}

export function useAnimationPlayback(input: AnimationPlaybackInput) {
  const { isPlaying, isLooping, stepDuration, speed, pause, goToStep, nextStep, setAnimationProgress } = input;

  // Stabilne gettery — czytają najnowszy stan przez useBoardStore.getState(),
  // więc pusta tablica zależności jest poprawna. Dzięki temu pętla RAF
  // w useAnimationPlayback nie restartuje się przy każdym renderze (K2).
  const getCurrentStepIndex = useCallback(
    () => useBoardStore.getState().currentStepIndex,
    []
  );
  const getStepsCount = useCallback(
    () => useBoardStore.getState().document.steps.length,
    []
  );

  const getStepDurationSec = useCallback(() => {
    const { document, currentStepIndex } = useBoardStore.getState();
    const own = stepSeconds(document.steps[currentStepIndex + 1], 0);
    return own ? own / speed : undefined;
  }, [speed]);

  // Use the core hook with getters pattern to avoid stale closures
  useAnimationPlaybackCore({
    isPlaying,
    isLooping,
    stepDurationSec: stepDuration,
    getStepDurationSec,
    getCurrentStepIndex,
    getStepsCount,
    onSetProgress: setAnimationProgress,
    onNextStep: nextStep,
    onGoToStep: goToStep,
    onPause: pause,
  });
}

// Stage event handlers hook
export interface StageEventHandlersInput {
  drawingController: {
    handleDrawingMouseDown: (pos: Position) => boolean;
    handleDrawingMouseMove: (pos: Position) => void;
    handleDrawingMouseUp: () => boolean;
    finishPolygon: () => void;
  };
  canvasEventsController: {
    handleStageMouseDown: (pos: Position, clickedOnInteractive: boolean) => void;
    handleStageMouseMove: (pos: Position) => void;
    handleStageMouseUp: (adding?: boolean) => void;
    cancelMarquee: () => void;
  };
  activeTool: string | null;
  clearSelection: () => void;
  marqueeStart: Position | null;
  /**
   * PR-UX-3 ETAP 1: Stable getter (via useRef) returning the current viewport
   * transform from BoardCanvasSection. Used to convert Stage screen coords
   * to world coords without causing re-renders.
   *
   * Returns { panX, panY, zoom } where zoom = effectiveZoom (userZoom * fitZoom).
   */
  getViewportTransform: () => ViewportTransform;
  /** Shows the settings of the chosen element (the panel on the right). */
  openProperties: () => void;
}

export function useStageEventHandlers(input: StageEventHandlersInput) {
  const { drawingController, canvasEventsController, activeTool, clearSelection, marqueeStart, getViewportTransform, openProperties } = input;

  // A second finger changes the gesture from selection to navigation. Keep
  // suppressing stage taps until the next press, including when zoom is locked.
  const navigating = useRef(false);
  const handleStageMouseDown = useCallback(
    (e: any) => {
      navigating.current = useUIStore.getState().isPlaying || (e.evt.touches?.length ?? 0) > 1;
      if (navigating.current) {
        canvasEventsController.cancelMarquee();
        const state = useBoardStore.getState();
        if (state.drawingStart) state.cancelDrawing();
        if (state.freehandPoints) state.cancelFreehandDrawing();
        return;
      }
      // The right button belongs to the wheel: no marquee, and a chosen group stays.
      if ((e.evt as MouseEvent).button === 2) return;
      const stage = e.target.getStage();
      // ✅ ETAP 1: Convert Stage screen coords → world coords via True Virtual Canvas formula.
      // Stage has scale=1, x=0, y=0. Zoom/pan live on the root Group.
      const { panX, panY, zoom, turn, board } = getViewportTransform();
      const worldPos = getCanvasWorldCoords(stage, panX, panY, zoom, turn, board);
      if (!worldPos) return;
      
      const handled = drawingController.handleDrawingMouseDown(worldPos);
      if (handled) return;
      
      const target = e.target;
      const isStage = target === stage;
      const isLayer = target.nodeType === 'Layer';
      const isPitchElement = target.name()?.startsWith('pitch') || !target.name();
      const isInteractive = target.id() && (
        target.id().startsWith('player-') ||
        target.id().startsWith('ball-') ||
        target.id().startsWith('arrow-') ||
        target.id().startsWith('zone-')
      );
      const clickedOnInteractive = isInteractive || !(isStage || isLayer || isPitchElement);
      
      canvasEventsController.handleStageMouseDown(worldPos, clickedOnInteractive);
    },
    [drawingController, canvasEventsController, getViewportTransform]
  );

  const handleStageMouseMove = useCallback(
    (e: any) => {
      if (navigating.current || useUIStore.getState().isPlaying) return;
      const stage = e.target.getStage();
      // ✅ ETAP 1: Convert Stage screen coords → world coords via True Virtual Canvas formula.
      const { panX, panY, zoom, turn, board } = getViewportTransform();
      const worldPos = getCanvasWorldCoords(stage, panX, panY, zoom, turn, board);
      if (!worldPos) return;
      
      drawingController.handleDrawingMouseMove(worldPos);
      canvasEventsController.handleStageMouseMove(worldPos);
    },
    [drawingController, canvasEventsController, getViewportTransform]
  );

  const handleStageMouseUp = useCallback(
    (e?: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (navigating.current || useUIStore.getState().isPlaying) return;
      const handled = drawingController.handleDrawingMouseUp();
      if (handled) return;
      
      const keys = e?.evt;
      canvasEventsController.handleStageMouseUp(!!(keys?.shiftKey || keys?.metaKey || keys?.ctrlKey));
    },
    [drawingController, canvasEventsController]
  );

  const handleStageClick = useCallback(
    (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      if (navigating.current || activeTool || useUIStore.getState().isPlaying) return;
      if ((e.evt as MouseEvent).button === 2) return;
      
      const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
      const isMultiModifier = isMac ? e.evt.metaKey : e.evt.ctrlKey;
      if (isMultiModifier) return;
      
      const clickedOnEmpty = e.target === e.target.getStage() || 
                             e.target.name() === 'pitch-background';
      if (clickedOnEmpty && !marqueeStart) {
        clearSelection();
      }
    },
    [clearSelection, activeTool, marqueeStart]
  );

  // Double-click: finish polygon on empty space, or open the settings of the element
  const handleStageDblClick = useCallback(
    (e: any) => {
      if (navigating.current || useUIStore.getState().isPlaying) return;
      const target = e.target;
      const stage = target.getStage();
      const isStage = target === stage;
      const isLayer = target.nodeType === 'Layer';
      const isBackground = target.name()?.startsWith('pitch') || !target.name();
      const isEmpty = isStage || isLayer || isBackground;
      
      // Empty space double-click: finish in-progress polygon zone
      if (isEmpty) drawingController.finishPolygon();
      if (activeTool) return;

      // A player opens its number and a text its words. Touch has its own menu.
      const source = e.evt as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } };
      if (e.type !== 'dblclick' || e.evt.button !== 0 || source.sourceCapabilities?.firesTouchEvents) return;
      const { elements, selectedIds } = useBoardStore.getState();
      const chosen = selectedIds.length === 1 ? elements.find((el) => el.id === selectedIds[0]) : undefined;
      if (!chosen || chosen.type === 'player' || chosen.type === 'text') return;
      if (target.findAncestor((node: Konva.Node) => node.id() === chosen.id, true)) openProperties();
    },
    [drawingController, activeTool, openProperties]
  );

  return {
    handleStageMouseDown,
    handleStageMouseMove,
    handleStageMouseUp,
    handleStageClick,
    handleStageDblClick,
  };
}

// Context menu handler hook
export interface ContextMenuHandlerInput {
  elements: BoardElement[];
  selectedIds: string[];
  selectElement: (id: string, addToSelection: boolean) => void;
  clearSelection: () => void;
  showMenu: (x: number, y: number, elementId: string | null) => void;
}

export function useContextMenuHandler(input: ContextMenuHandlerInput) {
  const { elements, selectedIds, selectElement, clearSelection, showMenu } = input;

  return useCallback(
    (e: Konva.KonvaEventObject<PointerEvent>) => {
      e.evt.preventDefault();
      const stage = e.target.getStage();
      const pos = stage?.getPointerPosition();
      if (!pos) return;

      const canvasRect = stage?.container().getBoundingClientRect();
      if (!canvasRect) return;
      
      const viewportX = pos.x + canvasRect.left;
      const viewportY = pos.y + canvasRect.top;

      const target = e.target;
      let elementId = '';
      let node: any = target;
      
      while (node && node !== stage) {
        const nodeId = node.id?.();
        if (nodeId && nodeId.length > 0) {
          elementId = nodeId.replace(/^drawing-/, '');
          break;
        }
        node = node.parent;
      }
      
      const clickedElement = elements.find(el => el.id === elementId);
      
      const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);
      const isMultiModifier = isMac ? e.evt.metaKey : e.evt.ctrlKey;

      if (clickedElement) {
        // One of several keeps the group; anything else is picked alone, or added with ⌘/Ctrl.
        if (!selectedIds.includes(elementId)) selectElement(elementId, isMultiModifier);
        showMenu(viewportX, viewportY, elementId);
      } else {
        const shape = outlineUnder(e.target);
        if (shape !== undefined) {
          clearSelection();
          useEffectPanel.getState().pick({ shape, x: viewportX, y: viewportY });
          return;
        }
        if (isMultiModifier) {
          clearSelection();
        }
        showMenu(viewportX, viewportY, null);
      }
    },
    [elements, selectedIds, selectElement, clearSelection, showMenu]
  );
}
