/** What else can be done with the steps: duplicate, loop, time and speed, behind one button of the bar. */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { StepDuration, useTranslation, useLayer } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import { hasCoarsePointer } from './tutorialVisibility';
import { confirmClearStep } from './clearStep';

export function StepOptions({ dismissTools }: { dismissTools: () => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  useLayer(open, () => setOpen(false), { escape: true });
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const isLooping = useUIStore((s) => s.isLooping);
  const duration = useUIStore((s) => s.stepDuration);
  // On a tablet what "Directing" of Focus did lives here too.
  const follow = useBoardStore((s) => !!s.document.playerOrientationSettings?.followBall);
  const speed = usePlaybackStore((s) => s.speed);
  const empty = useBoardStore((s) => s.elements.length === 0);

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
      const target = event.target as Element;
      // The panel of the step time is a part of this one.
      if (panel.current?.contains(target) || button.current?.contains(target) ||
        target.closest?.('[data-testid="step-duration-panel"]')) return;
      setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', outside, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const row = 'min-h-9 rounded-lg bg-surface2 px-3 text-left font-semibold hover:bg-border aria-pressed:bg-accent aria-pressed:text-[#062016] [@media(pointer:coarse)]:min-h-11';

  return (
    <>
      <button ref={button} type="button" data-testid="step-options" aria-expanded={open} aria-haspopup="dialog"
        aria-pressed={isLooping || speed !== 1} aria-label={t('motionBar.options')} data-tip={t('motionBar.options')}
        onClick={() => { dismissTools(); setOpen(!open); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {open && createPortal(
        <div ref={panel} role="dialog" aria-label={t('motionBar.options')} data-testid="step-options-panel" data-touch-layer=""
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key !== 'Escape') return;
            setOpen(false);
            button.current?.focus();
          }}
          className="fixed z-palette flex w-[220px] flex-col gap-1.5 rounded-xl border border-border bg-surface p-2 text-xs text-text shadow-xl">
          <button type="button" className={row} data-testid="step-duplicate"
            onClick={() => {
              useUIStore.getState().pause();
              useBoardStore.getState().duplicateStep(useBoardStore.getState().currentStepIndex);
              setOpen(false);
            }}>
            {t('bottomSteps.duplicate')}
          </button>
          <button type="button" className={row} data-testid="step-loop" aria-pressed={isLooping}
            onClick={() => useUIStore.getState().toggleLoop()}>
            {t('bottomSteps.loop')}
          </button>
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-muted">{t('bottomSteps.duration')}</span>
            <StepDuration value={duration} onChange={(seconds) => useUIStore.getState().setStepDuration(seconds)} />
          </div>
          <button type="button" className={`${row} tabular-nums`} data-testid="playback-speed"
            onClick={() => usePlaybackStore.getState().nextSpeed()}>
            {t('bottomSteps.speed', { speed })}
          </button>
          <button type="button" className={`${row} disabled:opacity-40`} data-testid="step-clear" disabled={empty}
            onClick={() => { setOpen(false); confirmClearStep(t); }}>
            {t('motionBar.clearStep')}
          </button>
          {hasCoarsePointer() && (
            <button type="button" className={row} data-testid="motion-follow" aria-pressed={follow}
              onClick={() => useBoardStore.getState().updatePlayerOrientationSettings({ followBall: !follow })}>
              {t('focusSettings.follow')}
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
