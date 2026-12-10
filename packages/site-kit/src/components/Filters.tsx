import { useId, useRef, type FormEvent, type ReactNode } from 'react';
import { SiteIcon } from './SiteIcon';

const chipClass = 'inline-flex min-h-10 items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm font-semibold text-text';

type FilterChipProps =
  | { label: string; selected: boolean; onToggle: () => void }
  | { label: string; removeLabel: string; onRemove: () => void };

export function FilterChip(props: FilterChipProps) {
  if ('onRemove' in props) {
    return (
      <button type="button" className={`${chipClass} bg-surface2 hover:bg-surface`} aria-label={props.removeLabel} onClick={props.onRemove}>
        {props.label}<SiteIcon name="close" />
      </button>
    );
  }
  return (
    <button type="button" aria-pressed={props.selected} onClick={props.onToggle}
      className={`${chipClass} bg-surface hover:bg-surface2 aria-pressed:border-accent-text aria-pressed:bg-[var(--site-accent-soft)]`}>
      {props.label}
    </button>
  );
}

interface FilterSheetProps {
  title: string;
  triggerLabel: string;
  closeLabel: string;
  clearLabel: string;
  applyLabel: string;
  children: ReactNode;
  onOpen?: () => void;
  onClear: () => void;
  onApply: () => void;
}

export function FilterSheet({ title, triggerLabel, closeLabel, clearLabel, applyLabel, children, onOpen, onClear, onApply }: FilterSheetProps) {
  const titleId = useId();
  const dialogId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  function open() {
    onOpen?.();
    dialog.current?.showModal();
  }

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply();
    dialog.current?.close();
  }

  return (
    <>
      <button type="button" className="kit-button kit-button-outline" onClick={open} aria-haspopup="dialog" aria-controls={dialogId}>
        <SiteIcon name="filter" />{triggerLabel}
      </button>
      <dialog ref={dialog} id={dialogId} aria-labelledby={titleId} className="kit-filter-sheet bg-surface p-0 text-text">
        <form onSubmit={apply} className="flex max-h-[inherit] flex-col">
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border p-4">
            <h2 id={titleId} className="text-xl font-bold">{title}</h2>
            <button type="button" className="kit-icon-button" aria-label={closeLabel} onClick={() => dialog.current?.close()}>
              <SiteIcon name="close" />
            </button>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-4">{children}</div>
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" className="kit-button kit-button-outline" onClick={onClear}>{clearLabel}</button>
            <button type="submit" className="kit-button kit-button-brand">{applyLabel}</button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
