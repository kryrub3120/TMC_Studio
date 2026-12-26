/** What the coach sees on the board: a small button, and a strip of switches in the bottom bar's place. */

import { UndoRedo } from './UndoRedo';
import { CloseButton, useTranslation } from '@tmc/ui';
import { useUIStore, type LayerType } from '../../store/useUIStore';
import './squadStrip.css';

const EYE = 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0';
const EYE_OFF = 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22';

function Eye({ off }: { off: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={off ? EYE_OFF : EYE} /></svg>
  );
}

/** Opens the strip; says so when something is hidden, so a missing player is no puzzle. */
export function ViewButton({ dark = false }: { dark?: boolean }) {
  const { t } = useTranslation();
  const open = useUIStore((s) => s.bottomStrip === 'view');
  const hidden = useUIStore((s) => Object.values(s.layerVisibility).includes(false));
  const tone = hidden ? (dark ? 'text-amber-300' : 'text-amber-600') : dark ? '' : 'text-text/80 hover:text-text';
  return (
    <button type="button" data-testid="view-button" aria-expanded={open} data-hidden={hidden || undefined}
      className={dark ? `coach-tile ${tone}` : `inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors hover:bg-surface2 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 ${tone}`}
      onClick={() => useUIStore.getState().setBottomStrip(open ? null : 'view')}>
      <Eye off={hidden} />
      <span>{t(hidden ? 'viewStrip.hidden' : 'viewStrip.button')}</span>
    </button>
  );
}

/** `history` where the strip takes the place of the bar with undo and redo. */
export function ViewStrip({ history = false }: { history?: boolean }) {
  const { t } = useTranslation();
  const layers = useUIStore((s) => s.layerVisibility);
  const ui = useUIStore.getState();
  const keys = Object.keys(layers) as LayerType[];
  const close = () => ui.setBottomStrip(null);
  return (
    <div className="squad-strip view-strip" data-testid="view-strip" data-touch-layer=""
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') close();
      }}>
      <section aria-label={t('viewStrip.title')}>
        <div className="strip-scroll" role="group" aria-label={t('viewStrip.title')}>
          {keys.map((key) => (
            <button key={key} type="button" className="view-toggle" data-testid={`view-${key}`}
              aria-pressed={layers[key]} onClick={() => ui.toggleLayerVisibility(key)}>
              <Eye off={!layers[key]} />
              {t(`inspector.layerNames.${key}`)}
            </button>
          ))}
        </div>
        <button type="button" className="strip-soft" data-testid="view-show-all" disabled={keys.every((key) => layers[key])}
          onClick={() => keys.forEach((key) => ui.setLayerVisibility(key, true))}>{t('viewStrip.showAll')}</button>
        {history && <UndoRedo className="strip-icon" />}
        <CloseButton data-testid="view-close" aria-label={t('viewStrip.close')} onClick={close} />
      </section>
    </div>
  );
}
