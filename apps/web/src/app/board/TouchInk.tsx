import { compactStroke } from "./compactStroke";
import { useBoardPoints } from '../../store/useViewTurnStore';
import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "@tmc/ui";
import type { Position } from "@tmc/core";
import { useBoardStore } from "../../store";

const copy = {
  pl: ["Rysik", "Marker", "Cofnij", "Gotowe", "Tylko rysik", "Ponów"],
  en: ["Stylus", "Highlight", "Undo", "Done", "Stylus only", "Redo"],
  es: ["Lápiz", "Resaltar", "Deshacer", "Listo", "Solo lápiz", "Rehacer"],
};
type Props = {
  pan: Position;
  scale: number;
  width: number;
  height: number;
  close: () => void;
  selectInkAt: (x: number, y: number) => boolean;
};
type Stroke = {
  id: number;
  pen: boolean;
  points: number[];
  x: number;
  y: number;
};

export function TouchInk({ pan, scale, width, height, close, selectInkAt }: Props) {
  const points = useBoardPoints(pan, scale);
  const { language } = useTranslation();
  const words = copy[language];
  const [penOnly, setPenOnly] = useState(false);
  const [marker, setMarker] = useState(false);
  const toolbarTap = useRef<number | undefined>(undefined);
  const stroke = useRef<Stroke | undefined>(undefined);
  // Resizing clears the native canvas. Drop only the interrupted stroke,
  // preserving the input filter and marker across rotations.
  useLayoutEffect(() => {
    stroke.current = undefined;
    toolbarTap.current = undefined;
  }, [width, height]);
  const canRedo = useBoardStore((s) => s.historyIndex < s.history.length - 1);
  const canUndo = useBoardStore((s) => s.historyIndex > 0);

  function clear(canvas: HTMLCanvasElement) {
    stroke.current = undefined;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
  }
  function append(canvas: HTMLCanvasElement, event: PointerEvent) {
    const current = stroke.current;
    if (!current || current.id !== event.pointerId) return;
    const box = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const samples = event.getCoalescedEvents?.();
    ctx.beginPath();
    ctx.moveTo(current.x, current.y);
    for (const sample of samples?.length ? samples : [event]) {
      const x = Math.max(0, Math.min(width, sample.clientX - box.left));
      const y = Math.max(0, Math.min(height, sample.clientY - box.top));
      if (Math.hypot(x - current.x, y - current.y) < 1.5) continue;
      const spot = points.board({ x, y });
      current.points.push(spot.x, spot.y);
      ctx.lineTo(x, y);
      current.x = x;
      current.y = y;
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = marker ? "#ffff0066" : "#ff0000";
    ctx.lineWidth = (marker ? 20 : 3) * scale;
    ctx.stroke();
  }
  // Browsers can drop the compatibility click immediately after a finger
  // stroke. Handle touch release once, retaining mouse and keyboard clicks.
  function activate(action: () => void): React.ButtonHTMLAttributes<HTMLButtonElement> {
    return {
      onPointerDown(e) {
        // A second finger must not steal or cancel the first button press.
        if (!e.isPrimary) return;
        toolbarTap.current = e.pointerType !== "mouse" && !stroke.current
          ? e.pointerId : undefined;
      },
      onPointerCancel(e) {
        if (toolbarTap.current === e.pointerId) toolbarTap.current = undefined;
      },
      onPointerUp(e) {
        if (toolbarTap.current !== e.pointerId || stroke.current) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (e.clientX >= box.left && e.clientX <= box.right &&
            e.clientY >= box.top && e.clientY <= box.bottom) action();
      },
      onClick(e) {
        if (!stroke.current && (e.detail === 0 || toolbarTap.current === undefined)) action();
        toolbarTap.current = undefined;
      },
    };
  }
  const cls =
    "touch-manipulation min-h-11 min-w-11 rounded-lg px-2 aria-pressed:bg-blue-600 disabled:opacity-40";
  return (
    <div data-ink="" className="absolute inset-0 z-30">
      <canvas
        data-testid="touch-ink"
        className="absolute inset-0 h-full w-full touch-none"
        width={width}
        height={height}
        onPointerDown={(e) => {
          const pen = e.pointerType === "pen";
          if ((penOnly || stroke.current?.pen) && !pen) return;
          if (!e.isPrimary) {
            clear(e.currentTarget);
            return;
          }
          if (stroke.current) clear(e.currentTarget);
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left,
            y = e.clientY - rect.top;
          e.currentTarget.setPointerCapture(e.pointerId);
          stroke.current = {
            id: e.pointerId,
            pen,
            x,
            y,
            points: [points.board({ x, y }).x, points.board({ x, y }).y],
          };
        }}
        onPointerMove={(e) => append(e.currentTarget, e.nativeEvent)}
        onPointerCancel={(e) => {
          if (stroke.current?.id === e.pointerId) clear(e.currentTarget);
        }}
        onLostPointerCapture={(e) => {
          if (stroke.current?.id === e.pointerId) clear(e.currentTarget);
        }}
        onPointerUp={(e) => {
          const current = stroke.current;
          if (!current || current.id !== e.pointerId) return;
          append(e.currentTarget, e.nativeEvent);
          clear(e.currentTarget);
          const [sx, sy] = current.points;
          const tiny = current.points.every((v, i) => Math.abs(v - (i % 2 ? sy : sx)) * scale < 5);
          if (tiny && selectInkAt(current.x, current.y)) return;
          if (current.points.length >= 4)
            useBoardStore.getState().finishFreehandDrawing({
              points: compactStroke(current.points, scale),
              type: marker ? "highlighter" : "freehand",
            });
        }}
      />
      <div className="absolute inset-x-1 top-2 mx-auto flex w-fit max-w-full flex-wrap justify-center rounded-xl bg-slate-950 p-1 text-sm text-white">
        <button
          className={cls}
          data-testid="ink-pen"
          aria-pressed={penOnly}
          aria-label={words[4]}
          {...activate(() => setPenOnly(value => !value))}
        >
          {penOnly ? words[4] : words[0]}
        </button>
        <button
          className={cls}
          aria-pressed={marker}
          {...activate(() => setMarker(!marker))}
        >
          {words[1]}
        </button>
        <button
          className={cls}
          disabled={!canUndo}
          {...activate(() => useBoardStore.getState().undo())}
        >
          {words[2]}
        </button>
        <button
          className={cls}
          disabled={!canRedo}
          {...activate(() => useBoardStore.getState().redo())}
        >
          {words[5]}
        </button>
        <button
          className={cls}
          {...activate(() => close())}
        >
          {words[3]}
        </button>
      </div>
    </div>
  );
}
