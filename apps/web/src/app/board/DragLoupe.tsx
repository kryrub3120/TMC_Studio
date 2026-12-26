/** A dragged player hides under the finger: a ring around them, their number above it. */

import { useRef, useState, type PointerEvent } from 'react';
import { isPlayerElement, type BoardElement, type Position } from '@tmc/core';

type At = Position & { label: string };

export function useDragLoupe(enabled: boolean, elements: readonly BoardElement[], pan: Position, scale: number) {
  const [at, setAt] = useState<At | null>(null);
  const drag = useRef<{ pointerId: number; dx: number; dy: number; label: string }>();
  const place = (event: PointerEvent) => {
    const held = drag.current;
    if (!held || held.pointerId !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    setAt({ x: event.clientX - box.left + held.dx, y: event.clientY - box.top + held.dy, label: held.label });
  };
  return {
    at,
    start(event: PointerEvent, from: { x: number; y: number; id?: string }) {
      if (!enabled || event.pointerType !== 'touch') return;
      const player = elements.find((el) => el.id === from.id);
      if (!player || !isPlayerElement(player)) return;
      const box = event.currentTarget.getBoundingClientRect();
      // The player keeps the distance to the finger they were grabbed at.
      drag.current = {
        pointerId: event.pointerId,
        dx: player.position.x * scale + pan.x - (from.x - box.left),
        dy: player.position.y * scale + pan.y - (from.y - box.top),
        label: player.number == null ? player.label ?? '' : String(player.number),
      };
      place(event);
    },
    move: place,
    stop() {
      drag.current = undefined;
      setAt(null);
    },
  };
}

export function DragLoupe({ at }: { at: At | null }) {
  if (!at) return null;
  return (
    // At the top edge the number goes under the finger.
    <div className="phone-loupe" data-testid="drag-loupe" data-below={at.y < 80 || undefined} style={{ left: at.x, top: at.y }} aria-hidden="true">
      {at.label && <b>{at.label}</b>}
    </div>
  );
}
