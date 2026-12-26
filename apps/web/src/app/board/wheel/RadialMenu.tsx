import { useEffect, useLayoutEffect, useRef, type ReactNode, type CSSProperties } from "react";
import "../touchActions.css";

export type RadialItem = {
  /** Also the test id: `touch-<id>`. */
  id: string;
  /** The words under the icon. */
  text: string;
  /** The full name, when the words are shortened. */
  name?: string;
  icon: ReactNode;
  run: () => void;
  pressed?: boolean;
  disabled?: boolean;
};

/** The one button at the bottom: delete, close or back. */
export type RadialCenter = {
  id: string;
  name: string;
  kind: "delete" | "close" | "back";
  count?: number;
  run: () => void;
};

type Props = {
  /** Where the wheel belongs, in the pixels of the board. */
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  /** Shown in the middle when the wheel had to move away from its element. */
  title?: string;
  items: RadialItem[];
  center: RadialCenter;
  close: () => void;
  /** A place on the board the wheel must leave open, such as the grip of the vision cone. */
  keepClear?: { x: number; y: number };
};

const SIZE = 276;
/** With a gap the same buttons share less of the circle, so the wheel is a bit larger. */
const OPEN_SIZE = 304;
const GAP = 70;
const EDGE = 4;

/** Whole on the board, as close to its place as it gets; smaller on a low board. */
export function placeWheel(x: number, y: number, width: number, height: number, full = SIZE) {
  const scale = Math.min(1, (Math.min(width, height) - EDGE * 2) / full);
  const size = full * scale;
  const left = Math.max(EDGE, Math.min(width - size - EDGE, x - size / 2));
  const top = Math.max(EDGE, Math.min(height - size - EDGE, y - size / 2));
  const moved = Math.abs(left + size / 2 - x) > 8 || Math.abs(top + size / 2 - y) > 8;
  return { left, top, scale, moved };
}

const bottom = {
  delete: "M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7",
  close: "M6 6l12 12M18 6L6 18",
  back: "M20 12H5M11 5.5 4.5 12l6.5 6.5",
};

/**
 * Up to seven actions around a spot and one button under them. Mouse, finger
 * and keyboard (1–7, arrows, Esc) work the same wheel.
 */
export function RadialMenu({ x, y, width, height, label, title, items, center, close, keepClear }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // The click that ends the tap which opened the wheel must not press what
  // appeared under the finger.
  const armed = useRef(false);
  const full = keepClear ? OPEN_SIZE : SIZE;
  const { left, top, scale, moved } = placeWheel(x, y, width, height, full);
  // Degrees clockwise from the right, seen from the middle of the wheel.
  const gap = keepClear
    ? (Math.atan2(keepClear.y - (top + (full * scale) / 2), keepClear.x - (left + (full * scale) / 2)) * 180) / Math.PI
    : undefined;
  /** Seven actions and the bottom button, spread over what the gap leaves. */
  const around = (place: number) => {
    const angle = ((gap! + GAP / 2 + ((place + 0.5) * (360 - GAP)) / (items.length + 1)) * Math.PI) / 180;
    return { x: full / 2 + 112 * Math.cos(angle), y: full / 2 + 112 * Math.sin(angle) };
  };
  const live = useRef({ items, close });
  live.current = { items, close };

  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const node = ref.current;
    node?.focus({ preventScroll: true });
    return () => {
      if (node?.contains(document.activeElement)) before?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    // Ahead of the board's shortcuts: Esc closes the wheel first.
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        live.current.close();
        return;
      }
      const buttons = Array.from(
        ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
      );
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        buttons[at < 0 ? 0 : (at + step + buttons.length) % buttons.length]?.focus();
        return;
      }
      const item = live.current.items[Number(e.key) - 1];
      if (item && !item.disabled) {
        e.preventDefault();
        e.stopImmediatePropagation();
        item.run();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      data-testid="touch-tools"
      className={gap === undefined ? "player-wheel" : "player-wheel open-side"}
      data-gap={gap === undefined ? undefined : Math.round(gap)}
      style={{ left, top, transform: scale < 1 ? `scale(${scale})` : undefined,
        ...(gap === undefined ? {} : { '--gap-from': `${gap + 90 - GAP / 2}deg` }) } as CSSProperties}
      onPointerDownCapture={() => {
        armed.current = true;
      }}
      onClickCapture={(e) => {
        if (!armed.current && e.detail !== 0) e.stopPropagation();
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((item, index) => {
        // Seven places around; the lowest one belongs to the bottom button.
        const angle = ((index < 4 ? index : index + 1) * Math.PI) / 4;
        return (
          <button
            type="button"
            role="menuitem"
            className="wheel-item"
            key={item.id}
            data-testid={"touch-" + item.id}
            aria-label={item.name ?? item.text}
            aria-pressed={item.pressed}
            aria-keyshortcuts={String(index + 1)}
            disabled={item.disabled}
            onClick={item.run}
            style={gap === undefined
              ? { left: 102 + 98 * Math.sin(angle), top: 106 - 98 * Math.cos(angle) }
              : { left: around(index).x - 36, top: around(index).y - 32 }}
          >
            <span>{item.icon}</span>
            {item.text}
          </button>
        );
      })}
      {moved && title && (
        <span className="wheel-title" data-testid="wheel-title">{title}</span>
      )}
      <button
        type="button"
        role="menuitem"
        className={center.kind === "delete" ? "touch-trash wheel-bottom" : "wheel-bottom wheel-plain"}
        data-testid={center.id}
        style={gap === undefined ? undefined : { left: around(items.length).x - 24, top: around(items.length).y - 24, right: 'auto', bottom: 'auto', margin: 0, transform: 'none' }}
        aria-label={center.count && center.count > 1 ? `${center.name} (${center.count})` : center.name}
        onClick={center.run}
      >
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={bottom[center.kind]} />
        </svg>
        {center.count && center.count > 1 ? <span>{center.count}</span> : null}
      </button>
    </div>
  );
}
