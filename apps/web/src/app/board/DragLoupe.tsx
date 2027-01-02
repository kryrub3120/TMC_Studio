/** A dragged player hides under the finger: their piece is shown above it. */

import { useRef, useState, type PointerEvent } from 'react';
import { isPlayerElement, type BoardElement, type Position, type TeamSettings } from '@tmc/core';
import { playerColors } from '@tmc/board';

type At = Position & { label: string; color: string; ink: string };

export function useDragLoupe(enabled: boolean, elements: readonly BoardElement[], onScreen: (point: Position) => Position, teams: TeamSettings) {
  const [at, setAt] = useState<At | null>(null);
  const drag = useRef<{ pointerId: number; dx: number; dy: number; label: string; color: string; ink: string } | undefined>(undefined);
  const place = (event: PointerEvent) => {
    const held = drag.current;
    if (!held || held.pointerId !== event.pointerId) return;
    const box = event.currentTarget.getBoundingClientRect();
    setAt({ x: event.clientX - box.left + held.dx, y: event.clientY - box.top + held.dy, label: held.label, color: held.color, ink: held.ink });
  };
  return {
    at,
    start(event: PointerEvent, from: { x: number; y: number; id?: string }) {
      if (!enabled || event.pointerType !== 'touch') return;
      const player = elements.find((el) => el.id === from.id);
      if (!player || !isPlayerElement(player)) return;
      const box = event.currentTarget.getBoundingClientRect();
      const seen = onScreen(player.position);
      // The player keeps the distance to the finger they were grabbed at.
      drag.current = {
        pointerId: event.pointerId,
        dx: seen.x - (from.x - box.left),
        dy: seen.y - (from.y - box.top),
        label: player.number == null ? player.label ?? '' : String(player.number),
        color: playerColors(player, teams).fill,
        ink: playerColors(player, teams).text,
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
    <div className="phone-loupe" data-testid="drag-loupe" data-below={at.y < 100 || undefined} style={{ left: at.x, top: at.y }} aria-hidden="true">
      <b style={{ background: at.color, color: at.ink }}>{at.label}</b>
    </div>
  );
}
