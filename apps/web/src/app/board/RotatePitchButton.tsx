import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';

/** Turns the pitch with everything on it by a quarter, from the bottom bar. */
export function RotatePitchButton() {
  const { t } = useTranslation();
  return (
    <button type="button" data-testid="rotate-pitch" aria-label={t('pitchPanel.quarterTurn')} data-tip={t('pitchPanel.quarterTurn')}
      onClick={() => useBoardStore.getState().rotatePitch()}
      className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface2 hover:text-text [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11">
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="11" width="12" height="9" rx="1.5" /><path d="M8 6h6a6 6 0 0 1 6 6v2m0 0l-3-3m3 3l3-3" />
      </svg>
    </button>
  );
}
