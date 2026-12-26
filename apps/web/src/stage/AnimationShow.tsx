/**
 * The animation in 2.5D on the whole screen, for showing to players.
 * A tap pauses and brings the buttons back.
 */

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton, isDialogOpen, useTranslation, type Cycle } from '@tmc/ui';
import { CaptionStylePicker } from '../app/board/CaptionStylePicker';
import { ViewSwitch } from '../app/board/ViewSwitch';
import { EVENTS, track, trackExport } from '../lib/analytics';
import { useBoardStore } from '../store';
import { usePlaybackStore, type ShowStrip } from '../store/usePlaybackStore';
import { logger } from '../lib/logger';
import { useAuthStore } from '../store/useAuthStore';
import { canShare, download, exportImage, exportVideo, FRAMES, shapeOf, videoFileName } from './exportVideo';
import { clearShowIntent, saveShowIntent, type SaveFormat, type SaveScope, type ShowIntent, type ShowResume } from './showIntent';
import { hasNames, withoutNames } from './sharePost';
import { AccountPanel, FilePitch, ProPanel, SavePanel, StepNumbers, type Tile } from './ShowSheet';
import { SharePanel, type Post } from './SharePanel';
import { ShowRenderer, type Show } from './ShowRenderer';
import { StageSource, type StageAssets } from './StageSource';
import { stepAt, stepRange } from './timeline';
import './show.css';

type State = 'loading' | 'playing' | 'paused' | 'ended';
type Saving = { step: 'none' | 'failed' | 'downloaded' } | { step: 'busy'; percent: number } | { step: 'ready'; files: File[] };
type Recorded = Exclude<SaveFormat, 'pdf'>;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/** Fonts used on the canvas have to be ready before the first frame. */
async function loadFonts(show: Show): Promise<void> {
  const titles = show.steps.map((step) => step.title ?? '').join('') || 'A';
  await Promise.race([
    Promise.all([document.fonts?.load('400 40px Anton', titles), document.fonts?.load('700 20px Inter', '0123')]).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

/** The column beside the animation. `activating` waits for the payment to reach the account. */
type Sheet = 'none' | 'export' | 'share' | 'pro' | 'account' | 'activating';

const FILM_FORMATS: readonly SaveFormat[] = ['film25', 'film2d', 'gif', 'pdf'];
/** One step or each of them: a picture, or a short film of the move to it. */
const STEP_FORMATS: readonly SaveFormat[] = ['image', 'film25', 'film2d', 'gif'];
/** A picture of one step: there is nothing to film. */
const STILL_FORMATS: readonly SaveFormat[] = ['image', 'pdf'];

interface AnimationShowProps {
  show: Show;
  /** The same show with the pitch turned a quarter, for a file. */
  turnShow: () => Show;
  /** Name of the project, used for the video file. */
  name: string;
  loop: boolean;
  /** Open standing still at this step, to save a picture. */
  still?: number;
  onClose: () => void;
  /** An animation needs an account; anything in 2.5D and the PDF need Pro. */
  canSave: boolean;
  canSave25D: boolean;
  canSavePdf: boolean;
  onSavePdf: () => Promise<void> | void;
  onComparePlans: (cycle: Cycle) => void;
  /** The step the show was opened at, for coming back to it. */
  step: number;
  /** Back from signing in or paying. */
  resume: ShowResume | null;
  /** Opened from "save" or "share": the strip is there from the start. */
  opensWith: ShowStrip | null;
}

export default function AnimationShow({ show, turnShow, name, loop, still, onClose, canSave, canSave25D, canSavePdf, onSavePdf, onComparePlans, step, resume, opensWith }: AnimationShowProps) {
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
  const [flat, setFlat] = useState(resume ? resume.flat
    : opensWith === 'share' ? !canSave25D
    : still !== undefined || (opensWith === 'save' && show.steps.length < 2 && !canSave25D));
  /** The whole pitch unless the coach asks to come closer to the action. */
  const [closeUp, setCloseUp] = useState(false);
  /** One step has nothing to play: it is a picture to look at and save. */
  const single = show.steps.length < 2;
  /** What the coach is after; it decides where signing in and paying lead back to. */
  const [action, setAction] = useState<ShowStrip>(resume?.action ?? opensWith ?? 'save');
  const [sheet, setSheet] = useState<Sheet>(() => (!resume ? (opensWith === 'save' ? 'export' : opensWith === 'share' ? 'share' : 'none')
    : resume.status === 'cancelled' ? 'pro' : resume.status === 'login' ? 'account' : 'activating'));
  const [format, setFormat] = useState<SaveFormat>(resume?.format ?? (still !== undefined || single ? 'image' : 'film25'));
  const [scope, setScope] = useState<SaveScope>(resume?.scope ?? (still !== undefined && !single ? 'step' : 'film'));
  /** The step chosen for saving. */
  const [scene, setScene] = useState(resume?.scene ?? still ?? step);
  /** The step on the screen. */
  const [current, setCurrent] = useState(still ?? 0);
  /** The pitch in the file stands the other way round than on the board. */
  const [turned, setTurned] = useState(resume?.turned ?? false);
  const turnedShow = useMemo(() => (turned ? turnShow() : null), [turned, turnShow]);
  /** What is filed: the preview of it, the pictures the board is drawn from and the files. */
  const filed = turnedShow && sheet !== 'none' ? turnedShow : show;
  /** Files, and the preview of them, take the shape of the pitch. */
  const shape = shapeOf(filed.pitchConfig);
  const ratioOfFile = `${FRAMES[shape].width} / ${FRAMES[shape].height}`;
  /** Opened from the board, so going back leads there. */
  const [fromBoard, setFromBoard] = useState(() => !resume && opensWith !== null);
  /** A file made before the last change of the choices. */
  const [changed, setChanged] = useState(false);
  const [cycle, setCycle] = useState<Cycle>(resume?.cycle ?? 'monthly');
  const needs = useCallback((what: SaveFormat): Tile['needs'] => {
    // A picture from above is free; in 2.5D it is like the film.
    if ((what === 'image' && flat) || ((what === 'image' || what === 'film25') && canSave25D) || (what === 'pdf' && canSavePdf)) return 'none';
    if ((what === 'film2d' || what === 'gif') && canSave) return 'none';
    // Signed in but still without it: only Pro is missing.
    return canSave ? 'pro' : 'account';
  }, [canSave, canSave25D, canSavePdf, flat]);
  const [text, setText] = useState(resume?.text ?? name);
  const [names, setNames] = useState(resume?.names ?? false);
  const [post, setPost] = useState<Post>({ step: 'none' });
  const named = useMemo(() => hasNames(show), [show]);
  /** A post leaves the names out unless asked; the preview shows just that. */
  const hideNames = action === 'share' && sheet !== 'none' && !names;
  const drawn = useMemo(() => (hideNames ? withoutNames(filed) : filed), [filed, hideNames]);
  const latestDrawn = useRef(drawn);
  latestDrawn.current = drawn;
  /** The show the renderer on the screen was made of. */
  const rendered = useRef(show);
  const work = useRef<AbortController | null>(null);
  const calm = useRef(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  /** Canvas pixels per CSS pixel; lowered when the device cannot keep up. */
  const sharpness = useRef(Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1));

  const paint = useCallback(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !renderer.current) return;
    const { clientWidth, clientHeight } = node;
    if (!clientWidth || !clientHeight) return;
    // While saving or sharing, the screen shows a frame of the file, only smaller.
    const framing = node.closest('[data-sheet]') ? FRAMES[shape] : null;
    const { width, height } = framing ?? { width: clientWidth, height: clientHeight };
    const ratio = sharpness.current * (clientWidth / width);
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
    }
    renderer.current.setCloseUp(closeUp);
    renderer.current.setFiled(!!framing);
    renderer.current.resize(width, height, ratio);
    setCurrent(stepAt(renderer.current.draw(ctx, clock.current, { intro: !calm.current, flat })));
    if (seek.current) seek.current.value = String(clock.current / renderer.current.timeline.duration);
  }, [flat, closeUp, shape]);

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
      rendered.current = latestDrawn.current;
      renderer.current = new ShowRenderer(latestDrawn.current, assets.current);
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
      const { timeline } = renderer.current!;
      const { duration } = timeline;
      // Saving one step as a film: only that move plays, again and again.
      const only = sheet === 'export' && !single && scope === 'step' && format !== 'image' ? stepRange(timeline, scene) : null;
      if (only) {
        if (clock.current < only.from || clock.current >= only.to) clock.current = only.from;
      } else if (clock.current >= duration) {
        // Under an open strip the animation keeps going: it is what is being bought.
        if (!loop && sheet === 'none') {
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
  }, [state, loop, paint, speed, show, sheet, single, scope, scene, format]);

  // The preview is drawn again with a turned pitch or without names; the clock goes on.
  useEffect(() => {
    if (state === 'loading' || rendered.current === drawn) return;
    let alive = true;
    void (async () => {
      // The pictures of a turned board need a render of their own first.
      await nextFrame();
      await nextFrame();
      if (!alive || !assets.current) return;
      rendered.current = drawn;
      const made = new ShowRenderer(drawn, assets.current);
      made.captionStyle = renderer.current?.captionStyle;
      renderer.current = made;
      latestPaint.current();
    })();
    return () => { alive = false; };
  }, [drawn, state]);

  const captionStyle = useBoardStore((s) => s.document.captionStyle);
  useEffect(() => {
    if (!renderer.current) return;
    renderer.current.captionStyle = captionStyle;
    if (state !== 'playing') paint();
  }, [captionStyle, state, paint]);

  const toggle = useCallback(() => {
    if (state === 'loading' || single) return;
    if (state === 'ended' || clock.current >= (renderer.current?.timeline.duration ?? Infinity)) clock.current = 0;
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

  /** Stops at a step; playing goes on from there. */
  const showStep = (index: number) => {
    if (!renderer.current) return;
    setScene(index);
    setCurrent(index);
    clock.current = renderer.current.timeline.restAt(index);
    setState('paused');
    latestPaint.current();
  };

  useEffect(() => () => work.current?.abort(), []);

  /** A renderer for a file, framed like the screen. */
  const framed = (source: StageAssets) => {
    const made = new ShowRenderer({ ...drawn, captionStyle }, source);
    made.setCloseUp(closeUp);
    made.setFiled(true);
    return made;
  };

  const downloadAll = async (files: File[]) => {
    for (const [i, file] of files.entries()) {
      // Browsers drop downloads that start all at once.
      if (i) await new Promise((resolve) => setTimeout(resolve, 400));
      download(file);
    }
  };

  /** One file, or a numbered one for each step. */
  const record = async (what: Recorded, above: boolean) => {
    if (!assets.current || !renderer.current) return;
    const abort = new AbortController();
    work.current = abort;
    setSaving({ step: 'busy', percent: 0 });
    try {
      const source = assets.current;
      const createRenderer = () => framed(source);
      const { timeline } = renderer.current;
      const parts = single || scope === 'film' ? [null] : scope === 'step' ? [scene] : show.steps.map((_, i) => i);
      const files: File[] = [];
      for (const [i, part] of parts.entries()) {
        const title = part === null ? name : `${name} - ${t('bottomSteps.defaultName', { number: String(part + 1).padStart(2, '0') })}`;
        const onProgress = (share: number) => setSaving({ step: 'busy', percent: Math.floor(((i + share) / parts.length) * 100) });
        const { blob, extension } = what === 'image'
          ? {
            blob: await exportImage({
              createRenderer, shape, flat: above,
              ms: part === null ? clock.current : timeline.restAt(part),
            }),
            extension: 'png' as const,
          }
          : await exportVideo({
            createRenderer, shape, flat: what !== 'film25', gif: what === 'gif', signal: abort.signal, onProgress,
            range: part === null ? undefined : stepRange(timeline, part),
          });
        if (abort.signal.aborted) return;
        files.push(new File([blob], videoFileName(title, extension), { type: blob.type }));
        onProgress(1);
      }
      const extension = files[0].name.slice(files[0].name.lastIndexOf('.') + 1);
      trackExport(extension === 'png' ? 'png' : extension === 'gif' ? 'gif' : 'video');
      if (!canShare(...files)) {
        await downloadAll(files);
        setSaving({ step: 'downloaded' });
      } else if (what === 'image' && files.length === 1) {
        await share(files);
        setSaving({ step: 'downloaded' });
      } else {
        // Sharing needs a new tap: the browser forgets the first one while the files are made.
        setSaving({ step: 'ready', files });
      }
    } catch (error) {
      if (abort.signal.aborted) return;
      logger.error('Save export error:', error);
      setSaving({ step: 'failed' });
    }
  };

  const run = (what: SaveFormat, above = flat || !canSave25D) => {
    if (state === 'playing') setState('paused');
    if (what === 'pdf') void onSavePdf();
    else void record(what, above);
  };

  /** The file for the post. Sharing it or opening X takes another tap. */
  const prepare = async (above: boolean) => {
    if (!assets.current) return;
    const abort = new AbortController();
    work.current = abort;
    setPost({ step: 'busy', percent: 0 });
    try {
      const source = assets.current;
      const createRenderer = () => framed(source);
      const { blob, extension } = single
        ? { blob: await exportImage({ createRenderer, shape, flat: above, ms: clock.current }), extension: 'png' as const }
        : await exportVideo({
          createRenderer, shape, flat: above, signal: abort.signal,
          onProgress: (share) => setPost({ step: 'busy', percent: Math.floor(share * 100) }),
        });
      if (abort.signal.aborted) return;
      const file = new File([blob], videoFileName(name, extension), { type: blob.type });
      trackExport(extension === 'png' ? 'png' : extension === 'gif' ? 'gif' : 'video');
      track(EVENTS.SHARE_PREPARED, { view: above ? 'flat' : '25d', kind: single ? 'picture' : 'film' });
      const system = canShare(file);
      if (!system) download(file);
      setPost({ step: 'ready', file, system });
    } catch (error) {
      if (abort.signal.aborted) return;
      logger.error('Share export error:', error);
      setPost({ step: 'failed' });
    }
  };

  /** Some apps drop the text that comes with a file, so it waits on the clipboard too. */
  const shareToApps = async (file: File) => {
    const message = text.trim();
    navigator.clipboard?.writeText(message).catch(() => undefined);
    try {
      await navigator.share({ files: [file], text: message });
      return true;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) download(file);
      return false;
    }
  };

  /** Keeps what is being saved, for the page that comes back from signing in or paying. */
  const keepIntent = (via: ShowIntent['via']) => saveShowIntent({
    doc: useBoardStore.getState().document.createdAt, step, scope, scene, turned, flat, cycle, via, action, text, names,
    format: action === 'save' ? format : single ? 'image' : flat ? 'film2d' : 'film25',
  });

  const resetResult = () => {
    setChanged(saving.step === 'ready' || saving.step === 'downloaded' || post.step === 'ready');
    setSaving({ step: 'none' });
    setPost({ step: 'none' });
  };

  /** The preview shows what the chosen file will look like. */
  const choose = (what: SaveFormat, of: SaveScope = scope, at: number = scene) => {
    setFormat(what);
    resetResult();
    setFlat(what === 'film25' ? false : what === 'image' ? flat || !canSave25D : true);
    if (single) return;
    // Choosing a film shows it moving; a picture stands still at its step.
    if (what === 'image') {
      if (renderer.current) clock.current = renderer.current.timeline.restAt(at);
      setState('paused');
      latestPaint.current();
    } else if (what !== 'pdf') {
      if (of === 'step' && renderer.current) clock.current = stepRange(renderer.current.timeline, at).from;
      setState('playing');
    }
  };

  const chooseScope = (next: SaveScope) => {
    setScope(next);
    const offered = next === 'film' ? FILM_FORMATS : STEP_FORMATS;
    const what = offered.includes(format) ? format : next === 'film' ? (flat || !canSave25D ? 'film2d' : 'film25') : 'image';
    choose(what, next);
  };

  const pickScene = (index: number) => {
    setScene(index);
    choose(format, scope, index);
  };

  const openShare = () => {
    resetResult();
    setChanged(false);
    if (sheet === 'none') setFromBoard(false);
    setAction('share');
    setCloseUp(false);
    // Sharing from above is free; 2.5D is where Pro starts.
    setFlat(flat || !canSave25D);
    if (!single) setState('playing');
    setSheet('share');
  };

  const openSheet = () => {
    resetResult();
    setChanged(false);
    setFromBoard(false);
    setAction('save');
    const at = current;
    setScene(at);
    const of: SaveScope = still !== undefined && !single ? 'step' : 'film';
    setScope(of);
    choose(still !== undefined || single ? 'image' : flat ? 'film2d' : 'film25', of, at);
    setSheet('export');
  };

  const closeSheet = () => {
    work.current?.abort();
    resetResult();
    setChanged(false);
    clearShowIntent();
    if (fromBoard) return close();
    setTurned(false);
    setSheet('none');
  };

  /** One step back: from the account or Pro panel to the choices, from those to where they were opened. */
  const back = () => {
    if (sheet === 'none') return close();
    if (sheet === 'pro' || sheet === 'account' || sheet === 'activating') {
      resetResult();
      return setSheet(action === 'share' ? 'share' : 'export');
    }
    closeSheet();
  };

  const doSave = () => {
    if (saving.step === 'ready') return void share(saving.files);
    const need = needs(format);
    if (need === 'none') run(format);
    else setSheet(need);
  };

  /** Posting needs an account, also for the picture, and Pro for 2.5D. */
  const shareNeed = (above: boolean): Tile['needs'] => needs(above ? 'film2d' : 'film25');
  const stillNeeds = action === 'share' ? shareNeed(flat) : needs(format);

  const doPrepare = () => {
    const need = shareNeed(flat);
    if (need !== 'none') return setSheet(need);
    setState('paused');
    void prepare(flat);
  };

  const close = () => {
    clearShowIntent();
    onClose();
  };

  useEffect(() => {
    if (sheet === 'share') track(EVENTS.SHARE_OPENED);
  }, [sheet]);

  // Signed in or paid: go on to what the coach asked for.
  useEffect(() => {
    if (state === 'loading') return;
    if (!(sheet === 'account' && canSave) && !(sheet === 'activating' && stillNeeds === 'none')) return;
    setSheet(stillNeeds !== 'none' ? 'pro' : action === 'share' ? 'share' : 'export');
    if (stillNeeds !== 'none') return;
    clearShowIntent();
    if (action === 'save') return run(format);
    if (state === 'playing') setState('paused');
    void prepare(flat);
  });

  const share = async (files: File[]) => {
    try {
      await navigator.share({ files });
    } catch (error) {
      // Closing the share sheet is not a failure; anything else still leaves the files.
      if (!(error instanceof DOMException && error.name === 'AbortError')) await downloadAll(files);
    }
  };

  useEffect(() => {
    // The board underneath has its own shortcuts, which must not react now.
    const onKey = (event: KeyboardEvent) => {
      event.stopPropagation();
      // A window over the show (the price list) has its own keys.
      if (isDialogOpen()) return;
      if (event.key === 'Tab' && dialog.current) {
        const controls = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:enabled, input:enabled, textarea, a[href]'))
          .filter((control) => control.getClientRects().length > 0);
        const first = controls[0] ?? dialog.current;
        const last = controls[controls.length - 1] ?? dialog.current;
        if (!dialog.current.contains(document.activeElement) || document.activeElement === dialog.current ||
            document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
        return;
      }
      if (event.key === 'Escape') back();
      // Typing: arrows and space belong to the field.
      else if (event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLInputElement && event.target.type !== 'range')) return;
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
  });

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

  // The buttons wrap to as many rows as they need; the seek bar stays under them.
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = bar.current;
    if (!node) return;
    const measure = () => {
      if (node.offsetHeight) dialog.current?.style.setProperty('--show-bar', `${node.offsetHeight}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  /** Posting has a panel of its own, with the account and Pro inside it. */
  const sharing = sheet !== 'none' && (sheet === 'share' || action === 'share');
  /** The account or Pro panel stands in the column. */
  const gated = sheet === 'pro' || sheet === 'account' || sheet === 'activating';
  const pitch = (
    <FilePitch upright={filed.pitchSettings.orientation === 'portrait'} disabled={saving.step === 'busy' || post.step === 'busy'}
      half={filed.pitchSettings.view === 'half' || filed.pitchSettings.view === 'penalty-area'}
      onUpright={(upright) => {
        if (upright === (filed.pitchSettings.orientation === 'portrait')) return;
        resetResult();
        setTurned(!turned);
      }} />
  );
  /** A GIF has half as many pixels on a side as a video; a PDF has a page of its own. */
  const scale = action === 'save' && format === 'gif' ? 0.75 : 1.5;

  // Moving the canvas into the file's frame and back changes what is drawn.
  const framing = sheet !== 'none';
  useEffect(() => latestPaint.current(), [framing]);


  const need = needs(format);
  const saveLabel = saving.step === 'busy' ? t('show.saving', { percent: saving.percent })
    : saving.step === 'ready' ? t(format === 'image' ? 'sharePost.button' : 'show.share')
    : saving.step === 'downloaded' ? `${t('show.downloaded')} ✓`
    : need === 'account' ? t('showSheet.nextAccount')
    : need === 'pro' ? t('showSheet.nextPro')
    : single || scope === 'film' ? t(`showSheet.save.${format}`)
    : t(scope === 'step' ? 'showSheet.saveStep' : 'showSheet.saveSteps', { number: scene + 1 });
  const failed = saving.step === 'failed' ? t(format === 'image' ? 'show.pictureFailed' : 'show.failed') : null;
  const offered = single ? STILL_FORMATS : scope === 'film' ? FILM_FORMATS : STEP_FORMATS;
  /** Where on the seek bar each step stands. */
  const marks = state === 'loading' || single || !renderer.current ? []
    : show.steps.map((_, i) => renderer.current!.timeline.restAt(i) / renderer.current!.timeline.duration);
  /** What stands between the coach and the file: an account, Pro, or a payment on its way. */
  const gate = (
    <>
      {sheet === 'pro' && (
        <ProPanel share={action === 'share'} pdf={action === 'save' && format === 'pdf'} cancelled={resume?.status === 'cancelled'} cycle={cycle} onCycle={setCycle}
          onBeforeCheckout={async () => { keepIntent('checkout'); await useBoardStore.getState().manualSave(); }}
          onSaveFlat={action === 'share' ? () => {
            setFlat(true);
            if (!canSave) return setSheet('account');
            setSheet('share');
            void prepare(true);
          } : format === 'image' ? () => {
            setFlat(true);
            setSheet('export');
            run('image', true);
          } : single || format === 'pdf' ? undefined : () => {
            choose('film2d');
            if (canSave) { setSheet('export'); run('film2d', true); } else setSheet('account');
          }}
          onCompare={() => { keepIntent('checkout'); onComparePlans(cycle); }} />
      )}
      {sheet === 'account' && (
        <AccountPanel share={action === 'share'} forPayment={action === 'share' ? !flat : format === 'film25' || format === 'pdf' || (format === 'image' && !flat)} onBeforeSignIn={() => keepIntent('login')} />
      )}
      {sheet === 'activating' && (
        <div className="tmc-show-sheet-text" role="status">
          <h2>{t(resume?.status === 'delayed' ? 'showSheet.delayedTitle' : 'showSheet.activatingTitle')}</h2>
          {resume?.status === 'delayed' && (
            <>
              <p>{t('showSheet.delayedText')}</p>
              <button type="button" className="tmc-show-main" data-testid="show-check-again" onClick={() => void useAuthStore.getState().initialize()}>{t('showSheet.checkAgain')}</button>
            </>
          )}
        </div>
      )}
    </>
  );
  return createPortal(
    <div className="tmc-show" role="dialog" tabIndex={-1} ref={dialog} aria-modal="true" aria-label={t('show.label')} data-testid="show" style={{ '--show-ratio': ratioOfFile } as CSSProperties} data-state={state} data-sheet={sheet === 'none' ? undefined : sheet}
      data-titled={show.steps.some((s) => s.title) || undefined} data-share={framing || undefined} data-shape={shape}
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <div className="tmc-show-stage">
        <canvas ref={canvas} data-testid="show-canvas" onClick={toggle} />
        {framing && !(action === 'save' && format === 'pdf') && (
          <p data-testid="file-shape">
            <b>{t(`showSheet.shapes.${shape}`)}</b> {FRAMES[shape].width * scale} × {FRAMES[shape].height * scale}
          </p>
        )}
      </div>
      <div className="tmc-show-bar" ref={bar}>
        <div>
          {!single && (
            <button type="button" className="tmc-show-main" data-testid="show-play" onClick={toggle} disabled={state === 'loading'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'} />
              </svg>
              {playing ? t('bottomSteps.pause') : state === 'ended' ? t('show.again') : t('bottomSteps.play')}
            </button>
          )}
          <ViewSwitch flatPreview={flat} onTilt={() => setFlat(false)} />
        </div>
        <div>
          <button type="button" className="tmc-show-overhead" data-testid="show-flat" aria-pressed={flat} title={t(flat ? 'show.tilted' : 'show.flat')} onClick={() => setFlat(!flat)} disabled={state === 'loading'}>
            {t('show.flat')}
          </button>
          {renderer.current?.hasCloseUp && (
            <button type="button" data-testid="show-closeup" aria-pressed={closeUp} onClick={() => setCloseUp(!closeUp)} disabled={state === 'loading'}>
              {t(closeUp ? 'show.wholePitch' : 'show.closeUp')}
            </button>
          )}
          <button type="button" className="tmc-show-main" data-testid="show-share" onClick={openShare} disabled={state === 'loading'}>
            {t('sharePost.button')}
          </button>
          <button type="button" data-testid="show-save" onClick={openSheet} disabled={state === 'loading'}>
            {t(single ? 'showSheet.savePicture' : 'showSheet.saveFilm')}
          </button>
          <CloseButton className="tmc-show-back" data-testid="show-close" back={t('common.board')} onClick={close} />
        </div>
      </div>
      {!single && (
        <div className="tmc-show-seek">
          <StepNumbers count={show.steps.length} current={current} onPick={showStep} testId="show-step" disabled={state === 'loading'} />
          <span className="tmc-show-track">
          <input ref={seek} type="range" min="0" max="1" step="any" defaultValue="0" aria-label={t('show.seek')} data-testid="show-seek"
            disabled={state === 'loading'}
            onInput={(event) => {
              if (renderer.current) goTo(event.currentTarget.valueAsNumber * renderer.current.timeline.duration);
            }} />
          {marks.map((at, i) => <i key={i} aria-hidden="true" style={{ left: `calc(8px + ${at} * (100% - 16px))` }} />)}
          </span>
          <button type="button" data-testid="show-speed" aria-label={t('bottomSteps.speed', { speed })} onClick={nextSpeed}>{speed}×</button>
        </div>
      )}
      {!playing && state !== 'loading' && show.steps.some((step) => step.title) && (
        <div className="tmc-show-style"><CaptionStylePicker /></div>
      )}
      {framing && (
        <CloseButton className="tmc-show-back tmc-show-back-sheet" data-testid={gated ? 'share-back' : 'show-sheet-close'} onClick={back}
          back={gated ? t(action === 'share' ? 'sharePost.button' : 'showSheet.backSave') : t(fromBoard ? 'common.board' : 'common.show')} />
      )}
      {sharing && (
        <SharePanel name={sheet} gate={sheet === 'share' ? undefined : gate} onClose={closeSheet} pitch={pitch} changed={changed}
          text={text} onText={setText} flat={flat} single={single} post={post} account={canSave} pro={canSave25D}
          onFlat={(above) => { resetResult(); setFlat(above); if (!single) setState('playing'); }}
          names={named ? names : undefined} onNames={(shown) => { resetResult(); setNames(shown); }}
          onPrepare={doPrepare} onApps={shareToApps} />
      )}
      {framing && !sharing && (
        <SavePanel name={sheet} gate={gated ? gate : undefined} tiles={offered.map((what) => ({ format: what, needs: needs(what) }))}
          scenes={single ? undefined : {
            scope, onScope: chooseScope, count: show.steps.length, current: scene, onPick: pickScene,
            flat, onFlat: (above) => { resetResult(); setFlat(above); },
          }}
          chosen={format} onChoose={(what) => choose(what)} shape={shape} pitch={format === 'pdf' ? undefined : pitch}
          label={saveLabel} busy={saving.step === 'busy'} onSave={doSave} failed={failed} changed={changed}
          onShare={saving.step === 'downloaded' || saving.step === 'ready' ? openShare : undefined} />
      )}
      <StageSource ref={assets} steps={filed.steps} pitchConfig={filed.pitchConfig} pitchSettings={filed.pitchSettings} />
    </div>,
    document.body,
  );
}
