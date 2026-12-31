/**
 * RailPitch - pitch appearance panel in the editor side rail (300 px).
 *
 * Reuses PitchPanel for board types (one button per data-board-id), surfaces,
 * line and colour settings, plus the quarter turn via onRotatePitch.
 * The grid toggle is wired straight to useUIStore (toggleGrid, gridVisible).
 */

import { PitchPanel, useTranslation, type PitchPanelProps } from '@tmc/ui';
import { useUIStore } from '../../store/useUIStore';

export function RailPitch(props: PitchPanelProps & { onRotatePitch: () => void }) {
  const { t } = useTranslation();
  const gridVisible = useUIStore((s) => s.gridVisible);
  const toggleGrid = useUIStore((s) => s.toggleGrid);

  return (
    <div
      data-testid="rail-pitch-panel"
      className="w-full shrink-0 bg-surface text-text [&_button]:min-h-11 [&_input]:min-h-11"
    >
      <div className="border-b border-border p-3">
        <button
          type="button"
          data-testid="rail-pitch-grid"
          aria-pressed={gridVisible}
          aria-label={t('settings.showGrid')}
          data-tip={t('settings.showGrid')} data-tip-keys="toggle-grid"
          onClick={toggleGrid}
          className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            gridVisible ? 'bg-accent text-[#062016] hover:bg-accent/90' : 'bg-surface2 text-text hover:bg-surface2/80'
          }`}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
          </svg>
          {t('settings.showGrid')}
        </button>
      </div>
      <PitchPanel {...props} />
    </div>
  );
}
