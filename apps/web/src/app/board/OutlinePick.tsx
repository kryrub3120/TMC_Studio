/**
 * A shape between players, or the caption, clicked on the pitch: Delete removes
 * it, and so does the button beside the click.
 */

import { useEffect, useRef } from 'react';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useEffectPanel } from './effectPanel';

export function OutlinePick() {
  const { t } = useTranslation();
  const picked = useEffectPanel((s) => s.picked);
  const pick = useEffectPanel((s) => s.pick);
  const index = useBoardStore((s) => s.currentStepIndex);
  const button = useRef<HTMLButtonElement>(null);

  const remove = () => {
    const { document, currentStepIndex, setStepOutline, setStepOutlines } = useBoardStore.getState();
    const shape = useEffectPanel.getState().picked?.shape;
    if (shape === 'caption') useBoardStore.getState().renameStep(currentStepIndex, '');
    else if (shape === 'team') setStepOutline([]);
    else if (shape !== undefined) setStepOutlines((document.steps[currentStepIndex]?.outlines ?? []).filter((_, i) => i !== shape));
    pick(null);
  };

  useEffect(() => () => pick(null), [index, pick]);
  useEffect(() => {
    if (!picked) return;
    // Ahead of the board's shortcuts, so that Delete removes the shape and nothing else.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') pick(null);
      else remove();
    };
    const onDown = (e: PointerEvent) => {
      if (!button.current?.contains(e.target as Node)) pick(null);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onDown, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picked]);

  if (!picked) return null;
  return (
    <button ref={button} type="button" className="coach-pill coach-outline-remove" data-testid="outline-picked-remove" data-touch-layer=""
      style={{ left: Math.min(picked.x, window.innerWidth - 180), top: Math.max(8, picked.y - 56) }}
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={remove}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15" />
      </svg>
      {t(picked.shape === 'caption' ? 'effects.removeCaption' : 'effects.removeOutline')}
    </button>
  );
}
