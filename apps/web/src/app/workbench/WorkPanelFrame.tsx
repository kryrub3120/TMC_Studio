/** A panel beside the pitch: its name, a wider version where that helps, and a way to close it. */

import type { ReactNode } from 'react';
import { useTranslation } from '@tmc/ui';

interface WorkPanelFrameProps {
  title: string;
  onClose: () => void;
  isWide?: boolean;
  onToggleWide?: () => void;
  testId: string;
  children: ReactNode;
}

export function WorkPanelFrame({ title, onClose, isWide = false, onToggleWide, testId, children }: WorkPanelFrameProps) {
  const { t } = useTranslation();
  const resize = t(isWide ? 'workbench.narrow' : 'workbench.widen');
  return (
    <section className="work-panel" data-wide={isWide} data-testid={testId} aria-label={title}>
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-border pl-4 pr-2">
        <h2 className="min-w-0 flex-1 truncate text-base font-semibold text-text">{title}</h2>
        {onToggleWide && (
          <button type="button" className="work-icon" data-testid="panel-widen" aria-pressed={isWide} title={resize} aria-label={resize}
            onClick={onToggleWide}>{isWide ? '⤡' : '⤢'}</button>
        )}
        <button type="button" className="work-icon text-xl" data-testid="panel-close" title={t('common.close')} aria-label={t('common.close')}
          onClick={onClose}>×</button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  );
}
