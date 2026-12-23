/** All shortcuts as one horizontal strip, in place of the bottom bar. */
import React, { useState } from 'react';
import { KeyCaps } from './KeyCaps.js';
import { useTranslation } from './i18n.js';

export interface ShortcutStripItem {
  id: string;
  label: string;
  /** Key strings, or a plain gesture such as "Right click". */
  keys: string[];
  gesture?: string;
}

export interface ShortcutStripGroup {
  id: string;
  items: ShortcutStripItem[];
}

export interface ShortcutsStripProps {
  groups: ShortcutStripGroup[];
  onClose: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const ShortcutsStrip: React.FC<ShortcutsStripProps> = ({ groups, onClose, onUndo, onRedo, canUndo, canRedo }) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState(groups[0]?.id);
  const group = groups.find((entry) => entry.id === tab) ?? groups[0];
  const button = 'h-11 min-w-11 shrink-0 rounded-xl px-3 text-xs font-semibold';

  return (
    <section data-testid="shortcuts-strip" aria-label={t('shortcutStrip.label')}
      className="flex w-full items-center gap-1.5 rounded-2xl border border-border bg-surface px-2 py-1.5 text-text shadow-lg">
      <button type="button" className={`${button} hover:bg-surface2 disabled:opacity-40`} disabled={!canUndo}
        aria-label={t('smartBottom.undo')} data-tip-keys="undo" onClick={onUndo}>↶</button>
      <button type="button" className={`${button} hover:bg-surface2 disabled:opacity-40`} disabled={!canRedo}
        aria-label={t('smartBottom.redo')} data-tip-keys="redo" onClick={onRedo}>↷</button>
      <div role="tablist" aria-label={t('shortcutStrip.title')} className="flex shrink-0 gap-1">
        {groups.map((entry) => (
          <button type="button" role="tab" key={entry.id} aria-selected={entry.id === group?.id}
            className={`${button} ${entry.id === group?.id ? 'bg-accent text-[#062016]' : 'hover:bg-surface2'}`}
            onClick={() => setTab(entry.id)}>
            {t(`shortcutStrip.tabs.${entry.id}`)}
          </button>
        ))}
      </div>
      {/* A plain mouse wheel scrolls the row sideways. */}
      <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto" tabIndex={0}
        onWheel={(event) => { if (!event.deltaX) event.currentTarget.scrollLeft += event.deltaY; }}>
        {group?.items.map((item) => (
          <li key={item.id} className="flex shrink-0 flex-col items-center gap-1 rounded-xl bg-surface2 px-3 py-1.5">
            <span className="flex h-5 items-center gap-1.5">
              {item.keys.map((key) => <KeyCaps key={key} shortcut={key} />)}
              {item.gesture && <span className="text-[11px] font-bold">{item.gesture}</span>}
            </span>
            <span className="whitespace-nowrap text-[11px] font-medium text-muted">{item.label}</span>
          </li>
        ))}
      </ul>
      <button type="button" className={`${button} text-lg hover:bg-surface2`} aria-label={t('shortcutStrip.close')}
        data-testid="shortcuts-close" onClick={onClose}>×</button>
    </section>
  );
};
