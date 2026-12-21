/**
 * useTouchGestures - Touch gesture handler for canvas interactions
 * 
 * Delta-based pinch: tracks cumulative delta from pinch start
 * rather than ratio between successive frames, giving smoother
 * and more predictable zoom behavior.
 */

import { useEffect, useRef } from 'react';
import { useUIStore, ZOOM_MIN, ZOOM_MAX } from '../store/useUIStore';
import { clampPanOffset } from '../utils/viewportUtils';

export interface TouchGesturesOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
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
    containerRef,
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

  // ─── Main touch handler effect ──────────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      if ((e.target as Element).closest('[data-touch-layer]')) return;
      if (e.touches.length === 2) {
        // ✅ IMPERATIVE read — stale closure proof
        if (useUIStore.getState().viewportLocked) return;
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
      if (e.touches.length === 2) {
        // ✅ IMPERATIVE read — catch mid-pinch lock toggle
        if (useUIStore.getState().viewportLocked) return;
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
        const newUserZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, pinch.startZoom * (1 + zoomDelta)));
        useUIStore.getState().setZoom(newUserZoom);

        // ── Two-finger pan ──
        const dx = center.x - pinch.startCenter.x;
        const dy = center.y - pinch.startCenter.y;
        const newEffective = newUserZoom * fitZoom;

        // Compute pan with clamp (using current start offset + movement)
        const newPanX = pinch.startPanOffset.x + dx;
        const newPanY = pinch.startPanOffset.y + dy;

        const clamped = clampPanOffset(
          newPanX, newPanY,
          canvasWidth * newEffective, canvasHeight * newEffective,
          containerSize.width, containerSize.height,
          PAN_CLAMP_MARGIN,
        );
        setPanOffset(clamped);

      }
    };

    const handleTouchEnd = () => {
      pinchStateRef.current.active = false;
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
    containerRef, canvasWidth, canvasHeight, containerSize,
    fitZoom, panOffset, setPanOffset, locked,
  ]);
}