/**
 * One tooltip for every button of the editor. A button only declares
 * `data-tip="Name"` and/or `data-tip-keys="shortcut-id other-id"`.
 * Mouse and keyboard only: a finger gets no tooltip.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { KeyCaps } from './KeyCaps.js';

export interface TipShortcut {
  name: string;
  keys: string;
}

export interface TooltipsProps {
  /** Current key of a shortcut, with the user's own overrides applied. */
  resolve: (id: string) => TipShortcut | null;
}

const DELAY = 350;
/** After a tooltip closes, the next one within this time opens at once. */
const WARM = 300;

export const Tooltips: React.FC<TooltipsProps> = ({ resolve }) => {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let current: Element | null = null;
    let shown = false;
    let closedAt = -WARM;

    const close = () => {
      clearTimeout(timer);
      current = null;
      if (!shown) return;
      shown = false;
      closedAt = performance.now();
      setTarget(null);
    };
    const open = (element: HTMLElement) => {
      clearTimeout(timer);
      current = element;
      const show = () => {
        if (!element.isConnected) return;
        shown = true;
        setTarget(element);
      };
      if (shown || performance.now() - closedAt < WARM) show();
      else timer = setTimeout(show, DELAY);
    };
    const find = (node: EventTarget | null) =>
      node instanceof Element ? node.closest<HTMLElement>('[data-tip], [data-tip-keys]') : null;

    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const element = find(event.target);
      if (element === current) return;
      if (element) open(element);
      else close();
    };
    const focus = (event: FocusEvent) => {
      const element = find(event.target);
      if (element && (event.target as Element).matches(':focus-visible')) open(element);
    };
    const press = () => {
      // Keep `current`, so the button just clicked does not open its tooltip again.
      const element = current;
      close();
      closedAt = -WARM;
      current = element;
    };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    const leave = (event: PointerEvent) => { if (!event.relatedTarget) close(); };

    document.addEventListener('pointerover', over);
    document.addEventListener('pointerout', leave);
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', close);
    window.addEventListener('keydown', key, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', close);
      window.removeEventListener('keydown', key, true);
    };
  }, []);

  // Under the button, or above it when there is no room; beside it on the left rail.
  useLayoutEffect(() => {
    const tip = box.current;
    if (!target || !tip) return;
    const at = target.getBoundingClientRect();
    const { width, height } = tip.getBoundingClientRect();
    const beside = !!target.closest('[data-testid="board-rail"]');
    let left = beside ? at.right + 8 : at.left + at.width / 2 - width / 2;
    let top = beside ? at.top + at.height / 2 - height / 2 : at.bottom + 8;
    if (!beside && top + height > window.innerHeight - 4) top = at.top - height - 8;
    left = Math.max(4, Math.min(left, window.innerWidth - width - 4));
    top = Math.max(4, Math.min(top, window.innerHeight - height - 4));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.visibility = 'visible';
  });

  if (!target) return null;
  const name = target.getAttribute('data-tip');
  const shortcuts = (target.getAttribute('data-tip-keys') ?? '')
    .split(' ')
    .map((id) => (id ? resolve(id) : null))
    .filter((item): item is TipShortcut => item !== null);
  if (!name && shortcuts.length === 0) return null;
  const single = shortcuts.length === 1 ? shortcuts[0] : null;

  return (
    <div ref={box} role="tooltip" data-testid="tooltip"
      className="pointer-events-none fixed z-[1000] max-w-[280px] rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text shadow-lg"
      style={{ left: 0, top: 0, visibility: 'hidden' }}>
      {shortcuts.length > 1 ? (
        <div className="flex flex-col gap-1">
          {shortcuts.map((item) => (
            <div key={item.name} className="flex items-center justify-between gap-4">
              <span>{item.name}</span>
              <KeyCaps shortcut={item.keys} />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span>{name ?? single?.name}</span>
          {single && <KeyCaps shortcut={single.keys} />}
        </div>
      )}
    </div>
  );
};
