/** In Focus: the tool that will draw next, and a way to put it down without drawing. */

import { useTranslation } from '@tmc/ui';
import { useUIStore } from '../../store/useUIStore';
import './workbench.css';

const LABELS: Record<string, string> = {
  'arrow-pass': 'contextMenu.arrow.pass',
  'arrow-run': 'contextMenu.arrow.run',
  'arrow-shoot': 'contextMenu.arrow.shoot',
  'arrow-dribble': 'contextMenu.arrow.dribble',
  zone: 'workbench.zones.rect',
  'zone-ellipse': 'workbench.zones.ellipse',
  'zone-polygon': 'workbench.zones.polygon',
  drawing: 'workbench.pen',
  highlighter: 'workbench.marker',
};

export function ToolInHand({ tool }: { tool: string }) {
  const { t } = useTranslation();
  return (
    <div className="coach-pill coach-tool" data-testid="tool-in-hand">
      <span role="status">{t(LABELS[tool] ?? 'workbench.draw')}</span>
      <button type="button" aria-label={t('workbench.putDown')} title={`${t('workbench.putDown')} (Esc)`}
        onClick={() => useUIStore.getState().setActiveTool(null)}>×</button>
    </div>
  );
}
