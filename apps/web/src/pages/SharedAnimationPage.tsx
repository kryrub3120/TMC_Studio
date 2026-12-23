/**
 * /a/:id — an animation somebody shared. It plays in the view its author chose,
 * and "Open and change" gives the visitor a copy of their own.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@tmc/ui';
import { logger } from '../lib/logger';
import { getSharedAnimation, sharedBoard, type SharedAnimation } from '../lib/sharedAnimations';
import { StepNumbers } from '../stage/ShowSheet';
import { ShowRenderer, type Show } from '../stage/ShowRenderer';
import { StageSource, type StageAssets } from '../stage/StageSource';
import { stepAt } from '../stage/timeline';
import '../stage/show.css';

type Loaded = { state: 'loading' | 'gone' | 'failed' } | { state: 'ok'; shared: SharedAnimation; show: Show };

export default function SharedAnimationPage() {
  const { t, language } = useTranslation();
  const { id = '' } = useParams();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const canvas = useRef<HTMLCanvasElement>(null);
  const assets = useRef<StageAssets>(null);
  const renderer = useRef<ShowRenderer | null>(null);
  const clock = useRef(0);
  const seek = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(() => !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let alive = true;
    void getSharedAnimation(id)
      .then((shared) => {
        if (!alive) return;
        // The copy came over the network: draw only one that is a sound board.
        if (!shared || !sharedBoard(shared.title, shared.show)) return setLoaded({ state: 'gone' });
        document.title = `${shared.title} · TMC Studio`;
        setLoaded({ state: 'ok', shared, show: { ...shared.show, mark: true } });
      })
      .catch((error) => {
        logger.error('Shared animation failed to load:', error);
        if (alive) setLoaded({ state: 'failed' });
      });
    return () => { alive = false; };
  }, [id]);

  const show = loaded.state === 'ok' ? loaded.show : null;
  const flat = loaded.state === 'ok' && loaded.shared.view === 'flat';
  const single = (show?.steps.length ?? 0) < 2;

  const paint = useCallback(() => {
    const node = canvas.current;
    const ctx = node?.getContext('2d');
    if (!node || !ctx || !renderer.current) return;
    const { clientWidth: width, clientHeight: height } = node;
    if (!width || !height) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (node.width !== Math.round(width * ratio) || node.height !== Math.round(height * ratio)) {
      node.width = Math.round(width * ratio);
      node.height = Math.round(height * ratio);
    }
    renderer.current.resize(width, height, ratio);
    setCurrent(stepAt(renderer.current.draw(ctx, clock.current, { flat })));
    if (seek.current) seek.current.value = String(clock.current / renderer.current.timeline.duration);
  }, [flat]);

  useEffect(() => {
    if (!show) return;
    let alive = true;
    void (async () => {
      await Promise.race([
        document.fonts?.load('700 20px Inter', '0123').catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
      await document.fonts?.load('400 40px Anton').catch(() => undefined);
      // Texts measure themselves after the first render of the off-screen board.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!alive || !assets.current) return;
      renderer.current = new ShowRenderer(show, assets.current);
      if (show.steps.length < 2) clock.current = renderer.current.timeline.restAt(0);
      setReady(true);
    })();
    const resized = new ResizeObserver(() => paint());
    if (canvas.current) resized.observe(canvas.current);
    return () => {
      alive = false;
      resized.disconnect();
    };
  }, [show, paint]);

  useEffect(() => {
    if (!ready) return;
    if (!playing || single) {
      paint();
      return;
    }
    let frame = 0;
    let before: number | undefined;
    const tick = (now: number) => {
      clock.current += before === undefined ? 0 : Math.min(50, now - before);
      before = now;
      if (clock.current >= renderer.current!.timeline.duration) clock.current = 0;
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [ready, playing, single, paint]);

  const stopAt = (ms: number) => {
    clock.current = ms;
    setPlaying(false);
    paint();
  };

  if (loaded.state === 'gone' || loaded.state === 'failed') {
    return (
      <main className="tmc-show tmc-shared tmc-shared-empty">
        <h1>{t(loaded.state === 'gone' ? 'sharedPage.goneTitle' : 'sharedPage.failedTitle')}</h1>
        <p>{t(loaded.state === 'gone' ? 'sharedPage.goneText' : 'sharedPage.failedText')}</p>
        <a className="tmc-show-main" href="/">{t('sharedPage.toStudio')}</a>
      </main>
    );
  }

  return (
    <main className="tmc-show tmc-shared" data-testid="shared-page" data-ready={ready || undefined}>
      <header>
        <a href="/" aria-label={t('sharedPage.toStudio')}><img src="/brand/mark-on-dark.svg" alt="" width="36" height="36" /></a>
        <h1>{loaded.state === 'ok' ? loaded.shared.title : ''}</h1>
        <a data-testid="shared-report" href={`mailto:support@tacticsmadeclear.store?subject=${encodeURIComponent(`${t('sharedPage.report')}: /a/${id}`)}`}>{t('sharedPage.report')}</a>
        <button type="button" className="tmc-show-main" data-testid="shared-open" disabled={loaded.state !== 'ok'}
          onClick={() => window.location.assign(`/import/shared/${id}?lang=${language}`)}>
          {t('sharedPage.open')}
        </button>
      </header>
      <div className="tmc-shared-stage">
        <canvas ref={canvas} data-testid="shared-canvas" onClick={() => !single && setPlaying((value) => !value)} />
        {loaded.state === 'loading' && <p role="status">{t('sharedPage.loading')}</p>}
      </div>
      {show && !single && (
        <footer>
          <button type="button" data-testid="shared-play" disabled={!ready} onClick={() => setPlaying((value) => !value)}>
            {playing ? t('bottomSteps.pause') : t('bottomSteps.play')}
          </button>
          <StepNumbers count={show.steps.length} current={current} testId="shared-step" disabled={!ready}
            onPick={(index) => renderer.current && stopAt(renderer.current.timeline.restAt(index))} />
          <input ref={seek} type="range" min="0" max="1" step="any" defaultValue="0" aria-label={t('show.seek')} disabled={!ready}
            onInput={(event) => renderer.current && stopAt(event.currentTarget.valueAsNumber * renderer.current.timeline.duration)} />
        </footer>
      )}
      {show && <StageSource ref={assets} steps={show.steps} pitchConfig={show.pitchConfig} pitchSettings={show.pitchSettings} />}
    </main>
  );
}
