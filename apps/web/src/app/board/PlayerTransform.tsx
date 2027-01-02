import { useRef, useState } from "react";
import { useViewTurn } from '../../store/useViewTurnStore';
import { useTranslation } from "@tmc/ui";
import { recordTurn, type PlayerElement, type TurnRecorder } from "@tmc/core";
import { useBoardStore } from "../../store";

type Pair = { id: number; distance: number; angle: number };
function measure(touches: React.TouchList, id = touches[0].identifier): Pair {
  const [a, b] =
    touches[0].identifier === id
      ? [touches[0], touches[1]]
      : [touches[1], touches[0]];
  const dx = b.clientX - a.clientX,
    dy = b.clientY - a.clientY;
  return {
    id,
    distance: Math.hypot(dx, dy),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
const hints = {
  pl: "Rozsuń lub obróć dwa palce",
  en: "Spread or rotate two fingers",
  es: "Separa o gira dos dedos",
};

export function PlayerTransform({
  player,
  x,
  y,
  scale,
  cancel,
  close,
}: {
  player: PlayerElement;
  x: number;
  y: number;
  scale: number;
  cancel: string;
  close: () => void;
}) {
  const { language } = useTranslation();
  const initial = useRef<Pair | undefined>(undefined);
  const blocked = useRef(false);
  const recorder = useRef<TurnRecorder | undefined>(undefined);
  const draft = useRef<Partial<Pick<PlayerElement, "orientation" | "radius">>>(
    {},
  );
  const [preview, setPreview] = useState(draft.current);
  const turn = useViewTurn();
  const radius = preview.radius ?? player.radius ?? 18;
  const angle = preview.orientation ?? player.orientation ?? 0;
  function reset() {
    initial.current = undefined;
    draft.current = {};
    setPreview({});
  }
  return (
    <div
      data-testid="touch-transform"
      role="group"
      aria-label={hints[language]}
      className="absolute inset-0 z-30 touch-none"
      onTouchStart={(e) => {
        if (e.touches.length > 2) {
          blocked.current = true;
          reset();
          return;
        }
        if (blocked.current || e.touches.length !== 2) return;
        const pair = measure(e.touches);
        if (pair.distance >= 24) {
          initial.current = pair;
          recorder.current = recordTurn(pair.angle);
        }
      }}
      onTouchMove={(e) => {
        const start = initial.current;
        if (!start || e.touches.length !== 2) return;
        const pair = measure(e.touches, start.id);
        if (pair.distance < 12) {
          blocked.current = true;
          reset();
          return;
        }
        const change = recorder.current!.add(pair.angle);
        // Same size limits as the desktop resize popover. Preserve unset orientation on pinch.
        const next: typeof draft.current = {};
        if (Math.abs(change) >= 5)
          next.orientation =
            ((Math.round((player.orientation ?? 0) + change) % 360) + 360) % 360;
        if (Math.abs(pair.distance - start.distance) >= 5) {
          const percent = Math.round(
            (((player.radius ?? 18) / 18) * 100 * pair.distance) /
              start.distance,
          );
          next.radius = (18 * Math.max(40, Math.min(250, percent))) / 100;
          if (next.radius === (player.radius ?? 18)) delete next.radius;
        }
        draft.current = next;
        setPreview(next);
      }}
      onTouchCancel={(e) => {
        blocked.current = e.touches.length > 0;
        reset();
      }}
      onTouchEnd={(e) => {
        blocked.current = e.touches.length > 0;
        if (!initial.current || !Object.keys(draft.current).length) {
          reset();
          return;
        }
        const state = useBoardStore.getState();
        if (
          state.selectedIds.length === 1 &&
          state.selectedIds[0] === player.id &&
          !state.isElementLocked(player.id)
        ) {
          const { orientation, ...size } = draft.current;
          // Both together, so one undo takes the whole gesture back.
          if (orientation === undefined) state.updateSelectedElement(size);
          else state.commitPlayerOrientationAbsolute(player.id, orientation, recorder.current?.path(), size);
        }
        reset();
        close();
      }}
    >
      <svg className="pointer-events-none absolute inset-0 h-full w-full">
        <g transform={`translate(${x} ${y}) rotate(${angle + turn})`}>
          <circle
            r={radius * scale}
            stroke="white"
            fill="#0f172a66"
            strokeWidth="2"
          />
          <path
            d={`M0 0 V-${radius * scale + 16} m-6 7 l6 -7 6 7`}
            stroke="white"
            strokeWidth="3"
            fill="none"
          />
        </g>
      </svg>
      <div className="absolute inset-x-1 top-2 mx-auto flex w-fit max-w-full items-center gap-2 rounded-xl bg-slate-950 px-2 text-sm text-white">
        {hints[language]}{" "}
        <output aria-live="polite" className="whitespace-nowrap">
          {Math.round((radius / 18) * 100)}% · {angle}°
        </output>
        <button type="button" className="min-h-11 min-w-11" onClick={close}>
          {cancel}
        </button>
      </div>
    </div>
  );
}
