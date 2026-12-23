/** Above the pitch: the file, 2D or 2.5D, sharing, and the way into Focus in the corner where its exit is. */

import { useEffect, useRef, useState } from 'react';
import { AccountMenu, ExportMenu, FocusIcon, useTranslation } from '@tmc/ui';
import { ContentSiteReturnLink } from '../../components/ContentSiteReturnLink';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import type { BoardTopBarSectionProps } from '../board/BoardTopBarSection';
import { ViewSwitch } from '../board/ViewSwitch';
import { WorkIcon } from './icons';
import './workbench.css';

type FromTopBar = Pick<BoardTopBarSectionProps, 'projectName' | 'isSaved' | 'isSyncing' | 'isOnline' | 'tutorialMenu'
  | 'authIsPro' | 'authIsAuthenticated' | 'userInitials' | 'onExport' | 'onToggleFocus' | 'onOpenSquadSettings'
  | 'onRenameProject' | 'onNewAnimation' | 'onOpenAccount' | 'onUpgrade' | 'onLogout' | 'onOpenSettings'
  | 'onDevLogin' | 'onClearDevData'>;

interface WorkTopBarProps extends FromTopBar {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onVideo?: () => void;
}

const DOTS = { saved: 'bg-emerald-500', saving: 'bg-sky-500 motion-safe:animate-pulse', unsaved: 'bg-amber-500', offline: 'bg-rose-500' };

function FileName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const isEditing = draft !== null;
  useEffect(() => { if (isEditing) input.current?.select(); }, [isEditing]);
  if (draft === null) {
    return (
      <button type="button" className="work-file" title={t('topbar.clickRename')} data-testid="file-name" onClick={() => setDraft(name)}>
        <span className="truncate">{name}</span>
        <WorkIcon name="pen" size={15} />
      </button>
    );
  }
  const save = () => {
    const next = draft.trim();
    if (next && next !== name) onRename(next);
    setDraft(null);
  };
  return (
    <input ref={input} autoFocus value={draft} maxLength={80} aria-label={t('topbar.projectName')} data-testid="file-name-input"
      className="h-11 w-[220px] min-w-0 rounded-xl border border-accent bg-surface2 px-3 text-base font-semibold text-text outline-none"
      onChange={(event) => setDraft(event.target.value)} onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') save();
        if (event.key === 'Escape') setDraft(null);
      }} />
  );
}

export function WorkTopBar(props: WorkTopBarProps) {
  const { t } = useTranslation();
  const status = props.isOnline === false ? 'offline' : props.isSyncing ? 'saving' : props.isSaved ? 'saved' : 'unsaved';
  const plan = props.authIsPro ? 'pro' : props.authIsAuthenticated ? 'free' : 'guest';
  return (
    <header className="work-top">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <ContentSiteReturnLink />
        <span className="work-logo" title="TMC Studio" aria-hidden="true">T</span>
        <FileName name={props.projectName} onRename={props.onRenameProject} />
        <span data-testid="save-status" data-status={status} role="status" title={t(`topbar.${status}`)}
          className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted">
          <span className={`h-2 w-2 rounded-full ${DOTS[status]}`} aria-hidden="true" />
          <span className="max-[1099px]:sr-only">{t(`topbar.${status}`)}</span>
        </span>
        <button type="button" className="work-icon" data-testid="work-undo" disabled={!props.canUndo} onClick={props.onUndo}
          title={t('smartBottom.undo')} aria-label={t('smartBottom.undo')}><WorkIcon name="undo" size={20} /></button>
        <button type="button" className="work-icon" data-testid="work-redo" disabled={!props.canRedo} onClick={props.onRedo}
          title={t('smartBottom.redo')} aria-label={t('smartBottom.redo')}><WorkIcon name="redo" size={20} /></button>
        {props.onNewAnimation && (
          <button type="button" className="work-icon" data-testid="new-animation" onClick={props.onNewAnimation}
            title={t('projects.newAnimation')} aria-label={t('projects.newAnimation')}>
            <WorkIcon name="add" size={20} />
            <span className="hidden whitespace-nowrap pr-2 text-sm font-semibold min-[1360px]:inline">{t('projects.newAnimation')}</span>
          </button>
        )}
      </div>
      {QUICK_ANIMATION_ENABLED && <ViewSwitch />}
      <div className="flex flex-1 items-center justify-end gap-2">
        <ExportMenu labelled onExport={props.onExport} onVideo={props.onVideo} plan={plan} tutorialMenu={props.tutorialMenu} />
        <AccountMenu initials={props.userInitials} plan={plan} onOpenAccount={props.onOpenAccount} onUpgrade={props.onUpgrade}
          onLogout={props.onLogout} onOpenSettings={props.onOpenSettings} onOpenSquadSettings={props.onOpenSquadSettings}
          onDevLogin={props.onDevLogin} onClearDevData={props.onClearDevData} />
        <button type="button" className="focus-switch" data-testid="touch-enter-focus" onClick={props.onToggleFocus}
          title={`${t('topbar.focusMode')} (F)`}>
          <FocusIcon className="h-5 w-5" /> Focus
        </button>
      </div>
    </header>
  );
}
