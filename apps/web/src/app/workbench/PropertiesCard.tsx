/** What is selected on the pitch, on the side where it does not cover it. Closed, it is one small button. */

import type { ComponentProps } from 'react';
import { PropsTab, useTranslation } from '@tmc/ui';
import { WorkIcon } from './icons';

interface PropertiesCardProps extends ComponentProps<typeof PropsTab> {
  side: 'left' | 'right';
  isOpen: boolean;
  onToggle: () => void;
}

export function PropertiesCard({ side, isOpen, onToggle, ...props }: PropertiesCardProps) {
  const { t } = useTranslation();
  if (props.selectedCount === 0) return null;
  const place = side === 'left' ? 'left-4' : 'right-4';
  if (!isOpen) {
    return (
      <button type="button" className={`work-pill ${place}`} data-testid="properties-open" onClick={onToggle}
        aria-label={t('inspector.openInspectorPanelAria')}>
        <WorkIcon name="sliders" size={18} />
        {t('inspector.props')}
      </button>
    );
  }
  return (
    <aside className={`work-card ${place}`} data-tour="inspector" data-testid="properties" aria-label={t('inspector.props')}>
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border pl-4 pr-1">
        <h2 className="text-sm font-semibold text-text">{t('inspector.props')}</h2>
        <button type="button" className="work-icon text-xl" data-testid="properties-close" onClick={onToggle}
          title={t('inspector.closeInspector')} aria-label={t('inspector.closeInspectorAria')}>×</button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain"><PropsTab {...props} /></div>
    </aside>
  );
}
