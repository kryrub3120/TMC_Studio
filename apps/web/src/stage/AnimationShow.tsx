/**
 * The animation in 2.5D on the whole screen, for showing to players.
 * A tap pauses and brings the buttons back.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '@tmc/ui';
import { CaptionStylePicker } from '../app/board/CaptionStylePicker';
import { ViewSwitch } from '../app/board/ViewSwitch';
import { trackExport } from '../lib/analytics';
import { useBoardStore } from '../store';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { logger } from '../lib/logger';
import { canShare, download, exportImage, exportVideo, videoFileName } from './exportVideo';
import { ShowRenderer, type Show } from './ShowRenderer';
import { StageSource, type StageAssets } from './StageSource';
import './show.css';

type State = 'loading' | 'playing' | 'paused' | 'ended';
type Saving = { step: 'none' | 'failed' | 'downloaded' } | { step: 'busy'; percent: number } | { step: 'ready'; file: File };

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Fonts used on the canvas have to be ready before the first frame. */
async function loadFonts(show: Show): Promise<void> {
  const titles = show.steps.map((step) => step.title ?? '').join('') || 'A';
  await Promise.race([
    Promise.all([document.fonts?.load('400 40px Anton', titles), document.fonts?.load('700 20px Inter', '0123')]).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

function LockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11" />
    </svg>
  );
}

interface AnimationShowProps {
  show: Show;
  /** Name of the project, used for the video file. */
  name: string;
  loop: boolean;
  /** Open standing still at this step, to save a picture. */
  still?: number;
  onClose: () => void;
  /** An animation needs an account; anything in 2.5D needs Pro. */
  canSave: boolean;
  canSave25D: boolean;
  onSignIn: () => void;
  onSeePro: () => void;
}

export default function AnimationShow({ show, name, loop, still, onClose, canSave, canSave25D, onSignIn, onSeePro }: AnimationShowProps) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef<StageAssets>(null);
  const renderer = useRef<ShowRenderer | null>(null);
  const clock = useRef(0);
  const seek = useRef<HTMLInputElement>(null);
  const speed = usePlaybackStore((s) => s.speed);
  const nextSpeed = usePlaybackStore((s) => s.nextSpeed);
  const [state, setState] = useState<State>('loading');
  const [saving, setSaving] = useState<Saving>({ step: 'none' });
  const dialog = useRef<HTMLDivElement>(null);
  /** Seen from straight above, as on the board; also in the files. */
  const [flat, setFlat] = useState(still !== undefined);
  /** The whole pitch unless the coach asks to come closer to the action. */
  const [closeUp, setCloseUp] = useState(false);
  /** One step has nothing to play: it is a picture to look at and save. */
  const single = show.steps.length < 2;
  const [picture, setPicture] = useState<'none' | 'busy' | 'downloaded' | 'failed'>('none');
  /** Why the file cannot be saved, shown after a tap on a locked button. */
  const [locked, setLocked] = useState<'none' | 'account' | 'pro'>('none');
  const videoLock = !canSave ? 'account' : flat || canSave25D ? 'none' : 'pro';
  const pictureLock = flat || canSave25D ? 'none' : 'pro';
  const work = useRef<AbortController | null>(null);
  const calm = useRef(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /** Canvas pixels per CSS pixel; lowered when the device cannot keep up. */
  const sharpness = useRef(Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));

  const paint = useCallback(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !renderer.current) return;
    const { clientWidth: width, clientHeight: height } = node;
    if (!width || !height) return;
    const ratio = sharpness.current;
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
    }
    renderer.current.setCloseUp(closeUp);
    renderer.current.resize(width, height, ratio);
    renderer.current.draw(ctx, clock.current, { intro: !calm.current, flat });
    if (seek.current) seek.current.value = String(clock.current / renderer.current.timeline.duration);
  }, [flat, closeUp]);

  // iPadOS can leave the page shorter than the screen after typing: the grass goes on below it.
  const grass = show.pitchSettings.primaryColor;
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty('--under-page', `color-mix(in srgb, ${grass} 93%, #061418)`);
    return () => { style.removeProperty('--under-page'); };
  }, [grass]);

  const latestPaint = useRef(paint);
  latestPaint.current = paint;
  useEffect(() => {
    let alive = true;
    void (async () => {
      await loadFonts(show);
      // Texts measure themselves after the first render of the off-screen board.
      await nextFrame();
      await nextFrame();
      if (!alive || !assets.current) return;
      renderer.current = new ShowRenderer(show, assets.current);
      if (still !== undefined) clock.current = renderer.current.timeline.restAt(still);
      else if (single) clock.current = renderer.current.timeline.restAt(0);
      setState(still === undefined && !single ? 'playing' : 'paused');
    })();
    const resized = new ResizeObserver(() => latestPaint.current());
    if (canvas.current) resized.observe(canvas.current);
    return () => {
      alive = false;
      resized.disconnect();
    };
  }, [show, still, single]);

  useEffect(() => {
    if (state !== 'playing') {
      paint();
      return;
    }
    let frame = 0;
    let before: number | undefined;
    let slow = 0;
    const tick = (now: number) => {
      const passed = before === undefined ? 0 : now - before;
      before = now;
      // After a hiccup the show goes on from the same place instead of jumping.
      clock.current += Math.min(50, passed) * speed;
      slow = passed > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 20 && sharpness.current > 1) {
        sharpness.current = Math.max(1, sharpness.current - 0.5);
        slow = 0;
      }
      const { duration } = renderer.current!.timeline;
      if (clock.current >= duration) {
        if (!loop) {
          clock.current = duration;
          setState('ended');
          return;
        }
        clock.current = 0;
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state, loop, paint, speed, show]);

  const captionStyle = useBoardStore((s) => s.document.captionStyle);
  useEffect(() => {
    if (!renderer.current) return;
    renderer.current.captionStyle = captionStyle;
    if (state !== 'playing') paint();
  }, [captionStyle, state, paint]);

  const toggle = useCallback(() => {
    if (state === 'loading' || single) return;
    if (state === 'ended') clock.current = 0;
    setState(state === 'playing' ? 'paused' : 'playing');
  }, [state, single]);

  const goTo = useCallback((ms: number) => {
    if (!renderer.current) return;
    clock.current = ms;
    if (state === 'playing') latestPaint.current();
    else {
      setState('paused');
      latestPaint.current();
    }
  }, [state]);

  /** To the step before or after the one on the screen. */
  const jump = useCallback((by: -1 | 1) => {
    if (!renderer.current) return;
    const { timeline } = renderer.current;
    const rests = show.steps.map((_, i) => timeline.restAt(i));
    const target = by > 0 ? rests.find((ms) => ms > clock.current + 1) : rests.reverse().find((ms) => ms < clock.current - 1);
    if (target !== undefined) goTo(target);
  }, [goTo, show]);

  useEffect(() => () => work.current?.abort(), []);

  /** A renderer for a file, framed like the screen. */
  const framed = (source: StageAssets) => {
    const made = new ShowRenderer({ ...show, captionStyle }, source);
    made.setCloseUp(closeUp);
    return made;
  };

  const save = async () => {
    if (!assets.current || saving.step === 'busy') return;
    if (state === 'playing') setState('paused');
    setLocked(videoLock);
    if (videoLock !== 'none') return;
    const abort = new AbortController();
    work.current = abort;
    setSaving({ step: 'busy', percent: 0 });
    try {
      const source = assets.current;
      const { blob, extension } = await exportVideo({
        createRenderer: () => framed(source),
        portrait: window.innerHeight > window.innerWidth,
        flat,
        onProgress: (share) => setSaving({ step: 'busy', percent: Math.floor(share * 100) }),
        signal: abort.signal,
      });
      if (abort.signal.aborted) return;
      const file = new File([blob], videoFileName(name, extension), { type: blob.type });
      trackExport('video');
      if (canShare(file)) {
        // Sharing needs a new tap: the browser forgets the first one while the video is made.
        setSaving({ step: 'ready', file });
      } else {
        download(file);
        setSaving({ step: 'downloaded' });
      }
    } catch (error) {
      if (abort.signal.aborted) return;
      logger.error('Video export error:', error);
      setSaving({ step: 'failed' });
    }
  };

  const savePicture = async () => {
    if (!assets.current || picture === 'busy') return;
    if (state === 'playing') setState('paused');
    setLocked(pictureLock);
    if (pictureLock !== 'none') return;
    setPicture('busy');
    try {
      const source = assets.current;
      const blob = await exportImage({
        createRenderer: () => framed(source),
        portrait: window.innerHeight > window.innerWidth,
        flat,
        ms: clock.current,
      });
      const file = new File([blob], videoFileName(name, 'png'), { type: blob.type });
      trackExport('png');
      if (canShare(file)) await share(file);
      else download(file);
      setPicture('downloaded');
    } catch (error) {
      logger.error('Picture export error:', error);
      setPicture('failed');
    }
  };

  const share = async (file: File) => {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // Closing the share sheet is not a failure; anything else still leaves the file.
      if (!(error instanceof DOMException && error.name === 'AbortError')) download(file);
    }
  };

  useEffect(() => {
    // The board underneath has its own shortcuts, which must not react now.
    const onKey = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (event.key === 'Tab' && dialog.current) {
        const controls = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:enabled, input:enabled'));
        const first = controls[0] ?? dialog.current;
        const last = controls[controls.length - 1] ?? dialog.current;
        if (!dialog.current.contains(document.activeElement) || document.activeElement === dialog.current ||
            document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
        return;
      }
      if (event.key === 'Escape') onClose();
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        jump(event.key === 'ArrowLeft' ? -1 : 1);
      }
      else if (event.key === ' ' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        if (!event.repeat) toggle();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose, toggle, jump]);

  useEffect(() => {
    const opener = document.activeElement;
    dialog.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body) {
        opener.focus({ preventScroll: true });
      } else {
        document.querySelector<HTMLButtonElement>('.board-page .view-switch [data-testid="view-tilted"]')?.focus({ preventScroll: true });
      }
    };
  }, []);

  const playing = state === 'playing';
  return createPortal(
    <div className="tmc-show" role="dialog" tabIndex={-1} ref={dialog} aria-modal="true" aria-label={t('show.label')} data-testid="show" data-state={state}
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <canvas ref={canvas} data-testid="show-canvas" onClick={toggle} />
      <div className="tmc-show-bar">
        <div>
          {!single && (
            <button type="button" className="tmc-show-main" data-testid="show-play" onClick={toggle} disabled={state === 'loading'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'} />
              </svg>
              {playing ? t('bottomSteps.pause') : state === 'ended' ? t('show.again') : t('bottomSteps.play')}
            </button>
          )}
          <ViewSwitch flatPreview={flat} onTilt={() => { setFlat(false); setLocked('none'); }} />
        </div>
        <div>
          <button type="button" className="tmc-show-overhead" data-testid="show-flat" aria-pressed={flat} title={t(flat ? 'show.tilted' : 'show.flat')} onClick={() => { setFlat(!flat); setLocked('none'); }} disabled={state === 'loading'}>
            {t('show.flat')}
          </button>
          {renderer.current?.hasCloseUp && (
            <button type="button" data-testid="show-closeup" aria-pressed={closeUp} onClick={() => setCloseUp(!closeUp)} disabled={state === 'loading'}>
              {t(closeUp ? 'show.wholePitch' : 'show.closeUp')}
            </button>
          )}
          <button type="button" data-testid="show-picture" aria-label={pictureLock === 'none' ? undefined : t('show.lockedLabel', { action: t('show.picture') })} onClick={() => void savePicture()} disabled={state === 'loading' || picture === 'busy' || saving.step === 'busy'}>
            {pictureLock !== 'none' && <LockIcon />}
            {t('show.picture')}{picture === 'downloaded' && ' ✓'}
          </button>
          {single ? null : saving.step === 'ready' ? (
            <button type="button" className="tmc-show-main" data-testid="show-share" onClick={() => void share(saving.file)}>
              {t('show.share')}
            </button>
          ) : (
            <button type="button" data-testid="show-save" aria-label={videoLock === 'none' ? undefined : t('show.lockedLabel', { action: t('show.save') })} onClick={() => void save()} disabled={state === 'loading' || saving.step === 'busy'}>
              {videoLock !== 'none' && <LockIcon />}
              {saving.step === 'busy' ? t('show.saving', { percent: saving.percent })
                : saving.step === 'downloaded' ? t('show.downloaded') : t('show.save')}
            </button>
          )}
          <button type="button" data-testid="show-close" aria-label={t('show.close')} onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
      </div>
      {!single && (
        <div className="tmc-show-seek">
          <input ref={seek} type="range" min="0" max="1" step="any" defaultValue="0" aria-label={t('show.seek')} data-testid="show-seek"
            disabled={state === 'loading'}
            onInput={(event) => {
              if (renderer.current) goTo(event.currentTarget.valueAsNumber * renderer.current.timeline.duration);
            }} />
          <button type="button" data-testid="show-speed" aria-label={t('bottomSteps.speed', { speed })} onClick={nextSpeed}>{speed}×</button>
        </div>
      )}
      {!playing && state !== 'loading' && show.steps.some((step) => step.title) && (
        <div className="tmc-show-style"><CaptionStylePicker /></div>
      )}
      {locked !== 'none' && !playing && (
        <div className="tmc-show-lock" role="status" data-testid="show-lock">
          <p>{t(locked === 'account' ? 'show.signInText' : canSave ? 'show.proText' : 'show.proGuestText')}</p>
          <div>
            <button type="button" className="tmc-show-main" data-testid="show-unlock" onClick={locked === 'account' ? onSignIn : onSeePro}>
              {t(locked === 'account' ? 'show.signIn' : 'show.seePro')}
            </button>
            {locked === 'pro' && (
              <button type="button" data-testid="show-use-flat" onClick={() => { setFlat(true); setLocked('none'); }}>{t('show.useFlat')}</button>
            )}
            <button type="button" onClick={() => setLocked('none')}>{t('show.dismiss')}</button>
          </div>
        </div>
      )}
      {picture === 'failed' && <p className="tmc-show-note" role="alert">{t('show.pictureFailed')}</p>}
      {saving.step === 'failed' && <p className="tmc-show-note" role="alert">{t('show.failed')}</p>}
      <StageSource ref={assets} steps={show.steps} pitchConfig={show.pitchConfig} pitchSettings={show.pitchSettings} />
    </div>,
    document.body,
  );
}
