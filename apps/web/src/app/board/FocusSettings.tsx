import { useCallback, useEffect, useRef, useState } from 'react';
import { isDefaultStepName } from '@tmc/core';
import { PitchPanel, useLayer, useTranslation, type PitchPanelProps } from '@tmc/ui';
import { PitchQuick } from './PitchQuick';
import { CaptionForm } from './CaptionForm';
import { openCaptionEditor, stepCaption } from './captionEditor';
import { ViewSwitch } from './ViewSwitch';
import { confirmRemoveMove } from './removeMove';
import { useBoardStore } from '../../store';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';

type SaveState = 'saved' | 'saving' | 'unsaved' | 'offline';
type Props = PitchPanelProps & Required<Pick<PitchPanelProps, 'onSelectBoard'>> & {
  onNewAnimation?: () => void;
  onRename: (name: string) => void;
  onOpenProjects: () => void;
  onOpenHelp?: () => void;
  onShare?: () => void;
  saveState: SaveState;
};

const DOTS: Record<SaveState, string> = {
  saved: 'bg-emerald-300', saving: 'bg-sky-300 motion-safe:animate-pulse', unsaved: 'bg-amber-300', offline: 'bg-rose-400',
};

const MAX_NAME = 80;

/** Name of the file and whether it is saved, behind the save status. */
function FilePanel({ saveState, onRename, onOpenProjects, onOpenHelp, onClose }: Pick<Props, 'saveState' | 'onRename' | 'onOpenProjects' | 'onOpenHelp'> & { onClose: () => void }) {
  const { t } = useTranslation();
  const name = useBoardStore(s => s.document.name);
  const [naming, setNaming] = useState(false);
  const input = useRef<{ focus: () => void }>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      // The status that opened the panel closes it by itself.
      if (!panel.current?.contains(target) && !target.closest('[data-testid="focus-save"]')) onClose();
    };
    if (!naming) document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [naming, onClose]);
  if (naming) {
    return (
      <CaptionForm ref={input} caption={name} maxLength={MAX_NAME} plain hint={t('focusSettings.fileName')}
        onSave={value => { if (value && value !== name) onRename(value); onClose(); }} onCancel={onClose} />
    );
  }
  return (
    <div ref={panel} className="coach-file" role="group" aria-label={t('focusSettings.file')} data-testid="focus-file" data-touch-layer="">
      <button type="button" data-testid="focus-rename" onClick={() => openCaptionEditor(() => setNaming(true), input)}>
        <small>{t('focusSettings.fileName')}</small>
        <strong>{name}</strong>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L20.5 7.5l-4-4L4 16z" />
        </svg>
      </button>
      <p><span className={`h-2 w-2 shrink-0 rounded-full ${DOTS[saveState]}`} aria-hidden="true" />{t(`focusSettings.${saveState}`)}</p>
      <button type="button" data-testid="focus-projects" onClick={() => { onClose(); onOpenProjects(); }}>{t('focusSettings.projects')}</button>
      {/* A narrow bar has no room for its own Help button. */}
      {onOpenHelp && <button type="button" className="min-[1160px]:hidden" data-testid="focus-help-menu" onClick={() => { onClose(); onOpenHelp(); }}>{t('topbar.help')}</button>}
    </div>
  );
}

export function FocusSettings({ onOpenHelp, onNewAnimation, onRename, onOpenProjects, onShare, saveState, ...props }: Props) {
  const { t, language } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'pitch' | 'motion'>('pitch');
  const [quick, setQuick] = useState(false);
  const closeQuick = useCallback(() => setQuick(false), []);
  const [file, setFile] = useState(false);
  const closeFile = useCallback(() => setFile(false), []);
  const [dialogOpen, setDialogOpen] = useState(false);
  // Back and Escape close the menus of the top bar.
  useLayer(quick, closeQuick, { escape: true });
  useLayer(file, closeFile, { escape: true });
  // The dialog closes on Escape by itself.
  useLayer(dialogOpen, () => dialog.current?.close());
  const fileName = useBoardStore(s => s.document.name);
  const index = useBoardStore(s => s.currentStepIndex);
  const steps = useBoardStore(s => s.document.steps);
  const follow = useBoardStore(s => !!s.document.playerOrientationSettings?.followBall);
  const duration = useUIStore(s => s.stepDuration);
  const loop = useUIStore(s => s.isLooping);
  const ui = useUIStore.getState();
  const board = useBoardStore.getState();
  const close = () => dialog.current?.close();
  const openDialog = (next: typeof tab) => { setTab(next); dialog.current?.showModal(); setDialogOpen(true); };

  /** Opens the show standing still at this step; there the picture is saved, flat or in 2.5D. */
  function savePicture() {
    ui.pause();
    setQuick(false);
    close();
    usePlaybackStore.getState().setShowOpen(true, true);
  }

  function share() {
    setQuick(false);
    close();
    onShare?.();
  }

  function remove() {
    close();
    confirmRemoveMove(index, t);
  }

  return (
    <>
      <div className="coach-pill coach-top fixed left-[68px] top-3 flex items-center px-1" data-testid="focus-settings">
        {(['pitch', 'motion'] as const).map(item => item === 'motion' && !QUICK_ANIMATION_ENABLED ? null : (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20"
            data-testid={'focus-' + item + '-settings'} key={item} data-tip={t(`focusSettings.${item}`)}
            aria-label={t(`focusSettings.${item}`)}
            aria-expanded={item === 'pitch' ? quick : undefined}
            onClick={() => {
              ui.pause();
              setQuick(item === 'pitch' && !quick);
              if (item === 'motion') openDialog('motion');
            }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" aria-hidden="true" className="inline">
              {item === 'pitch' ? <><rect x="1" y="4" width="22" height="16" rx="2" />
                <circle cx="12" cy="12" r="3" /><path d="M12 4v16M1 9h4v6H1M23 9h-4v6h4" /></>
                : <path d="M2 5h4m4 0h12M2 12h12m4 0h4M2 19h6m4 0h10M6 2h4v6H6zM14 9h4v6h-4zM8 16h4v6H8z" />}
            </svg>
            <span className="coach-setting-label ml-2 hidden sm:inline">{t(`focusSettings.${item}`)}</span>
          </button>
        ))}
        {QUICK_ANIMATION_ENABLED && onNewAnimation && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20" data-testid="focus-new-animation" data-tip={t('projects.newAnimation')}
            aria-label={t('projects.newAnimation')}
            onClick={() => { ui.pause(); setQuick(false); onNewAnimation(); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
              strokeLinecap="round" aria-hidden="true" className="inline">
              <rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" />
            </svg>
            <span className="coach-new-label ml-2 hidden lg:inline">{t('projects.newAnimation')}</span>
          </button>
        )}
        {QUICK_ANIMATION_ENABLED && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20 max-sm:hidden" data-testid="focus-picture"
            aria-label={t('topSave.full')} data-tip={t('topSave.full')} onClick={savePicture}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinejoin="round" aria-hidden="true" className="inline">
              <path d="M3 7h4l2-3h6l2 3h4v13H3z" /><circle cx="12" cy="13" r="4" />
            </svg>
            <span className="coach-picture-short ml-2 hidden text-sm font-semibold md:inline">{t('topSave.short')}</span>
            <span className="coach-picture-full ml-2 hidden text-sm font-semibold">{t('topSave.full')}</span>
          </button>
        )}
        {onShare && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20 max-sm:hidden" data-testid="focus-share"
            aria-label={t('sharePost.button')} title={t('sharePost.button')} onClick={share}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="inline">
              <path d="M12 15V3M8 7l4-4 4 4M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
            </svg>
            {/* An arrow alone was not recognised. */}
            <span className="ml-2 hidden text-sm font-semibold min-[1600px]:inline">{t('sharePost.button')}</span>
          </button>
        )}
        <button type="button" className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-xs font-medium text-slate-300 active:bg-white/20"
          data-testid="focus-save" data-status={saveState} aria-label={t('focusSettings.file')} data-tip={t('focusSettings.file')} aria-expanded={file}
          onClick={() => { ui.pause(); setQuick(false); setFile(!file); }}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${DOTS[saveState]}`} aria-hidden="true" />
          <span className="max-w-[170px] truncate text-sm font-semibold text-slate-50 max-[1535px]:hidden">{fileName}</span>
          <span className="max-md:sr-only" role="status">{t(`topbar.${saveState}`)}</span>
        </button>
        {onOpenHelp && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 text-sm font-semibold active:bg-white/20 max-[1159px]:hidden" data-testid="focus-help-panel"
            onClick={() => { ui.pause(); setQuick(false); onOpenHelp(); }}>{t('topbar.help')}</button>
        )}
      </div>
      {QUICK_ANIMATION_ENABLED && <ViewSwitch className="in-focus" />}
      {file && <FilePanel saveState={saveState} onRename={onRename} onOpenProjects={onOpenProjects} onOpenHelp={onOpenHelp} onClose={closeFile} />}
      <button type="button" className="coach-pill coach-rotate" data-testid="focus-rotate" aria-label={t('focusSettings.rotate')}
        data-tip={t('focusSettings.rotate')} onClick={() => { ui.pause(); props.onRotatePitch?.(); }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="11" width="12" height="9" rx="1.5" /><path d="M8 6h6a6 6 0 0 1 6 6v2m0 0l-3-3m3 3l3-3" />
        </svg>
      </button>
      {quick && <PitchQuick pitchSettings={props.pitchSettings} onRotatePitch={props.onRotatePitch}
        onSelectBoard={props.onSelectBoard} onClose={closeQuick} onMore={() => { closeQuick(); openDialog('pitch'); }} />}
      <dialog ref={dialog} aria-label={t(`focusSettings.${tab}`)} data-testid="focus-dialog"
        className="m-auto max-h-[86dvh] w-[min(94vw,480px)] overscroll-contain rounded-3xl bg-surface p-0 text-text shadow-xl backdrop:bg-black/50 [&_button]:min-h-11"
        onClose={() => setDialogOpen(false)}
        onKeyDown={e => e.stopPropagation()} onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-4 py-1 font-semibold">
          {t(`focusSettings.${tab}`)}
          <button type="button" className="px-3 text-accent" onClick={close}>{t('motionBar.done')}</button>
        </div>
        {tab === 'pitch' ? <PitchPanel {...props} onSelectBoard={preset => { close(); props.onSelectBoard(preset); }} /> :
          <div className="grid gap-3 p-4 text-sm [&_button]:rounded-xl [&_button]:bg-surface2 [&_button]:px-2 [&_button[aria-pressed=true]]:bg-emerald-300 [&_button[aria-pressed=true]]:text-slate-950">
            <div className="flex items-center gap-2">
              <button type="button" className="w-14 text-xl disabled:opacity-40" data-testid="motion-previous" disabled={index === 0}
                aria-label={t('focusSettings.previous')} onClick={() => { ui.pause(); board.goToStep(index - 1); }}>‹</button>
              <strong className="flex-1 text-center text-base tabular-nums" aria-live="polite" data-testid="motion-counter">
                {t('bottomSteps.counter', { current: index + 1, total: steps.length })}
              </strong>
              <button type="button" className="w-14 text-xl disabled:opacity-40" data-testid="motion-next" disabled={index === steps.length - 1}
                aria-label={t('focusSettings.next')} onClick={() => { ui.pause(); board.goToStep(index + 1); }}>›</button>
            </div>
            <button type="button" className="flex items-center justify-between gap-3 !px-4 text-left" data-testid="motion-name"
              onClick={() => { close(); stepCaption.edit?.(); }}>
              <span className="text-muted">{t('motionBar.nameStep')}</span>
              <strong className="truncate">{isDefaultStepName(steps[index]?.name) ? '+' : steps[index].name}</strong>
            </button>
            <button type="button" data-testid="motion-picture" onClick={savePicture}>{t('topSave.full')}</button>
            {onShare && <button type="button" data-testid="motion-share" onClick={share}>{t('sharePost.button')}</button>}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { board.duplicateStep(index); close(); }}>{t('bottomSteps.duplicate')}</button>
              <button type="button" data-testid="motion-delete" disabled={steps.length < 2} onClick={remove}
                className="text-red-500 disabled:opacity-40">{t('focusSettings.remove')}</button>
            </div>
            <label className="grid gap-2">{t('bottomSteps.duration')}
              <span className="flex items-center gap-3">
                <input type="range" min="0.5" max="4" step="0.1" value={duration} data-testid="motion-duration"
                  className="h-11 min-w-0 flex-1" onChange={e => ui.setStepDuration(e.currentTarget.valueAsNumber)} />
                <output className="tabular-nums">{duration === 0.8 ? t('bottomSteps.auto') : `${duration.toFixed(1)} s`}</output>
              </span>
            </label>
            <div className="grid grid-cols-5 gap-2">
              {[0.8, 1, 1.5, 2, 4].map(seconds => (
                <button key={seconds} type="button" aria-pressed={duration === seconds} onClick={() => ui.setStepDuration(seconds)}>
                  {seconds === 0.8 ? t('bottomSteps.auto') : `${seconds.toLocaleString(language)} s`}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={loop} onClick={ui.toggleLoop}>{t('bottomSteps.loop')}</button>
              <button type="button" data-testid="motion-follow" aria-pressed={follow}
                onClick={() => board.updatePlayerOrientationSettings({ followBall: !follow })}>{t('focusSettings.follow')}</button>
            </div>
          </div>}
      </dialog>
    </>
  );
}
