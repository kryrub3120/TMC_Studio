import { useEffect, useRef } from 'react';
import type Konva from 'konva';

/** Track one finger outside the hit area. Only a completed drag is committed. */
export function useHandleTouch<T>(enabled: boolean) {
  const active = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!enabled) active.current?.abort();
  }, [enabled]);

  return (e: Konva.KonvaEventObject<TouchEvent>, project: (point: Touch) => T,
    preview: (value: T | null) => void, commit: (value: T) => void) => {
    e.cancelBubble = true;
    if (!enabled || e.evt.touches.length !== 1 || active.current) return;
    if (e.evt.cancelable) e.evt.preventDefault();
    const start = e.evt.touches[0];
    const controller = new AbortController();
    active.current = controller;
    const options = { signal: controller.signal, capture: true };
    const cancel = () => controller.abort();
    let latest: T | undefined;
    controller.signal.addEventListener('abort', () => {
      active.current = undefined;
      preview(null);
    });
    // Not captured: a button losing focus is not the window losing it.
    window.addEventListener('blur', cancel, { signal: options.signal });
    window.addEventListener('touchstart', cancel, options);
    window.addEventListener('touchcancel', cancel, options);
    window.addEventListener('touchmove', (event) => {
      const touch = event.touches[0];
      if (event.touches.length !== 1 || touch.identifier !== start.identifier) return cancel();
      if (latest === undefined && Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) < 3) return;
      latest = project(touch);
      preview(latest);
    }, options);
    window.addEventListener('touchend', (event) => {
      cancel();
      if (!event.touches.length && event.changedTouches[0]?.identifier === start.identifier && latest !== undefined) commit(latest);
    }, options);
  };
}

/** Clockwise delta from the initial contact, in screen coordinates. */
export function rotationFromTouch(node: Konva.Node, initial: Touch, degrees: number) {
  const rect = node.getStage()!.container().getBoundingClientRect();
  const centre = node.getAbsolutePosition();
  const angle = (p: Touch) => Math.atan2(p.clientY - rect.top - centre.y, p.clientX - rect.left - centre.x);
  const start = angle(initial);
  return (p: Touch) => (Math.round(degrees + (angle(p) - start) * 180 / Math.PI) + 720) % 360;
}

export function roundHandleHit(ctx: Konva.Context, shape: Konva.Shape) {
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(9, 22 / shape.getAbsoluteScale().x), 0, Math.PI * 2, false);
  ctx.closePath();
  ctx.fillStrokeShape(shape);
}
