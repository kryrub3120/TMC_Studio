/** The drawing seen flat, as it is edited, or in 2.5D as the players will see it. */

import { useTranslation } from '@tmc/ui';
import { hasCoarsePointer } from './tutorialVisibility';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import './viewSwitch.css';

export function ViewSwitch({ className = '', flatPreview = false, onTilt }: {
  className?: string;
  flatPreview?: boolean;
  onTilt?: () => void;
}) {
  const { t } = useTranslation();
  const isShowOpen = usePlaybackStore((s) => s.isShowOpen);
  // The show has its own switch.
  // On a touch screen the show lies between the bars, so the switch in the header stays.
  if (isShowOpen && className && !hasCoarsePointer()) return null;
  const openShow = () => {
    if (isShowOpen) {
      if (flatPreview) onTilt?.();
      return;
    }
    useUIStore.getState().pause();
    usePlaybackStore.getState().setShowOpen(true);
  };
  return (
    <div className={`view-switch ${className}`} role="group" aria-label={t('viewSwitch.label')} data-testid="view-switch"
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <button type="button" data-testid="view-flat" aria-pressed={!isShowOpen} data-tip={t('viewSwitch.flatHint')}
        onClick={() => usePlaybackStore.getState().setShowOpen(false)}>2D</button>
      <button type="button" data-testid="view-tilted" aria-pressed={isShowOpen && !flatPreview} data-tip={t('viewSwitch.tiltedHint')}
        onClick={openShow}>
        <span data-testid={className === 'in-header' && !hasCoarsePointer() ? 'open-show' : undefined}>
          {t('viewSwitch.tilted')}
        </span>
      </button>
    </div>
  );
}
