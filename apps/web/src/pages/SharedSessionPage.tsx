/** /s/:id — a training session somebody shared: the day, the exercises and their drawings, to look at only. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@tmc/ui';
import { logger } from '../lib/logger';
import { sharedBoard, type SharedShow } from '../lib/sharedAnimations';
import { getSharedSession, type SessionCopy, type SharedSessionItem } from '../lib/sharedSessions';
import { ShowRenderer } from '../stage/ShowRenderer';
import { StageSource, type StageAssets } from '../stage/StageSource';

type Loaded = { state: 'loading' | 'gone' | 'failed' } | { state: 'ok'; title: string; session: SessionCopy };

const button = 'flex min-h-11 items-center justify-center rounded-2xl bg-surface2 px-4 text-sm font-semibold';
const OURS = /^https:\/\/(rondopedia|throwinpedia|defensopedia)\.com\//;

/** One drawing, from above; an animation plays when asked to. */
function Drawing({ show, name }: { show: SharedShow; name: string }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef<StageAssets>(null);
  const clock = useRef<number | undefined>(undefined);
  const [ready, setReady] = useState<ShowRenderer>();
  const [playing, setPlaying] = useState(false);
  const full = useMemo(() => ({ ...show, mark: true }), [show]);
  const moves = show.steps.length > 1;

  const paint = useMemo(() => () => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !ready || !node.clientWidth) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const [width, height] = [node.clientWidth, node.clientHeight];
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
    }
    ready.resize(width, height, ratio);
    ready.draw(ctx, clock.current ?? ready.timeline.restAt(0), { flat: true, intro: false });
  }, [ready]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await Promise.race([
        document.fonts?.load('700 20px Inter', '0123').catch(() => undefined),
        new Promise(resolve => setTimeout(resolve, 1500)),
      ]);
      // Texts measure themselves after the first render of the off-screen board.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (alive && assets.current) setReady(new ShowRenderer(full, assets.current));
    })();
    return () => { alive = false; };
  }, [full]);

  useEffect(() => {
    paint();
    if (!canvas.current) return;
    const resized = new ResizeObserver(paint);
    resized.observe(canvas.current);
    return () => resized.disconnect();
  }, [paint]);

  useEffect(() => {
    if (!playing || !ready) return;
    let frame = 0;
    let before: number | undefined;
    const tick = (now: number) => {
      const at = (clock.current ?? 0) + (before === undefined ? 0 : Math.min(50, now - before));
      clock.current = at >= ready.timeline.duration ? 0 : at;
      before = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, ready, paint]);

  const upright = show.pitchSettings.orientation === 'portrait';
  return (
    <>
      <canvas ref={canvas} role="img" aria-label={name} data-testid="session-drawing" data-ready={ready ? true : undefined}
        className={`w-full rounded-xl ${upright ? 'mx-auto aspect-[68/105] max-w-xs' : 'aspect-[105/68]'}`} />
      {moves && (
        <button type="button" className={button} disabled={!ready} onClick={() => setPlaying(value => !value)}>
          {playing ? t('bottomSteps.pause') : t('bottomSteps.play')}
        </button>
      )}
      <StageSource ref={assets} steps={show.steps} pitchConfig={show.pitchConfig} pitchSettings={show.pitchSettings} captionStyle={show.captionStyle} />
    </>
  );
}

function Exercise({ item, number }: { item: SharedSessionItem; number: number }) {
  const { t } = useTranslation();
  // The copy came over the network: draw only one that is a sound board.
  const show = useMemo(() => item.show && sharedBoard(item.name, item.show) ? item.show : undefined, [item]);
  const { library } = item;
  return (
    <li data-testid="session-page-item" className="flex flex-col gap-3 rounded-3xl border border-border bg-surface p-4">
      <div className="flex items-baseline gap-3">
        <h2 className="min-w-0 flex-1 break-words text-lg font-bold">{number}. {item.name}</h2>
        <b className="whitespace-nowrap">{item.minutes} min</b>
      </div>
      {item.note && <p className="whitespace-pre-wrap break-words text-sm text-muted">{item.note}</p>}
      {show && <Drawing show={show} name={item.name} />}
      {library?.url && OURS.test(library.url) && (
        <>
          <p className="text-sm text-muted">{t('sessionPage.library', { site: library.site ?? '' })}</p>
          <a className={button} href={library.url} target="_blank" rel="noreferrer">{t('sessionPage.open', { site: library.site ?? '' })}</a>
        </>
      )}
    </li>
  );
}

export default function SharedSessionPage() {
  const { t, language } = useTranslation();
  const { id = '' } = useParams();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });

  useEffect(() => {
    let alive = true;
    void getSharedSession(id)
      .then(found => {
        if (!alive) return;
        if (!found) return setLoaded({ state: 'gone' });
        document.title = `${found.title} · TMC Studio`;
        setLoaded({ state: 'ok', ...found });
      })
      .catch(error => {
        logger.error('Shared session failed to load:', error);
        if (alive) setLoaded({ state: 'failed' });
      });
    return () => { alive = false; };
  }, [id]);

  if (loaded.state !== 'ok') {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-bg p-6 text-center text-text">
        {loaded.state === 'loading' ? <p role="status">{t('sessionPage.loading')}</p> : <>
          <h1 className="text-xl font-bold">{t(loaded.state === 'gone' ? 'sharedPage.goneTitle' : 'sessionPage.failedTitle')}</h1>
          <p className="max-w-md text-muted">{t(loaded.state === 'gone' ? 'sharedPage.goneText' : 'sharedPage.failedText')}</p>
          <a className={button} href="/">{t('sharedPage.toStudio')}</a>
        </>}
      </main>
    );
  }

  const { title, session } = loaded;
  const day = new Date(`${session.date}T00:00`);
  const when = [
    Number.isNaN(day.getTime()) ? '' : day.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    session.time, session.place, `${session.minutes} min`,
  ].filter(Boolean).join(' · ');

  return (
    // The app keeps the body still, so the page scrolls in itself.
    <main data-testid="session-page" className="fixed inset-0 overflow-y-auto bg-bg text-text">
      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))]">
        <header className="flex items-center gap-3">
          <a href="/" aria-label={t('sharedPage.toStudio')} className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1220]">
            <img src="/brand/mark-on-dark.svg" alt="" width="32" height="32" />
          </a>
          <span className="flex-1 font-bold">TMC Studio</span>
          <a data-testid="session-page-report" className="flex min-h-11 items-center px-2 text-sm text-muted underline underline-offset-4"
            href={`mailto:legal@tacticsmadeclear.store?subject=${encodeURIComponent(`${t('sharedPage.report')}: /s/${id}`)}`}>{t('sharedPage.report')}</a>
        </header>
        <div>
          <h1 className="break-words text-3xl font-extrabold">{title}</h1>
          <p className="mt-1 text-muted first-letter:uppercase">{when}</p>
        </div>
        <ol className="flex flex-col gap-4">
          {session.items.map((item, index) => <Exercise key={index} item={item} number={index + 1} />)}
        </ol>
        <a href="/" className="mx-auto flex min-h-[52px] w-full max-w-md items-center justify-center rounded-full bg-accent px-6 font-bold text-bg">{t('sessionPage.make')}</a>
      </div>
    </main>
  );
}
