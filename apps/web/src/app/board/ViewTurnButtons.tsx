/** Phone and tablet: turn the pitch on screen, and hold it like the rotation lock of a phone. */
import { useTranslation } from '@tmc/ui';
import { useUIStore } from '../../store/useUIStore';
import { usePortraitView, useViewTurnStore } from '../../store/useViewTurnStore';
import './viewTurn.css';

export function ViewTurnButtons({ inShow = false }: { inShow?: boolean }) {
  const { t } = useTranslation();
  const portrait = usePortraitView();
  const locked = useViewTurnStore((s) => s.locked);
  // Focus keeps its own buttons in that corner.
  const focus = useUIStore((s) => s.focusMode);
  const { rotate, toggleLock } = useViewTurnStore.getState();
  // A computer shows the pitch as the project has it.
  if (portrait === null) return null;
  return (
    <div className={focus && !inShow ? 'view-turn below-focus' : 'view-turn'} data-touch-layer="" data-testid={inShow ? 'show-view-turn' : 'view-turn'}
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <button type="button" data-testid="view-turn-rotate" aria-label={t('viewTurn.rotate')} onClick={rotate}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5" />
        </svg>
      </button>
      <button type="button" data-testid="view-turn-lock" aria-pressed={locked} aria-label={t(locked ? 'viewTurn.unlock' : 'viewTurn.lock')} onClick={toggleLock}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d={locked ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.5-2'} />
        </svg>
      </button>
    </div>
  );
}
