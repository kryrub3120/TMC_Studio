/**
 * The top of an upright phone: one row with the menu, the name of the board with
 * its save state, Save and Share. Wider screens keep TopBar.
 */

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from './i18n.js';
import { useLayer } from './backStack.js';
import { CloseButton } from './CloseButton.js';
import { ExportMenu, type ExportFormat, type PlanType } from './TopBar.js';

export interface PhoneMenuItem {
  id: string;
  label: string;
  /** With `href`, gets the click and may keep the editor open by preventing it. */
  onClick?: (event: React.MouseEvent) => void;
  /** A link out of the editor, in place of an action. */
  href?: string;
  /** Marked for those without Pro. */
  pro?: boolean;
  /** The two big buttons on top, the grid of places, or the rows under it. */
  group?: 'main' | 'grid';
}

export interface PhoneTopBarProps {
  projectName: string;
  saveState: 'saved' | 'saving' | 'unsaved' | 'offline';
  plan: PlanType;
  menu: PhoneMenuItem[];
  onRename?: (name: string) => void;
  onExport?: (format: ExportFormat) => void;
  onShare?: () => void;
  /** Opens the save window; without it "Save" is the export menu. */
  onSaveImage?: () => void;
  /** A board drawn for a plan: the way back takes the place of the menu. */
  back?: { label: string; onClick: () => void };
}

const STATE_TEXT = { saved: 'topbar.saved', saving: 'topbar.saving', unsaved: 'topbar.unsaved', offline: 'topbar.offline' };
const STATE_TONE = { saved: 'text-accent', saving: 'text-blue-400', unsaved: 'text-orange-500', offline: 'text-red-400' };
const ITEM = 'flex min-h-12 w-full items-center gap-2 rounded-lg px-4 text-left text-[15px] font-medium text-text hover:bg-surface2 active:bg-surface2';
const MAIN = 'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-3 text-center text-[15px] font-bold leading-5';
const TILE = 'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-surface2 px-1 text-center text-[13px] font-semibold leading-4 text-text';
const LANGUAGES = ['pl', 'en', 'es'] as const;

export const PhoneTopBar: React.FC<PhoneTopBarProps> = ({ projectName, saveState, plan, menu, onRename, onExport, onShare, onSaveImage, back }) => {
  const { t, language, setLanguage } = useTranslation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const editing = draft !== null;
  useEffect(() => { if (editing) input.current?.select(); }, [editing]);
  // Back and Escape close the menu.
  useLayer(open, () => setOpen(false), { escape: true });
  const save = () => {
    const name = draft?.trim();
    if (name && name !== projectName) onRename?.(name);
    setDraft(null);
  };

  const entry = (item: PhoneMenuItem, className: string) => {
    const inside = <>
      {item.label}
      {item.pro && <span data-testid="phone-menu-pro" className="rounded-full bg-accent px-1.5 text-[11px] font-bold leading-4 text-[#062016]">Pro</span>}
    </>;
    return item.href ? (
      <a key={item.id} href={item.href} data-testid={`phone-menu-${item.id}`} className={className}
        onClick={(event) => { item.onClick?.(event); if (event.defaultPrevented) setOpen(false); }}>{inside}</a>
    ) : (
      <button key={item.id} type="button" data-testid={`phone-menu-${item.id}`} className={className}
        onClick={(event) => { setOpen(false); item.onClick?.(event); }}>{inside}</button>
    );
  };

  return (
    <header data-testid="phone-top-bar" className="relative z-topbar flex h-14 shrink-0 items-center gap-1.5 border-b border-border bg-surface px-1.5">
      {back ? (
        <button type="button" data-testid="phone-back-to-plan" onClick={back.onClick}
          className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-bold text-[#062016]">
          <span aria-hidden="true">←</span>{back.label}
        </button>
      ) : (
        <button type="button" data-testid="phone-menu" aria-label={t('phoneBar.menu')} aria-expanded={open}
        onClick={() => setOpen(!open)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text hover:bg-surface2">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      )}
      <div className="min-w-0 flex-1">
        {editing ? (
          <input ref={input} value={draft} aria-label={t('topbar.projectName')} autoFocus
            onChange={(e) => setDraft(e.target.value)} onBlur={save}
            onKeyDown={(e) => { if (e.key === 'Enter') save(); else if (e.key === 'Escape') setDraft(null); }}
            className="h-11 w-full rounded border border-accent bg-surface2 px-2 text-base text-text outline-none" />
        ) : (
          <button type="button" data-testid="project-name" onClick={() => setDraft(projectName)} className="block h-11 w-full min-w-0 text-left">
            <span className="block truncate text-sm font-semibold leading-5 text-text">{projectName}</span>
            <span data-testid="save-status" data-status={saveState} className={`block truncate text-[11px] leading-4 ${STATE_TONE[saveState]}`}>
              {t(STATE_TEXT[saveState])}
            </span>
          </button>
        )}
      </div>
      {open && <CloseButton data-testid="phone-menu-close" onClick={() => setOpen(false)} />}
      {!open && !back && (onSaveImage ? (
        <button type="button" data-testid="phone-save" aria-label={t('topSave.full')} onClick={onSaveImage}
          className="h-11 shrink-0 rounded-xl bg-surface2 px-3 text-sm font-semibold text-text">{t('phoneBar.save')}</button>
      ) : (
        <ExportMenu onExport={onExport} plan={plan} trigger={(expanded, toggle) => (
          <button type="button" data-testid="phone-save" aria-expanded={expanded} onClick={toggle}
            className="h-11 shrink-0 rounded-xl bg-surface2 px-3 text-sm font-semibold text-text">{t('phoneBar.save')}</button>
        )} />
      ))}
      {!open && !back && onShare && (
        <button type="button" data-testid="topbar-share" onClick={onShare}
          className="h-11 shrink-0 rounded-xl bg-accent px-3 text-sm font-semibold text-[#062016]">{t('sharePost.button')}</button>
      )}
      {open && (
        <>
          <div className="fixed inset-x-0 bottom-0 top-14 z-40 bg-black/40" onClick={() => setOpen(false)} />
          <nav data-testid="phone-menu-panel" aria-label={t('phoneBar.menu')}
            className="absolute inset-x-0 top-full z-50 flex max-h-[calc(100dvh-3.5rem)] flex-col gap-2 overflow-y-auto overscroll-contain border-b border-border bg-surface p-2 shadow-xl">
            <div className="flex items-center justify-end gap-1" role="group" aria-label={t('phoneBar.language')}>
              {LANGUAGES.map((code) => (
                <button key={code} type="button" data-testid={`phone-language-${code}`} aria-pressed={language === code} onClick={() => setLanguage(code)}
                  className={`h-11 min-w-11 rounded-xl px-3 text-sm font-bold uppercase ${language === code ? 'bg-accent text-[#062016]' : 'bg-surface2 text-text'}`}>{code}</button>
              ))}
            </div>
            {/* Lying down there are two columns: what is made, and where to go. */}
            <div className="grid gap-2 landscape:grid-cols-2 landscape:items-start">
              <div className="grid gap-2">
                {menu.filter((item) => item.group === 'main').map((item, i) => entry(item, `${MAIN} ${i ? 'bg-surface2 text-text' : 'bg-accent text-[#062016]'}`))}
              </div>
              <div className="grid grid-cols-4 gap-2 landscape:row-span-2">
                {menu.filter((item) => item.group === 'grid').map((item) => entry(item, TILE))}
              </div>
              <div className="border-t border-border pt-1">{menu.filter((item) => !item.group).map((item) => entry(item, ITEM))}</div>
            </div>
          </nav>
        </>
      )}
    </header>
  );
};
