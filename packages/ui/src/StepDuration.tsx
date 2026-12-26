/** Time of a step: ready values and a slider, in a small panel above the bar. */

import { useLayer } from './backStack.js';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from './i18n.js';

/** The show then gives every run the time it needs to look natural. */
const AUTO = 0.8;
const PRESETS = [0.6, AUTO, 1, 1.5, 2, 3, 4];
const MIN = 0.5;
const MAX = 4;

export interface StepDurationProps {
  value: number;
  onChange?: (seconds: number) => void;
  className?: string;
}

export const StepDuration: React.FC<StepDurationProps> = ({ value, onChange, className = '' }) => {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);
  useLayer(open, () => setOpen(false));
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const name = (seconds: number) => (seconds === AUTO ? t('bottomSteps.auto')
    : t('bottomSteps.seconds', { value: seconds.toLocaleString(language, { maximumFractionDigits: 1 }) }));

  // The bar clips what sticks out of it, so the panel lives outside.
  useLayoutEffect(() => {
    if (!open || !panel.current || !button.current) return;
    const at = button.current.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = panel.current;
    panel.current.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, at.left + at.width / 2 - width / 2))}px`;
    panel.current.style.top = `${Math.max(8, at.top - height - 8)}px`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  return (
    <>
      <button ref={button} type="button" data-testid="step-duration" aria-expanded={open} aria-haspopup="dialog"
        aria-label={`${t('bottomSteps.duration')}: ${name(value)}`} title={t('bottomSteps.duration')} onClick={() => setOpen(!open)}
        className={`whitespace-nowrap rounded-md border border-border bg-surface px-1.5 py-1 text-[11px] tabular-nums text-muted transition-colors hover:text-text [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-2.5 ${className}`}>
        {name(value)}
      </button>
      {open && createPortal(
        <div ref={panel} role="dialog" aria-label={t('bottomSteps.duration')} data-testid="step-duration-panel"
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key !== 'Escape') return;
            setOpen(false);
            button.current?.focus();
          }}
          className="fixed z-palette w-[300px] max-w-[calc(100vw-16px)] rounded-xl border border-border bg-surface p-3 text-xs text-text shadow-xl">
          <div className="mb-2 font-semibold">{t('bottomSteps.duration')}</div>
          <div className="grid grid-cols-4 gap-1.5">
            {PRESETS.map((seconds) => (
              <button key={seconds} type="button" aria-pressed={value === seconds} onClick={() => onChange?.(seconds)}
                title={seconds === AUTO ? t('bottomSteps.autoHint') : undefined}
                className="h-8 rounded-lg bg-surface2 tabular-nums hover:bg-border aria-pressed:bg-accent aria-pressed:font-semibold aria-pressed:text-[#062016] [@media(pointer:coarse)]:h-11">
                {name(seconds)}
              </button>
            ))}
          </div>
          <label className="mt-3 flex items-center gap-3">
            <span className="whitespace-nowrap text-muted">{t('bottomSteps.ownTime')}</span>
            <input type="range" min={MIN} max={MAX} step={0.1} value={value} data-testid="step-duration-range"
              onChange={(event) => onChange?.(event.currentTarget.valueAsNumber)}
              className="h-8 min-w-0 flex-1 accent-accent [@media(pointer:coarse)]:h-11" />
            <output className="w-10 text-right tabular-nums">{name(value)}</output>
          </label>
        </div>,
        document.body,
      )}
    </>
  );
};
