/**
 * The animation in 2.5D on the whole screen, for showing to players.
 * A tap pauses and brings the buttons back.
 */

import { fetchDrillPage, type DrillPage } from '../lib/drillPage';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton, isDialogOpen, useTranslation, type Cycle, useLayer, getDisplayPrices } from '@tmc/ui';
import { CaptionStylePicker } from '../app/board/CaptionStylePicker';
import { ViewSwitch } from '../app/board/ViewSwitch';
import { ViewTurnButtons } from '../app/board/ViewTurnButtons';
import { usePortraitView } from '../store/useViewTurnStore';
import { EVENTS, track, trackExport } from '../lib/analytics';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';
import { usePlaybackStore, type ShowStrip } from '../store/usePlaybackStore';
import { logger } from '../lib/logger';
import { useAuthStore } from '../store/useAuthStore';
import { canSaveToPhotos, canShare, download, exportImage, exportVideo, FRAMES, shapeOf, videoFileName, zipFiles } from './exportVideo';
import { PdfPages } from './PdfPages';
import type { PerPage } from '../utils/boardPdf';
import { asPicture } from './asPicture';
import { clearShowIntent, saveShowIntent, type SaveFormat, type SaveScope, type ShowIntent, type ShowResume } from './showIntent';
import { dressShow, turnShow, type FileLook } from './buildShow';
import { hasNames, withoutNames } from './sharePost';
import { AccountPanel, ExportPanel, ProPanel, ShowSheet, StepNumbers, type Orientation, type Tile } from './ShowSheet';
import { SharePanel, type Post, type PostLink, type ShareTab } from './SharePanel';
import { SharedLinks } from '../components/SharedLinks';
import { findSharedAnimation, revokeSharedAnimation, shareAnimation, sharedShow, shareUrl } from '../lib/sharedAnimations';
import { listSharedLinks } from '../lib/sharedSessions';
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
    Promise.all([
      document.fonts?.load('400 40px Anton', titles.toLocaleUpperCase()),
      ...['600', '700'].map((weight) => document.fonts?.load(`${weight} 20px 'Barlow Condensed'`, 'AaĄąŁłŻżÑñ0123')),
    ]).catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
}

/** The strip under the animation. `activating` waits for the payment to reach the account. */
type Sheet = 'none' | 'export' | 'share' | 'links' | 'pro' | 'account' | 'activating';

/** Always the same tiles in the same order; a board with one step has nothing to film. */
const FORMATS: readonly SaveFormat[] = ['image', 'pdf', 'film2d', 'film25', 'gif', 'jpg'];
const ONE_STEP_FORMATS: readonly SaveFormat[] = ['image', 'pdf', 'jpg'];
/** Files that stand still: one step or all of them, never the whole film. */
const isStillFormat = (what: SaveFormat) => what === 'image' || what === 'pdf' || what === 'jpg' || what === 'svg';
/** "Whole film" of a picture means every step of it. */
const scopeFor = (what: SaveFormat, scope: SaveScope): SaveScope => (isStillFormat(what) && scope === 'film' ? 'steps' : scope);
const SHAPE_LABEL = { wide: '16:9', square: '1:1', tall: '9:16' } as const;

/** Which steps the PDF gets, and how it is painted. */
export interface PdfChoice {
  steps: number[];
  look: FileLook;
  perPage?: PerPage;
}

interface AnimationShowProps {
  show: Show;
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
  onSavePdf: (choice: PdfChoice) => Promise<void> | void;
  onComparePlans: (cycle: Cycle) => void;
  /** The step the show was opened at, for coming back to it. */
  step: number;
  /** Back from signing in or paying. */
  resume: ShowResume | null;
  /** Opened from "save" or "share": the strip is there from the start. */
  opensWith: ShowStrip | null;
  /** The file chosen before the show opened. */
  wanted?: SaveFormat | null;
  /** See ShowHost: the bars of the board stay around the pitch. */
  area?: HTMLElement | null;
}

export default function AnimationShow({ show, name, loop, still, onClose, canSave, canSave25D, canSavePdf, onSavePdf, onComparePlans, step, resume, opensWith, wanted, area }: AnimationShowProps) {
  const { t, language } = useTranslation();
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
    : wanted ? wanted === 'film2d' && show.steps.length > 1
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
  const [format, setFormat] = useState<SaveFormat>(resume?.format ?? (wanted && show.steps.length > 1 ? wanted : null) ?? (still !== undefined || single ? 'image' : 'film25'));
  const [scope, setScope] = useState<SaveScope>(resume?.scope ?? (still !== undefined && !single ? 'step' : 'film'));
  /** The step chosen for saving. */
  const [scene, setScene] = useState(resume?.scene ?? still ?? step);
  /** The step on the screen. */
  const [current, setCurrent] = useState(still ?? 0);
  /** The pitch in the file, when the coach wants it other than on the board. */
  const [turned, setTurned] = useState<Orientation | undefined>(resume?.orientation);
  const boardPitch: Orientation = show.pitchSettings.orientation === 'portrait' ? 'portrait' : 'landscape';
  /** On the screen of a phone or tablet the pitch lies as in 2D; files keep their own. */
  const portraitView = usePortraitView();
  const viewPitch: Orientation | undefined = portraitView === null ? undefined : portraitView ? 'portrait' : 'landscape';
  /** The PDF prints the board, which cannot be turned here. */
  const pdfChosen = action === 'save' && format === 'pdf';
  const turnedTo = sheet === 'none' ? viewPitch : pdfChosen ? undefined : turned;
  /** A file looks like the board unless the coach chooses otherwise. */
  const boardLook: FileLook = useUIStore((s) => (s.isPrintMode ? 'print' : 'color'));
  const [chosenLook, setChosenLook] = useState<FileLook | undefined>(resume?.look);
  /** A PDF starts "for print"; the other files keep their own choice. */
  const [pdfLook, setPdfLook] = useState<FileLook>(resume?.format === 'pdf' && resume.look ? resume.look : 'print');
  /** Steps on one sheet of the PDF. */
  const [perPage, setPerPage] = useState<PerPage>(1);
  const look = sheet === 'none' ? boardLook : pdfChosen ? pdfLook : chosenLook ?? boardLook;
  const fileShow = useMemo(() => dressShow(turnedTo ? turnShow(show, turnedTo) : show, look), [show, turnedTo, look]);
  /** Files, and the preview of them, take the shape of the pitch. */
  const shape = shapeOf(fileShow.pitchConfig);
  const ratioOfFile = `${FRAMES[shape].width} / ${FRAMES[shape].height}`;
  const [cycle, setCycle] = useState<Cycle>(resume?.cycle ?? 'monthly');
  const needs = useCallback((what: SaveFormat): Tile['needs'] => {
    // A picture from above is free; in 2.5D it is like the film.
    // JPG and SVG are always seen from above.
    if (what === 'jpg' || what === 'svg' || (what === 'image' && flat) || ((what === 'image' || what === 'film25') && canSave25D) || (what === 'pdf' && canSavePdf)) return 'none';
    if ((what === 'film2d' || what === 'gif') && canSave) return 'none';
    // Signed in but still without it: only Pro is missing.
    return canSave ? 'pro' : 'account';
  }, [canSave, canSave25D, canSavePdf, flat]);
  const [text, setText] = useState(resume?.text ?? name);
  const [names, setNames] = useState(resume?.names ?? false);
  const [post, setPost] = useState<Post>({ step: 'none' });
  const [addLink, setAddLink] = useState(true);
  const [shareTab, setShareTab] = useState<ShareTab | undefined>(resume?.tab);
  /** The live link of this board; `fresh` while it shows what the preview shows. */
  const [link, setLink] = useState<{ id: string; fresh: boolean } | null>(null);
  const [linkState, setLinkState] = useState<PostLink['state']>('idle');
  const [linkCount, setLinkCount] = useState<number>();
  /** A drill from our library has no public page, or paid content would get out for free. */
  const [drillCode] = useState(() => useBoardStore.getState().document.exerciseDetails?.sourceDrillCode);
  const fromLibrary = !!drillCode;
  const [drillPage, setDrillPage] = useState<DrillPage>();
  useEffect(() => {
    if (drillCode) void fetchDrillPage(drillCode, language).then(page => setDrillPage(page ?? undefined)).catch(() => {});
  }, [drillCode, language]);
  const named = useMemo(() => hasNames(show), [show]);
  const nameless = useMemo(() => withoutNames(fileShow), [fileShow]);
  /** A post leaves the names out unless asked; the preview shows just that. */
  const hideNames = action === 'share' && sheet !== 'none' && !names;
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
  const grass = fileShow.pitchSettings.primaryColor;
  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty('--under-page', `color-mix(in srgb, ${grass} 93%, #061418)`);
    return () => { style.removeProperty('--under-page'); };
  }, [grass]);

  /** What the preview shows: the board's own show, or as the file will be. */
  const toDraw = hideNames ? nameless : fileShow;
  const latestShow = useRef(toDraw);
  latestShow.current = toDraw;
  const drawn = useRef(show);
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
      drawn.current = latestShow.current;
      renderer.current = new ShowRenderer(drawn.current, assets.current);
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
      const only = sheet === 'export' && !single && scope === 'step' && !isStillFormat(format) ? stepRange(timeline, scene) : null;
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

  // The preview is drawn again with or without the names, turned or repainted; the clock goes on.
  useEffect(() => {
    if (state === 'loading' || !assets.current || drawn.current === toDraw) return;
    let alive = true;
    const redraw = () => {
      if (!alive || !assets.current) return;
      drawn.current = toDraw;
      const made = new ShowRenderer(toDraw, assets.current);
      made.captionStyle = renderer.current?.captionStyle;
      renderer.current = made;
      latestPaint.current();
    };
    // A turned pitch is first drawn off the screen.
    if (drawn.current.pitchSettings === toDraw.pitchSettings) redraw();
    else void nextFrame().then(nextFrame).then(redraw);
    return () => { alive = false; };
  }, [toDraw, state]);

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
    const made = new ShowRenderer({ ...toDraw, captionStyle }, source);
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
      const of = scopeFor(what, scope);
      const still = isStillFormat(what);
      const parts = single || of === 'film' ? [null] : of === 'step' ? [scene] : show.steps.map((_, i) => i);
      const files: File[] = [];
      for (const [i, part] of parts.entries()) {
        const title = part === null ? name : `${name} - ${t('bottomSteps.defaultName', { number: String(part + 1).padStart(2, '0') })}`;
        const onProgress = (share: number) => setSaving({ step: 'busy', percent: Math.floor(((i + share) / parts.length) * 100) });
        const { blob, extension } = still
          ? await asPicture(what, await exportImage({
            createRenderer, shape, flat: above,
            ms: part === null ? clock.current : timeline.restAt(part),
          }))
          : await exportVideo({
            createRenderer, shape, flat: what !== 'film25', gif: what === 'gif', signal: abort.signal, onProgress,
            range: part === null ? undefined : stepRange(timeline, part),
          });
        if (abort.signal.aborted) return;
        files.push(new File([blob], videoFileName(title, extension), { type: blob.type }));
        onProgress(1);
      }
      const extension = files[0].name.slice(files[0].name.lastIndexOf('.') + 1);
      trackExport(extension === 'png' || extension === 'jpg' || extension === 'svg' || extension === 'gif' ? extension : 'video');
      if (!canSaveToPhotos(...files)) {
        download(files.length > 1 ? await zipFiles(files, name) : files[0]);
        setSaving({ step: 'downloaded' });
      } else if (still && files.length === 1) {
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
    if (what === 'pdf') {
      const steps = single ? [0] : scopeFor('pdf', scope) === 'step' ? [scene] : show.steps.map((_, i) => i);
      void onSavePdf({ steps, look: pdfLook, perPage });
    }
    else void record(what, above);
  };

  const sourceKey = () => useBoardStore.getState().cloudProjectId ?? useBoardStore.getState().document.createdAt;

  /** Makes the page of the animation, or brings it up to date. Null when it could not be done. */
  const publish = async (above: boolean): Promise<string | null> => {
    if (!assets.current || !renderer.current) return null;
    setLinkState('busy');
    try {
      const copy = sharedShow({ ...fileShow, captionStyle }, names);
      const picture = new ShowRenderer({ ...copy, mark: true }, assets.current);
      const node = document.createElement('canvas');
      node.width = 1200;
      node.height = 630;
      picture.resize(1200, 630, 1);
      const ctx = node.getContext('2d');
      if (ctx) picture.draw(ctx, picture.timeline.restAt(show.steps.length - 1), { flat: above, intro: false });
      const projectId = useBoardStore.getState().cloudProjectId;
      const id = await shareAnimation({
        sourceKey: sourceKey(),
        projectId: projectId && /^[0-9a-f-]{36}$/i.test(projectId) ? projectId : null,
        title: name.slice(0, 120),
        view: above ? 'flat' : '25d',
        show: copy,
        preview: ctx ? node.toDataURL('image/jpeg', 0.8).split(',')[1] : null,
      });
      setLink({ id, fresh: true });
      setLinkState('idle');
      track(EVENTS.SHARE_LINK_MADE, { view: above ? 'flat' : '25d' });
      return id;
    } catch (error) {
      logger.error('Share link error:', error);
      setLinkState(String((error as { message?: string }).message).includes('share_limit') ? 'limit' : 'failed');
      return null;
    }
  };

  const linkUrl = link?.fresh ? shareUrl(link.id) : undefined;

  const copyLink = async () => {
    const need = shareNeed(flat);
    if (need !== 'none') return setSheet(need);
    const id = link?.fresh ? link.id : await publish(flat);
    if (!id) return;
    setAddLink(true);
    try {
      await navigator.clipboard.writeText(shareUrl(id));
      setLinkState('copied');
    } catch {
      // Some browsers only copy right after a tap: the address is shown, and the next tap copies it.
      setLinkState('idle');
    }
  };

  const revokeLink = async () => {
    if (!link) return;
    setLinkState('busy');
    try {
      await revokeSharedAnimation(link.id);
      setLink(null);
      setAddLink(false);
      setLinkState('idle');
    } catch (error) {
      logger.error('Share link revoke error:', error);
      setLinkState('failed');
    }
  };

  /** What the preview shows has changed; a live link still shows the earlier version. */
  const outdateLink = () => {
    setLink((old) => old && { ...old, fresh: false });
    setLinkState('idle');
  };

  // A board shared before shows its link again, so it can be switched off.
  useEffect(() => {
    if (sheet !== 'share' || !canSave) return;
    let alive = true;
    void findSharedAnimation(sourceKey())
      .then((id) => { if (alive && id) setLink((old) => old ?? { id, fresh: false }); })
      .catch((error) => logger.error('Share link lookup error:', error));
    return () => { alive = false; };
  }, [sheet, canSave]);
  useEffect(() => {
    if (sheet !== 'share' || !canSave) return;
    let alive = true;
    void listSharedLinks().then((all) => { if (alive) setLinkCount(all.length); }).catch((error) => logger.error('Share list error:', error));
    return () => { alive = false; };
  }, [sheet, canSave, link?.id]);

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
      // The link first, so the post has it. Without one the film is still good.
      if (addLink && !fromLibrary && !link?.fresh) await publish(above);
      if (abort.signal.aborted) return;
      setPost({ step: 'ready', file, system });
    } catch (error) {
      if (abort.signal.aborted) return;
      logger.error('Share export error:', error);
      setPost({ step: 'failed' });
    }
  };

  /** Some apps drop the text that comes with a file, so it waits on the clipboard too. */
  const shareToApps = async (file: File) => {
    const message = [text.trim(), addLink ? linkUrl : undefined].filter(Boolean).join('\n');
    navigator.clipboard?.writeText(message).catch(() => undefined);
    try {
      await navigator.share({ files: [file], text: message });
      return true;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) download(file);
      return false;
    }
  };

  /** What is being saved, as chosen now. */
  const intent = (via: ShowIntent['via']) => ({
    doc: useBoardStore.getState().document.createdAt, step, scope, scene, flat, cycle, via, action, text, names, tab: shareTab, orientation: turned, look: action === 'save' && format === 'pdf' ? pdfLook : chosenLook,
    format: (action === 'save' ? format : single ? 'image' : flat ? 'film2d' : 'film25') as SaveFormat,
  });

  /** Keeps it for the page that comes back from signing in or paying. */
  const keepIntent = (via: ShowIntent['via']) => saveShowIntent(intent(via));

  const resetResult = () => {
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
    if (isStillFormat(what)) {
      if (renderer.current) clock.current = renderer.current.timeline.restAt(at);
      setState('paused');
      latestPaint.current();
    } else {
      if (of === 'step' && renderer.current) clock.current = stepRange(renderer.current.timeline, at).from;
      setState('playing');
    }
  };

  const chooseScope = (next: SaveScope) => {
    setScope(next);
    choose(format, next);
  };

  const pickScene = (index: number) => {
    setScene(index);
    choose(format, scope, index);
  };

  const openShare = () => {
    resetResult();
    // Coming from "what to save" keeps the pitch and the look as chosen there.
    if (sheet === 'none') {
      setTurned(undefined);
      setChosenLook(undefined);
    }
    setAction('share');
    setCloseUp(false);
    // Sharing from above is free; 2.5D is where Pro starts.
    setFlat(flat || !canSave25D);
    if (!single) setState('playing');
    setSheet('share');
  };

  const openSheet = () => {
    resetResult();
    setTurned(undefined);
    setChosenLook(undefined);
    setAction('save');
    const at = current;
    setScene(at);
    const of: SaveScope = still !== undefined && !single ? 'step' : 'film';
    setScope(of);
    choose(still !== undefined || single ? 'image' : flat ? 'film2d' : 'film25', of, at);
    setSheet('export');
  };

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  /** Leaving while a film is being made stops it: say so, and offer to start over. */
  const sayInterrupted = () => {
    const posting = post.step === 'busy' && !single;
    if (!posting && !(saving.step === 'busy' && !isStillFormat(format))) return;
    const from = sheet;
    // The show may close with its window: the choice comes back with it.
    const resume = { ...intent('login'), at: Date.now(), status: 'login' as const };
    useUIStore.getState().showToast(t('show.interrupted'), 8000, 'info', {
      label: t('show.startAgain'),
      run: () => {
        if (!mounted.current) return usePlaybackStore.setState({ isShowOpen: true, isStill: false, strip: posting ? 'share' : 'save', resume });
        setSheet(from);
        if (posting) void prepare(flat);
        else run(format);
      },
    });
  };

  /** Opened straight from the board, so back from the window leads there. */
  const fromBoard = useRef(!resume && opensWith !== null);
  const closeSheet = () => {
    if (fromBoard.current) return close();
    sayInterrupted();
    work.current?.abort();
    resetResult();
    clearShowIntent();
    setSheet('none');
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
    sayInterrupted();
    work.current?.abort();
    clearShowIntent();
    onClose();
  };

  // Back closes the window over the show first, then the show.
  useLayer(true, close);
  useLayer(sheet !== 'none', closeSheet);

  useEffect(() => {
    if (sheet === 'share') track(EVENTS.SHARE_OPENED);
  }, [sheet]);

  // Signed in or paid: go on to what the coach asked for.
  const planPending = useAuthStore((s) => s.user?.planPending === true);
  useEffect(() => {
    // Right after signing in everybody looks free: wait for the plan.
    if (state === 'loading' || planPending) return;
    if (!(sheet === 'account' && canSave) && !(sheet === 'activating' && stillNeeds === 'none')) return;
    setSheet(stillNeeds !== 'none' ? 'pro' : action === 'share' ? 'share' : 'export');
    if (stillNeeds !== 'none') return;
    clearShowIntent();
    if (action === 'save') return run(format);
    // Asking for a link never makes or downloads a file.
    if (shareTab !== 'film' && !fromLibrary) return;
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
      if (event.key === 'Escape') {
        if (sheet === 'links') setSheet('share');
        else if (sheet === 'none') close();
        else closeSheet();
      }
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

  /** Between the bars of the board; saving and sharing take the whole screen. */
  const inPlace = !!area && sheet === 'none';
  const dock = usePlaybackStore((s) => s.dock);
  const [box, setBox] = useState<CSSProperties>();
  useLayoutEffect(() => {
    if (!area) return;
    const measure = () => {
      const { top, left, width, height } = area.getBoundingClientRect();
      setBox({ top, left, width, height, right: 'auto', bottom: 'auto' });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(area);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [area]);
  // Between the bars the only view is the tilted one: from above is the board itself.
  useEffect(() => { if (inPlace) setFlat(false); }, [inPlace]);
  // "Save" and "Share" of the top bar, tapped while the show is open.
  const asked = usePlaybackStore((s) => s.strip);
  useEffect(() => {
    if (!area || !asked) return;
    usePlaybackStore.setState({ strip: null });
    if (asked === 'share') openShare(); else openSheet();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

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

  // The list of links changes nothing about the file, so a prepared one stays.
  const backToShare = () => { if (sheet !== 'links') resetResult(); setSheet('share'); };
  useLayer(sharing && sheet !== 'share', backToShare);

  // Moving the canvas into the file's frame and back changes what is drawn.
  const framing = sheet !== 'none';
  useEffect(() => latestPaint.current(), [framing]);

  const need = needs(format);
  /** Pixels of the file for one drawing unit (see exportVideo). */
  const pixels = format === 'gif' && action === 'save' ? 0.75 : 1.5;
  const saveLabel = saving.step === 'busy' ? t('show.saving', { percent: saving.percent })
    : saving.step === 'ready' ? t('show.saveToGallery')
    : saving.step === 'downloaded' ? `${t('show.downloaded')} ✓`
    : need === 'account' && format !== 'film2d' && format !== 'gif' ? t('showSheet.nextProPrice', { price: getDisplayPrices(language).pro[cycle] })
    : need === 'account' ? t('showSheet.nextAccount')
    : need === 'pro' ? t('showSheet.nextPro')
    : format === 'pdf' && !single ? (scopeFor(format, scope) === 'step' ? t('showSheet.savePdfStep', { number: scene + 1 }) : t('showSheet.savePdfPages', { count: show.steps.length }))
    : single || scope === 'film' && !isStillFormat(format) ? t(`showSheet.save.${format}`)
    : t(scopeFor(format, scope) === 'step' ? 'showSheet.saveStep' : 'showSheet.saveSteps', { number: scene + 1 });
  const failed = saving.step === 'failed' ? t(isStillFormat(format) ? 'show.pictureFailed' : 'show.failed') : null;
  const offered = single ? ONE_STEP_FORMATS : FORMATS;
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
      {sheet === 'links' && (
        <SharedLinks paid={canSave25D} onUpgrade={() => onComparePlans(cycle)} onShare={() => setSheet('share')}
          onRevoked={(id) => { if (link?.id === id) { setLink(null); setAddLink(false); setLinkState('idle'); } }} />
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
  const playButton = !single && (
    <button type="button" className="tmc-show-main" data-testid="show-play" onClick={toggle} disabled={state === 'loading'}
      aria-label={playing ? t('bottomSteps.pause') : state === 'ended' ? t('show.again') : t('bottomSteps.play')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'} />
      </svg>
      {!area && (playing ? t('bottomSteps.pause') : state === 'ended' ? t('show.again') : t('bottomSteps.play'))}
    </button>
  );
  const timeline = (
    <>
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
    </>
  );
  return createPortal(
    <div className={inPlace ? 'tmc-show tmc-show-inplace' : 'tmc-show'} role="dialog" tabIndex={-1} ref={dialog} aria-modal={inPlace ? undefined : true} aria-label={t('show.label')} data-testid="show" style={{ '--show-ratio': ratioOfFile, ...(inPlace ? box : undefined) } as CSSProperties} data-state={state} data-sheet={sheet === 'none' ? undefined : sheet}
      data-titled={show.steps.some((s) => s.title) || undefined} data-column={sheet !== 'none' || undefined} data-tall={shape === 'tall' || undefined}
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      <div className="tmc-show-stage">
        <canvas ref={canvas} data-testid="show-canvas" onClick={toggle} />
        {sheet === 'export' && pdfChosen && state !== 'loading' && (
          <PdfPages name={name} steps={show.steps} chosen={single || scopeFor('pdf', scope) === 'steps' ? undefined : scene}
            source={toDraw} shape={shape} draw={framed} assets={assets} />
        )}
        {sheet !== 'none' && !(action === 'save' && format === 'pdf') && (
          <div className="tmc-file-size" data-testid="show-file-size">
            {!single && (
              <button type="button" data-testid="show-preview-play" aria-label={playing ? t('bottomSteps.pause') : t('bottomSteps.play')} onClick={toggle} disabled={state === 'loading'}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'} />
                </svg>
              </button>
            )}
            <p>
              <b>{t(`showSheet.shapes.${shape}`)} {SHAPE_LABEL[shape]}</b>
              <span>{FRAMES[shape].width * pixels} × {FRAMES[shape].height * pixels}</span>
            </p>
          </div>
        )}
      </div>
      <div className="tmc-show-bar" ref={bar}>
        <div>
          {!area && playButton}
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
          <CloseButton corner back={t('common.board')} data-testid="show-close" onClick={close} />
        </div>
      </div>
      {!single && !area && <div className="tmc-show-seek">{timeline}</div>}
      {!single && area && dock && createPortal(<div className="show-dock">{playButton}{timeline}</div>, dock)}
      {inPlace && <ViewTurnButtons inShow />}
      {!playing && state !== 'loading' && show.steps.some((step) => step.title) && (
        <div className="tmc-show-style"><CaptionStylePicker compact /></div>
      )}
      {sharing && (
        <SharePanel name={sheet} gate={sheet === 'share' ? undefined : gate} onBack={backToShare} backLabel={sheet === 'links' ? `← ${t('sharePost.button')}` : undefined} onClose={closeSheet} backName={t(fromBoard.current ? 'common.board' : 'common.show')}
          text={text} onText={setText} flat={flat} single={single} post={post} account={canSave} pro={canSave25D}
          onFlat={(above) => { resetResult(); if (above !== flat) outdateLink(); setFlat(above); if (!single) setState('playing'); }}
          names={named ? names : undefined} onNames={(shown) => { resetResult(); outdateLink(); setNames(shown); }}
          look={look} onLook={(value) => { resetResult(); if (value !== look) outdateLink(); setChosenLook(value); if (!single) setState('playing'); }}
          pitch={turned ?? boardPitch} onPitch={(value) => { resetResult(); if (value !== (turned ?? boardPitch)) outdateLink(); setTurned(value); if (!single) setState('playing'); }}
          page={drillPage}
          link={fromLibrary ? undefined : {
            on: addLink, onToggle: setAddLink, url: linkUrl, live: !!link, state: linkState,
            onCopy: () => void copyLink(), onRevoke: () => void revokeLink(),
            onAll: canSave ? () => setSheet('links') : undefined, count: linkCount,
          }}
          tab={shareTab} onTab={setShareTab}
          onPrepare={doPrepare} onApps={shareToApps} />
      )}
      {sheet === 'export' && !sharing && (
        <ExportPanel tiles={offered.map((what) => ({ format: what, needs: needs(what) }))}
          scenes={single ? undefined : {
            scope: scopeFor(format, scope), stills: isStillFormat(format), onScope: chooseScope, count: show.steps.length, current: scene, onPick: pickScene,
            flat, onFlat: (above) => { resetResult(); setFlat(above); },
          }}
          chosen={format} onChoose={(what) => choose(what)} shape={shape}
          perPage={pdfChosen && !single && scopeFor('pdf', scope) === 'steps' ? { value: perPage, onChange: setPerPage } : undefined}
          look={{ value: look, onChange: (value) => { resetResult(); (format === 'pdf' ? setPdfLook : setChosenLook)(value); } }}
          pitch={format === 'pdf' ? undefined : { value: turned ?? boardPitch, onChange: (value) => { resetResult(); setTurned(value); } }}
          label={saveLabel} busy={saving.step === 'busy'} ready={state !== 'loading'} onSave={doSave} failed={failed} onClose={closeSheet} backName={t(fromBoard.current ? 'common.board' : 'common.show')}
          onShare={saving.step === 'downloaded' || saving.step === 'ready' ? openShare : undefined} />
      )}
      {sheet !== 'none' && sheet !== 'export' && !sharing && (
        <ShowSheet name={sheet} label={t(sheet === 'pro' ? 'showSheet.proTitle' : sheet === 'account' ? 'showSheet.accountTitle' : 'showSheet.title')} onClose={closeSheet} backName={t(fromBoard.current ? 'common.board' : 'common.show')}>
          {gate}
        </ShowSheet>
      )}
      <StageSource ref={assets} steps={fileShow.steps} pitchConfig={fileShow.pitchConfig} pitchSettings={fileShow.pitchSettings} captionStyle={captionStyle} />
    </div>,
    document.body,
  );
}
