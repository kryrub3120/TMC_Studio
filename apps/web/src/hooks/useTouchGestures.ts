/**
 * useTouchGestures - Touch gesture handler for canvas interactions
 * 
 * Delta-based pinch: tracks cumulative delta from pinch start
 * rather than ratio between successive frames, giving smoother
 * and more predictable zoom behavior.
 */

import { useEffect, useRef } from 'react';
import { useUIStore, ZOOM_MAX } from '../store/useUIStore';
import { useBoardStore } from '../store';
import { clampPanOffset } from '../utils/viewportUtils';

export interface TouchGesturesOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  canStartHistoryTap: (touch: Touch) => boolean;
  /** Base canvas dimensions */
  canvasWidth: number;
  canvasHeight: number;
  /** Container dimensions (from ResizeObserver) */
  containerSize: { width: number; height: number };
  /** Current fitZoom factor */
  fitZoom: number;
  /** Current pan offset */
  panOffset: { x: number; y: number };
  /** Pan offset setter */
  setPanOffset: (offset: { x: number; y: number }) => void;
  /** Viewport lock — when true, pinch zoom & two-finger pan are disabled (PR-UX-3 ETAP 4) */
  locked?: boolean;
}

const PINCH_ZOOM_SENSITIVITY_BASE = 0.005;
const PAN_CLAMP_MARGIN = 200;

export function useTouchGestures(options: TouchGesturesOptions) {
  const {
    containerRef, canStartHistoryTap,
    canvasWidth,
    canvasHeight,
    containerSize,
    fitZoom,
    panOffset,
    setPanOffset,
    locked = false,
  } = options;

  // ─── Refs for gesture tracking (avoid re-renders) ───────────────────
  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startPanOffset: { x: number; y: number };
    startCenter: { x: number; y: number };
  }>({ active: false, startDist: 0, startZoom: 1, startPanOffset: { x: 0, y: 0 }, startCenter: { x: 0, y: 0 } });

  // The whole chord must start on empty canvas. Never turn the end of a
  // pan/pinch, an interrupted gesture, or a changing finger count into undo.
  const chord = useRef<{
    started: number;
    points: Map<number, {x: number; y: number}>;
    releasing: boolean;
    historyIndex: number;
    step: number;
  } | undefined>(undefined);

  // ─── Main touch handler effect ──────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function moved(touches: TouchList) {
      return Array.from(touches).some(t => {
        const p = chord.current?.points.get(t.identifier);
        return !p || Math.hypot(p.x - t.clientX, p.y - t.clientY) > 6;
      });
    }
    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as Element).closest('[data-touch-layer]')) {
        chord.current = undefined;
        return;
      }
      if (e.touches.length === e.changedTouches.length) {
        const {historyIndex, currentStepIndex} = useBoardStore.getState();
        chord.current = {started:e.timeStamp, points:new Map(), releasing:false, historyIndex, step:currentStepIndex};
      }
      const c = chord.current;
      if (c) {
        if (c.releasing || e.touches.length > 3 || e.timeStamp - c.started > 150 ||
            !Array.from(e.changedTouches).every(canStartHistoryTap)) {
          chord.current = undefined;
        } else {
          for (const t of Array.from(e.changedTouches)) c.points.set(t.identifier,{x:t.clientX,y:t.clientY});
        }
      }
      if (e.touches.length > 2) {
        pinchStateRef.current.active = false;
        if (e.cancelable) e.preventDefault();
      }
      if (e.touches.length === 2) {
        // ✅ IMPERATIVE read — stale closure proof
        if (locked || useUIStore.getState().viewportLocked) {
          pinchStateRef.current.active = false;
          if (e.cancelable) e.preventDefault();
          return;
        }
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const center = {
          x: (t1.clientX + t2.clientX) / 2,
          y: (t1.clientY + t2.clientY) / 2,
        };
        pinchStateRef.current = {
          active: true,
          startDist: dist,
          startZoom: useUIStore.getState().zoom,
          startPanOffset: { x: panOffset.x, y: panOffset.y },
          startCenter: center,
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if ((e.target as Element).closest('[data-touch-layer]')) return;
      if (chord.current) {
        if (moved(e.touches)) chord.current = undefined;
        else if (e.touches.length >= 2) return;
      }
      if (e.touches.length === 2) {
        // ✅ IMPERATIVE read — catch mid-pinch lock toggle
        if (locked || useUIStore.getState().viewportLocked) {
          pinchStateRef.current.active = false;
          if (e.cancelable) e.preventDefault();
          return;
        }
        e.preventDefault();

        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const center = {
          x: (t1.clientX + t2.clientX) / 2,
          y: (t1.clientY + t2.clientY) / 2,
        };

        const pinch = pinchStateRef.current;
        if (!pinch.active) return;

        // ── Delta-based pinch zoom ──
        // delta = (currentDist - startDist) * sensitivity * DPR
        const dpr = window.devicePixelRatio || 1;
        const deltaPixels = dist - pinch.startDist;
        const zoomDelta = deltaPixels * PINCH_ZOOM_SENSITIVITY_BASE * Math.sqrt(dpr);
        const newUserZoom = Math.max(useUIStore.getState().minZoom, Math.min(ZOOM_MAX, pinch.startZoom * (1 + zoomDelta)));
        useUIStore.getState().setZoom(newUserZoom);

        // ── Two-finger pan ──
        const dx = center.x - pinch.startCenter.x;
        const dy = center.y - pinch.startCenter.y;
        const newEffective = newUserZoom * fitZoom;

        // Compute pan with clamp (using current start offset + movement)
        // The spot between the fingers stays between them.
        const box = container!.getBoundingClientRect();
        const atX = pinch.startCenter.x - box.left;
        const atY = pinch.startCenter.y - box.top;
        const grow = newEffective / (pinch.startZoom * fitZoom);
        const width = canvasWidth * newEffective;
        const height = canvasHeight * newEffective;
        const clamped = clampPanOffset(
          atX - (atX - pinch.startPanOffset.x) * grow + dx,
          atY - (atY - pinch.startPanOffset.y) * grow + dy,
          width, height,
          containerSize.width, containerSize.height,
          PAN_CLAMP_MARGIN,
        );
        // A board smaller than its place stays in the middle.
        setPanOffset({
          x: width < containerSize.width ? (containerSize.width - width) / 2 : clamped.x,
          y: height < containerSize.height ? (containerSize.height - height) / 2 : clamped.y,
        });

      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      pinchStateRef.current.active = false;
      const c = chord.current;
      if (!c) return;
      if (e.type === 'touchcancel' || moved(e.changedTouches) || e.timeStamp - c.started > 280) {
        chord.current = undefined;
        return;
      }
      c.releasing = true;
      if (e.touches.length) return;
      chord.current = undefined;
      const state = useBoardStore.getState();
      if (state.historyIndex !== c.historyIndex || state.currentStepIndex !== c.step || state.isContinuous) return;
      if (c.points.size === 2) state.undo();
      if (c.points.size === 3) state.redo();
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchcancel', handleTouchEnd);
    container.addEventListener('touchend', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchcancel', handleTouchEnd);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [
    containerRef, canStartHistoryTap, canvasWidth, canvasHeight, containerSize,
    fitZoom, panOffset, setPanOffset, locked,
  ]);
}