/**
 * PR-REFACTOR-7: Canvas Events Controller Hook
 * 
 * Manages all canvas interaction events:
 * - Multi-drag for moving multiple selected elements
 * - Marquee selection (drag-to-select rectangle)
 * - Stage mouse event orchestration
 * - Element selection and drag handlers
 * 
 * This is the LARGEST extraction (~200 lines from App.tsx)
 * Coordinates between drawing tools, selection, and element manipulation
 * 
 * Extracts ~180-200 lines from App.tsx
 * 
 * @see docs/REFACTOR_ROADMAP.md - PR-REFACTOR-1
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { Position } from '@tmc/core';
import { isArrowElement, hasPosition, snapToGrid, DEFAULT_PITCH_CONFIG } from '@tmc/core';
import type { ActiveTool } from '../store/useUIStore';
import { useUIStore } from '../store/useUIStore';
import { useBoardStore } from '../store';
import { useCommandRegistry } from './useCommandRegistry';

/** A press that moves less than this is a click, not a selection frame. */
const CLICK_SLACK = 4;

interface UseCanvasEventsOptions {
  // Dependencies from stores
  activeTool: ActiveTool;
  isPlaying: boolean;
  isElementLocked?: (id: string) => boolean;
  
  // Store actions (non-selection, non-move, non-history)
  // ✅ PR1: selectElement, selectElementsInRect via cmdRegistry
  // ✅ PR2: moveElementById, pushHistory via cmdRegistry
  clearSelection: () => void;
  updateArrowEndpoint: (id: string, endpoint: 'start' | 'end' | 'control', position: Position) => void;
  
  // Stage ref for boundary calculations
  stageRef: React.RefObject<any>;
}

interface CanvasEventsController {
  // Marquee selection state
  marqueeStart: Position | null;
  marqueeEnd: Position | null;
  isMultiDragging: boolean;
  /** A group drag has just ended: its click or tap is not a choice. */
  justDragged: () => boolean;
  
  // Handlers for multi-drag
  startMultiDrag: (draggedId: string, mouseX: number, mouseY: number) => boolean;
  
  // Handlers for element interactions (to pass to nodes)
  handleElementSelect: (id: string, addToSelection: boolean) => void;
  handleElementDragEnd: (id: string, position: Position) => void;
  
  // Stage event handlers
  handleStageMouseDown: (pos: Position, clickedOnInteractive: boolean) => void;
  handleStageMouseMove: (pos: Position) => void;
  handleStageMouseUp: (adding?: boolean) => void;
  cancelMarquee: () => void;
}

/**
 * Canvas events controller hook - All canvas interaction logic
 * 
 * Orchestrates:
 * - Multi-drag: Moving multiple selected elements together
 * - Marquee: Drag-to-select rectangle
 * - Element interactions: Select, drag, multi-select
 * 
 * @param options - Dependencies and callbacks from stores
 * @returns Controller with state and event handlers
 */
export function useCanvasEventsController(options: UseCanvasEventsOptions): CanvasEventsController {
  const {
    activeTool,
    isElementLocked = () => false,
    updateArrowEndpoint,
    stageRef,
  } = options;

  // ===== Command Registry (PR1 + PR2) =====
  const cmdRegistry = useCommandRegistry();

  // Marquee selection state
  const [marqueeStart, setMarqueeStart] = useState<Position | null>(null);
  const [marqueeEnd, setMarqueeEnd] = useState<Position | null>(null);
  const marqueeStartRef = useRef<Position | null>(null);
  const marqueeEndRef = useRef<Position | null>(null);
  
  // Multi-drag state
  const multiDragRef = useRef<{
    startMouseX: number;
    startMouseY: number;
    elementOffsets: Map<string, { x: number; y: number; isArrow?: boolean; startPoint?: Position; endPoint?: Position; controlPoint?: Position }>;
    moved: boolean;
  } | null>(null);
  /** The click or tap that ends a group drag must not narrow the group to one. */
  const justDraggedRef = useRef(false);
  const [isMultiDragging, setIsMultiDragging] = useState(false);

  /**
   * Start multi-drag when dragging a selected element that's part of multi-selection
   * Returns true if multi-drag started, false otherwise
   */
  const startMultiDrag = useCallback((draggedId: string, mouseX: number, mouseY: number): boolean => {
    // Read now, not from the last render: a ball or a text is drawn again only when it
    // changes itself, so it would still hold the choice from before Shift added the others.
    const { selectedIds, elements, groups } = useBoardStore.getState();
    const selectedSet = new Set(selectedIds);
    const draggedGroups = groups.filter((group) => group.memberIds.includes(draggedId));
    const groupMemberIds = draggedGroups.flatMap((group) => group.memberIds);
    const shouldDragSelected = selectedSet.size > 1 && selectedSet.has(draggedId);
    const shouldDragGroup = groupMemberIds.length > 1;

    if (!shouldDragSelected && !shouldDragGroup) return false;

    const dragIds = new Set<string>();
    if (shouldDragSelected) {
      selectedIds.forEach((id) => dragIds.add(id));
    }
    if (shouldDragGroup) {
      groupMemberIds.forEach((id) => dragIds.add(id));
    }
    if (dragIds.size <= 1) return false;

    const offsets = new Map<string, { x: number; y: number; isArrow?: boolean; startPoint?: Position; endPoint?: Position; controlPoint?: Position }>();

    for (const id of dragIds) {
      if (isElementLocked(id)) continue;
      const el = elements.find((e) => e.id === id);
      if (!el) continue;

      if (isArrowElement(el)) {
        offsets.set(id, {
          x: 0,
          y: 0,
          isArrow: true,
          startPoint: { ...el.startPoint },
          endPoint: { ...el.endPoint },
          controlPoint: el.curveControl ? { ...el.curveControl } : undefined,
        });
      } else if (hasPosition(el)) {
        offsets.set(id, {
          x: el.position.x,
          y: el.position.y,
        });
      }
    }

    if (offsets.size === 0) return false;

    multiDragRef.current = {
      moved: false,
      startMouseX: mouseX,
      startMouseY: mouseY,
      elementOffsets: offsets,
    };
    setIsMultiDragging(true);
    return true;
  }, [isElementLocked]);

  /**
   * The group follows the mouse, a finger or a pencil; one undo step for the whole drag.
   * Distances are measured on the board, so the zoom of the view does not matter.
   */
  useEffect(() => {
    if (!isMultiDragging) return;

    const move = (from: { x: number; y: number }, to: { x: number; y: number }) => {
      const drag = multiDragRef.current;
      if (!drag) return;
      const board = stageRef.current?.getLayers()[0]?.getAbsoluteTransform().copy().invert();
      const a = board ? board.point(from) : from;
      const b = board ? board.point(to) : to;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const snapEnabled = useUIStore.getState().snapEnabled !== false;
      const gridSize = useUIStore.getState().gridSize ?? DEFAULT_PITCH_CONFIG.gridSize;

      // ✅ INTENT: moveElementLive - no history commits during drag
      drag.elementOffsets.forEach((offset, id) => {
        if (offset.isArrow && offset.startPoint && offset.endPoint) {
          const oldCenter = {
            x: (offset.startPoint.x + offset.endPoint.x) / 2,
            y: (offset.startPoint.y + offset.endPoint.y) / 2,
          };
          const targetCenter = { x: oldCenter.x + dx, y: oldCenter.y + dy };
          const nextCenter = snapEnabled ? snapToGrid(targetCenter, gridSize) : targetCenter;
          const arrowDx = nextCenter.x - oldCenter.x;
          const arrowDy = nextCenter.y - oldCenter.y;
          const shifted = (p: Position) => ({ x: p.x + arrowDx, y: p.y + arrowDy });
          updateArrowEndpoint(id, 'start', shifted(offset.startPoint));
          updateArrowEndpoint(id, 'end', shifted(offset.endPoint));
          if (offset.controlPoint) updateArrowEndpoint(id, 'control', shifted(offset.controlPoint));
        } else {
          cmdRegistry.board.canvas.moveElementLive(id, { x: offset.x + dx, y: offset.y + dy });
        }
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = multiDragRef.current;
      const stage = stageRef.current;
      if (!drag || !stage || !e.isPrimary) return;
      const rect = stage.container().getBoundingClientRect();
      const from = { x: drag.startMouseX, y: drag.startMouseY };
      const to = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      // A finger that only taps stays a tap.
      const slack = e.pointerType === 'mouse' ? 0 : 10;
      if (!drag.moved && Math.hypot(to.x - from.x, to.y - from.y) <= slack) return;
      drag.moved = true;
      move(from, to);
    };

    const finish = (keep: boolean) => {
      const drag = multiDragRef.current;
      if (drag?.moved) {
        justDraggedRef.current = true;
        if (!keep) move({ x: 0, y: 0 }, { x: 0, y: 0 });
        // ✅ EFFECT: commitUserAction - ONLY on pointer up
        else cmdRegistry.board.history.commitUserAction();
      }
      multiDragRef.current = null;
      setIsMultiDragging(false);
    };
    const handlePointerUp = (e: PointerEvent) => { if (e.isPrimary) finish(true); };
    // A cancelled touch, or a second finger (zooming), puts the group back.
    const handleCancel = () => finish(false);
    const handleSecondFinger = (e: PointerEvent) => { if (!e.isPrimary && e.pointerType === 'touch') handleCancel(); };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handleCancel);
    window.addEventListener('pointerdown', handleSecondFinger, true);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handleCancel);
      window.removeEventListener('pointerdown', handleSecondFinger, true);
    };
  }, [isMultiDragging, updateArrowEndpoint, stageRef, cmdRegistry]);

  useEffect(() => {
    const forget = (e: PointerEvent) => { if (e.isPrimary) justDraggedRef.current = false; };
    window.addEventListener('pointerdown', forget, true);
    return () => window.removeEventListener('pointerdown', forget, true);
  }, []);

  /**
   * Handle element selection (from node click)
   * ✅ Uses cmd.board.selection instead of store action
   */
  const handleElementSelect = useCallback(
    (id: string, addToSelection: boolean) => {
      cmdRegistry.board.selection.select(id, addToSelection);
    },
    [cmdRegistry]
  );

  /**
   * Handle element drag end (from node drag)
   * 
   * ✅ PR2: Intent/Effect separation
   * - moveElementLive: Update final position (Intent)
   * - commitUserAction: Commit to history ONLY on dragEnd (Effect)
   */
  const handleElementDragEnd = useCallback(
    (id: string, position: Position) => {
      // INTENT: Final position update
      cmdRegistry.board.canvas.moveElementLive(id, position);
      // EFFECT: Commit to history (ONLY on dragEnd, not during drag)
      cmdRegistry.board.history.commitUserAction();
    },
    [cmdRegistry]
  );

  /**
   * Handle stage mouse down
   * Only handles marquee selection start (drawing is handled by drawingController)
   */
  const handleStageMouseDown = useCallback(
    (pos: Position, clickedOnInteractive: boolean) => {
      // Only start marquee if no tool active and clicked on empty space
      if (!activeTool && !clickedOnInteractive) {
        marqueeStartRef.current = pos;
        marqueeEndRef.current = pos;
        setMarqueeStart(pos);
        setMarqueeEnd(pos);
      }
    },
    [activeTool]
  );

  /**
   * Handle stage mouse move
   * Updates marquee selection rectangle + tracks cursor position for element placement
   */
  const handleStageMouseMove = useCallback(
    (pos: Position) => {
      // Track cursor position so element placement (addPlayerAtCursor etc.) uses it
      useBoardStore.getState().setCursorPosition(pos);

      // Update marquee selection
      if (marqueeStartRef.current) {
        marqueeEndRef.current = pos;
        setMarqueeEnd(pos);
      }
    },
    []
  );

  const cancelMarquee = useCallback(() => {
    marqueeStartRef.current = null;
    marqueeEndRef.current = null;
    setMarqueeStart(null);
    setMarqueeEnd(null);
  }, []);

  /**
   * Handle stage mouse up
   * Finishes marquee selection
   * ✅ Uses cmd.board.selection.selectInRect instead of store action
   * @param adding Shift, ⌘ or Ctrl is held: a click without a frame keeps what is chosen,
   *   so that the element under it can join.
   */
  const handleStageMouseUp = useCallback(
    (adding = false) => {
      // Finish marquee selection
      const start = marqueeStartRef.current;
      const end = marqueeEndRef.current;
      const framed = start && end && Math.hypot(end.x - start.x, end.y - start.y) > CLICK_SLACK;
      if (start && end && (framed || !adding)) {
        cmdRegistry.board.selection.selectInRect(start, end);
      }
      cancelMarquee();
    },
    [cancelMarquee, cmdRegistry]
  );

  return {
    marqueeStart,
    marqueeEnd,
    isMultiDragging,
    justDragged: useCallback(() => justDraggedRef.current, []),
    startMultiDrag,
    handleElementSelect,
    handleElementDragEnd,
    handleStageMouseDown,
    handleStageMouseMove,
    handleStageMouseUp,
    cancelMarquee,
  };
}
