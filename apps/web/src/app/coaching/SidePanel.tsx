/** The one panel on the right of the pitch while a plan or an exercise bar is open. */
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton, useTranslation } from '@tmc/ui';

export function SidePanel({ host, layout, title, keys, onClose, children }: {
  host: HTMLElement;
  layout: 'wide' | 'portrait' | 'phone';
  title: string;
  /** The shortcut, shown to mouse and keyboard users. */
  keys?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const place = {
    wide: 'my-2 mr-2 w-[360px] shrink-0 rounded-3xl border [@media(pointer:fine)]:w-[400px]',
    portrait: 'mx-2 mb-2 h-[460px] shrink-0 rounded-3xl border',
    phone: 'fixed inset-0 z-[220] pb-[env(safe-area-inset-bottom)]',
  }[layout];
  return createPortal(
    <aside aria-label={title} data-testid="coaching-panel"
      className={`flex min-h-0 flex-col overflow-hidden border-border bg-surface text-text ${place}`}>
      <div className="flex min-h-14 shrink-0 items-center gap-2 pl-4 pr-2 pt-2">
        <h2 className="min-w-0 truncate text-lg font-extrabold">{title}</h2>
        {keys && <kbd className="hidden rounded-md bg-surface2 px-1.5 py-0.5 text-xs font-semibold text-muted [@media(pointer:fine)]:inline">{keys}</kbd>}
        <CloseButton className="ml-auto" back={layout === 'phone' ? t('boardRail.session') : undefined} onClick={onClose} />
      </div>
      {children}
    </aside>,
    host,
  );
}
