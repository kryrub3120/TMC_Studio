/** The drawing seen flat, as it is edited, or in 2.5D as the players will see it. */

import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import './viewSwitch.css';

export function ViewSwitch({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const isShowOpen = usePlaybackStore((s) => s.isShowOpen);
  // The show has its own switch.
  if (isShowOpen && className) return null;
  const openShow = () => {
    useUIStore.getState().pause();
    useBoardStore.getState().clearSelection();
    usePlaybackStore.getState().setShowOpen(true);
  };
  return (
    <div className={`view-switch ${className}`} role="group" aria-label={t('viewSwitch.label')} data-testid="view-switch"
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <button type="button" data-testid="view-flat" aria-pressed={!isShowOpen} title={t('viewSwitch.flatHint')}
        onClick={() => usePlaybackStore.getState().setShowOpen(false)}>2D</button>
      <button type="button" data-testid="view-tilted" aria-pressed={isShowOpen} title={t('viewSwitch.tiltedHint')}
        onClick={openShow}>{t('viewSwitch.tilted')}</button>
    </div>
  );
}
