/** The one panel on the right of the pitch while a plan or an exercise bar is open. */
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton } from '@tmc/ui';

export function SidePanel({ host, title, keys, onClose, children }: {
  host: HTMLElement;
  title: string;
  /** The shortcut, shown to mouse and keyboard users. */
  keys?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return createPortal(
    <aside aria-label={title} data-testid="coaching-panel"
      className="my-2 mr-2 flex min-h-0 w-[360px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface text-text [@media(pointer:fine)]:w-[400px]">
      <div className="flex min-h-14 shrink-0 items-center gap-2 pl-4 pr-2 pt-2">
        <h2 className="min-w-0 truncate text-lg font-extrabold">{title}</h2>
        {keys && <kbd className="hidden rounded-md bg-surface2 px-1.5 py-0.5 text-xs font-semibold text-muted [@media(pointer:fine)]:inline">{keys}</kbd>}
        <CloseButton className="ml-auto" onClick={onClose} />
      </div>
      {children}
    </aside>,
    host,
  );
}
