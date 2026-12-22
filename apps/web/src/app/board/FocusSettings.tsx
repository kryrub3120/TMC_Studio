import { useCallback, useRef, useState } from 'react';
import { PitchPanel, useTranslation, type PitchPanelProps } from '@tmc/ui';
import { PitchQuick } from './PitchQuick';
import { confirmRemoveMove } from './removeMove';
import { useBoardStore } from '../../store';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';

type SaveState = 'saved' | 'saving' | 'unsaved' | 'offline';
type Props = PitchPanelProps & Required<Pick<PitchPanelProps, 'onSelectBoard'>> & {
  onNewAnimation?: () => void;
  saveState: SaveState;
};

const DOTS: Record<SaveState, string> = {
  saved: 'bg-emerald-300', saving: 'bg-sky-300 motion-safe:animate-pulse', unsaved: 'bg-amber-300', offline: 'bg-rose-400',
};

export function FocusSettings({ onNewAnimation, saveState, ...props }: Props) {
  const { t, language } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<'pitch' | 'motion'>('pitch');
  const [quick, setQuick] = useState(false);
  const closeQuick = useCallback(() => setQuick(false), []);
  const index = useBoardStore(s => s.currentStepIndex);
  const steps = useBoardStore(s => s.document.steps);
  const follow = useBoardStore(s => !!s.document.playerOrientationSettings?.followBall);
  const duration = useUIStore(s => s.stepDuration);
  const loop = useUIStore(s => s.isLooping);
  const layers = useUIStore(s => s.layerVisibility);
  const ui = useUIStore.getState();
  const board = useBoardStore.getState();
  const close = () => dialog.current?.close();
  const openDialog = (next: typeof tab) => { setTab(next); dialog.current?.showModal(); };

  /** Opens the show standing still at this step; there the picture is saved, flat or in 2.5D. */
  function savePicture() {
    ui.pause();
    setQuick(false);
    close();
    board.clearSelection();
    usePlaybackStore.getState().setShowOpen(true, true);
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
            data-testid={'focus-' + item + '-settings'} key={item}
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
            <span className="ml-2 hidden sm:inline">{t(`focusSettings.${item}`)}</span>
          </button>
        ))}
        {QUICK_ANIMATION_ENABLED && onNewAnimation && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20" data-testid="focus-new-animation"
            aria-label={t('projects.newAnimation')}
            onClick={() => { ui.pause(); setQuick(false); onNewAnimation(); }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
              strokeLinecap="round" aria-hidden="true" className="inline">
              <rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" />
            </svg>
            <span className="ml-2 hidden md:inline">{t('projects.newAnimation')}</span>
          </button>
        )}
        {QUICK_ANIMATION_ENABLED && (
          <button type="button" className="h-11 min-w-11 rounded-full px-3 active:bg-white/20 max-sm:hidden" data-testid="focus-picture"
            aria-label={t('show.picture')} title={t('show.picture')} onClick={savePicture}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              strokeLinejoin="round" aria-hidden="true" className="inline">
              <path d="M3 7h4l2-3h6l2 3h4v13H3z" /><circle cx="12" cy="13" r="4" />
            </svg>
          </button>
        )}
        <span className="flex h-11 items-center gap-2 px-3 text-xs font-medium text-slate-300" role="status"
          data-testid="focus-save" data-status={saveState} title={t(`topbar.${saveState}`)}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${DOTS[saveState]}`} aria-hidden="true" />
          <span className="max-md:sr-only">{t(`topbar.${saveState}`)}</span>
        </span>
      </div>
      {quick && <PitchQuick pitchSettings={props.pitchSettings} onRotatePitch={props.onRotatePitch}
        onSelectBoard={props.onSelectBoard} onClose={closeQuick} onMore={() => { closeQuick(); openDialog('pitch'); }} />}
      <dialog ref={dialog} aria-label={t(`focusSettings.${tab}`)} data-testid="focus-dialog"
        className="m-auto max-h-[86dvh] w-[min(94vw,480px)] overscroll-contain rounded-3xl bg-surface p-0 text-text shadow-xl backdrop:bg-black/50 [&_button]:min-h-11"
        onKeyDown={e => e.stopPropagation()} onClick={e => { if (e.target === e.currentTarget) close(); }}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface px-4 py-1 font-semibold">
          {t(`focusSettings.${tab}`)}
          <button type="button" className="px-3 text-accent" onClick={close}>{t('motionBar.done')}</button>
        </div>
        {tab === 'pitch' ? <PitchPanel {...props} onSelectBoard={preset => { close(); props.onSelectBoard(preset); }} /> :
          <div className="grid gap-3 p-4 text-sm [&_button]:rounded-xl [&_button]:bg-surface2 [&_button]:px-2 [&_button[aria-pressed=true]]:bg-emerald-300 [&_button[aria-pressed=true]]:text-slate-950">
            <strong>{t('bottomSteps.counter', { current: index + 1, total: steps.length })}</strong>
            <button type="button" data-testid="motion-picture" onClick={savePicture}>{t('show.picture')}</button>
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
            <div className="grid grid-cols-2 gap-2 border-t border-border pt-3">
              {(Object.keys(layers) as Array<keyof typeof layers>).map(key => (
                <button key={key} type="button" aria-pressed={layers[key]} onClick={() => ui.toggleLayerVisibility(key)}>
                  {t(`inspector.layerNames.${key}`)}
                </button>
              ))}
            </div>
          </div>}
      </dialog>
    </>
  );
}
