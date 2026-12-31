/**
 * The top of the home page: a small pitch the visitor can try before opening
 * the editor. It is one SVG and loads nothing from the editor.
 */
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useTranslation } from '@tmc/ui';
import { LocalizedLink as Link } from '../../components/LocalizedLink';
import { track, EVENTS } from '../../lib/analytics';
import {
  clampTarget, DEFAULT_TARGET, DEMO_END, DEMO_WORDS, demoPath, FOUR, frameAt, GAP, LOOK, START, VIEW, type DemoId, type Point,
} from '../../lib/pitchDemo';

/** The fill, the side seen in 2.5D and the number. */
const COLORS = {
  h: [LOOK.home, '#94a3b8', LOOK.homeInk],
  o: [LOOK.away, '#6b0a24', LOOK.awayInk],
  h1: [LOOK.homeKeeper, '#a16207', LOOK.homeInk],
  o1: [LOOK.awayKeeper, '#46158f', LOOK.awayInk],
} as const;
/** The film plays once by itself, then the ten waits for the visitor. */
const INTRO_AFTER = 1200;
const INTRO_REST = 1600;

const stillPreferred = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** `turn` = degrees; the player looks at the ball. */
function Player({ id, turn }: { id: DemoId; turn: number }) {
  const [fill, dark, ink] = COLORS[id === 'h1' || id === 'o1' ? id : id[0] as 'h' | 'o'];
  return (
    <>
      <g strokeLinecap="round" fill="none" transform={`rotate(${turn})`}>
        <path d="M-14-5Q-25-7-22-21M14-5Q25-7 22-21" stroke={fill} strokeWidth="7" />
        <circle cx="-22" cy="-22" r="4" fill="#fff" />
        <circle cx="22" cy="-22" r="4" fill="#fff" />
      </g>
      <circle className="tmc-pitch-side" cy="7" r="18" fill={dark} />
      <circle r="18" fill={fill} stroke={id[0] === 'h' ? '#94a3b8' : '#fff'} strokeWidth="2" />
      <text y="7.5" textAnchor="middle" className="tmc-pitch-number" fill={ink}>{Number(id.slice(1))}</text>
    </>
  );
}

const turnTo = ([x, y]: Point, [bx, by]: Point) => Math.round((Math.atan2(by - y, bx - x) * 180) / Math.PI + 90);

export function PitchHero({ header }: { header: ReactNode }) {
  const { t, language } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const ten = useRef<SVGGElement>(null);
  const frameRequest = useRef(0);
  const dragging = useRef(false);
  const [target, setTarget] = useState<Point>(DEFAULT_TARGET);
  const [seconds, setSeconds] = useState(0);
  const [idle, setIdle] = useState(true);
  const [tilted, setTilted] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** 0 = drag the ten, 1 = the move plays, 2 = watch it in 2.5D, 3 = all done. */
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = useRef<HTMLDivElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);

  const intro = useRef(0);

  const stop = () => {
    window.clearTimeout(intro.current);
    cancelAnimationFrame(frameRequest.current);
    setPlaying(false);
  };

  /** The whole move from the start; `ended` runs after the goal. */
  const run = (ended: () => void) => {
    setIdle(false);
    setPlaying(true);
    const began = performance.now();
    const tick = (now: number) => {
      const passed = Math.max(0, Math.min(DEMO_END, (now - began) / 1000));
      setSeconds(passed);
      if (passed < DEMO_END) frameRequest.current = requestAnimationFrame(tick);
      else {
        setPlaying(false);
        ended();
      }
    };
    frameRequest.current = requestAnimationFrame(tick);
  };

  const play = (reached = 2) => {
    stop();
    setTouched(true);
    if (stillPreferred()) {
      setIdle(false);
      setSeconds(DEMO_END);
      setStep(reached);
      return;
    }
    setStep((previous) => Math.max(previous, 1));
    run(() => setStep(reached));
  };

  const reset = () => {
    stop();
    setSeconds(0);
    setIdle(true);
  };

  // The move is shown once, in 2.5D, before anyone touches the pitch.
  useEffect(() => {
    if (!stillPreferred()) {
      intro.current = window.setTimeout(() => {
        setTilted(true);
        run(() => {
          intro.current = window.setTimeout(() => {
            setTilted(false);
            reset();
          }, INTRO_REST);
        });
      }, INTRO_AFTER);
    }
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  // A finger on the ten moves it; anywhere else it scrolls the page. Some
  // browsers ignore touch-action inside an SVG, so the scroll is stopped here.
  useEffect(() => {
    const node = ten.current;
    if (!node) return;
    const block = (event: TouchEvent) => event.preventDefault();
    node.addEventListener('touchstart', block, { passive: false });
    return () => node.removeEventListener('touchstart', block);
  }, []);

  const pointOf = (event: ReactPointerEvent): Point => {
    const box = svg.current!.getBoundingClientRect();
    return clampTarget([
      VIEW.x + ((event.clientX - box.left) / box.width) * VIEW.width,
      VIEW.y + ((event.clientY - box.top) / box.height) * VIEW.height,
    ]);
  };

  const [dragPoint, setDragPoint] = useState<Point | null>(null);

  /** Counted once a visit. */
  const moved = useRef(false);
  const noteMove = () => {
    if (moved.current) return;
    moved.current = true;
    track(EVENTS.DEMO_MOVED);
  };

  const release = () => {
    if (!dragging.current) return;
    dragging.current = false;
    noteMove();
    setDragPoint(null);
    play();
  };

  const frame = frameAt(seconds, target);
  const places: Record<DemoId, Point> = dragPoint ? { ...frame.players, h10: dragPoint } : frame.players;
  const openPath = touched ? demoPath(target, language) : '/board';

  const closeSave = () => {
    setSaving(false);
    saveButton.current?.focus();
  };
  useEffect(() => {
    if (saving) save.current?.querySelector<HTMLAnchorElement>('a')?.focus();
  }, [saving]);

  const steps = [t('landing.hero.step1'), t('landing.hero.step2'), t('landing.hero.step3')];

  return (
    <section className="tmc-grass" aria-labelledby="hero-title">
      {header}
      <div className="tmc-hero">
        <div>
          <h1 id="hero-title" className="tmc-display">{t('landing.hero.title')}</h1>
          <p className="tmc-lead">{t('landing.hero.lead')}</p>
          <ol className="tmc-steps">
            {steps.map((label, index) => (
              <li key={label} className={index < step ? 'is-done' : index === step ? 'is-on' : ''}>
                <i aria-hidden="true">{index + 1}</i>{label}
              </li>
            ))}
          </ol>
          <div className="tmc-hero-cta">
            <Link to={openPath} className="tmc-btn">{t('landing.hero.openFull')}</Link>
          </div>
          <p className="tmc-free">{t('landing.hero.free')}</p>
          <a href="#author" className="tmc-by">
            <img src="/landing/krystian.webp" width={44} height={44} alt="" />
            <span>{t('landing.hero.author')}</span>
          </a>
        </div>

        <div className={`tmc-pitch${tilted ? ' is-tilted' : ''}`} data-testid="hero-pitch" data-ten={`${target[0]},${target[1]}`}>
          <svg ref={svg} viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} role="group" aria-label={t('landing.hero.boardLabel')}>
            <defs><clipPath id="tmc-grass-clip"><rect width={VIEW.width} height={VIEW.height} rx="10" /></clipPath></defs>
            <g clipPath="url(#tmc-grass-clip)">
            <g transform={`translate(${-frame.view} ${-VIEW.y})`}>
            <rect width="1130" height="760" fill={LOOK.grass} />
            {Array.from({ length: 7 }, (_, i) => <rect key={i} x={40 + i * 150} width="75" height="760" fill={LOOK.stripe} />)}
            <g fill="none" stroke="#fff" strokeWidth="2.5" opacity="0.6">
              <path d="M40 40H1090V720H40ZM565 40V720" />
              <circle cx="565" cy="380" r="91.5" />
              <path d="M40 178H205V582H40M40 288H95V472H40M205 307a91.5 91.5 0 0 1 0 146M1090 178H925V582H1090M1090 288H1035V472H1090M925 307a91.5 91.5 0 0 0 0 146" />
              <path d="M40 343H18V417H40M1090 343H1112V417H1090" strokeWidth="4" />
            </g>
            <rect x={GAP[0]} y={GAP[1]} width={GAP[2]} height={GAP[3]} fill={LOOK.light} fillOpacity="0.2" stroke={LOOK.light} strokeWidth="3" strokeDasharray="10 8" opacity={idle ? 0.7 : frame.gap} />
            <polyline points={FOUR.map((id) => places[id].join()).join(' ')} fill="none" stroke={LOOK.light} strokeWidth="4" opacity={frame.four} />
            {idle && (
              <g fill="none" stroke={LOOK.light} aria-hidden="true">
                <path d={`M${START.h10[0]} ${START.h10[1]}L${target[0]} ${target[1]}`} strokeWidth="5" strokeDasharray="11 9" />
                <circle cx={target[0]} cy={target[1]} r="20" strokeWidth="4" strokeDasharray="8 6" />
              </g>
            )}
            {(Object.keys(START) as DemoId[]).map((id) => {
              const [x, y] = places[id];
              const own = id === 'h10';
              return (
                <g
                  key={id}
                  ref={own ? ten : undefined}
                  transform={`translate(${x} ${y})`}
                  {...(own ? {
                    className: 'tmc-pitch-grab',
                    tabIndex: 0,
                    role: 'button',
                    'aria-label': t('landing.hero.tenLabel'),
                    onPointerDown: (event: ReactPointerEvent<SVGGElement>) => {
                      event.preventDefault();
                      reset();
                      setTilted(false);
                      dragging.current = true;
                      event.currentTarget.setPointerCapture(event.pointerId);
                    },
                    onPointerMove: (event: ReactPointerEvent) => {
                      if (!dragging.current) return;
                      const point = pointOf(event);
                      setTarget(point);
                      setDragPoint(point);
                    },
                    onPointerUp: release,
                    onPointerCancel: release,
                    onKeyDown: (event: ReactKeyboardEvent) => {
                      const move = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[event.key];
                      if (move) {
                        event.preventDefault();
                        reset();
                        setTouched(true);
                        noteMove();
                        setTarget(([tx, ty]) => clampTarget([tx + move[0], ty + move[1]]));
                      } else if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        play();
                      }
                    },
                  } : {})}
                >
                  {own && idle && <circle className="tmc-pitch-call" r="34" fill="none" stroke={LOOK.light} strokeWidth="4" />}
                  {own && <circle r="52" fill="transparent" />}
                  <Player id={id} turn={turnTo([x, y], frame.ball)} />
                </g>
              );
            })}
            <g transform={`translate(${frame.ball[0]} ${frame.ball[1]})`} pointerEvents="none">
              <circle r="9" fill="#fff" stroke="#101d26" strokeWidth="2" />
              <circle r="3.5" fill="#101d26" />
            </g>
            </g>
            </g>
            <text x="390" y="340" textAnchor="middle" className="tmc-pitch-goal" opacity={frame.goal} aria-hidden="true">{t('landing.hero.goal')}</text>
          </svg>
          <p className="tmc-pitch-caption" aria-hidden="true"><span>{t(`landing.demo.${DEMO_WORDS[frame.step]}`)}</span></p>
          <div className="tmc-pitch-bar">
            <button type="button" onClick={() => (playing ? reset() : play())}>{t(playing ? 'landing.hero.stop' : 'landing.hero.play')}</button>
            <button type="button" aria-pressed={!tilted} onClick={() => setTilted(false)}>{t('landing.hero.top')}</button>
            <button type="button" aria-pressed={tilted} onClick={() => { setTilted(true); play(3); }}>{t('landing.hero.tilt')}</button>
            <button ref={saveButton} type="button" className="is-save" aria-haspopup="dialog" onClick={() => { stop(); setSaving(true); track(EVENTS.DEMO_SAVE_OPENED); }}>{t('landing.hero.save')}</button>
          </div>
          {saving && (
            <div ref={save} className="tmc-save" role="dialog" aria-label={t('landing.save.title')}
              onKeyDown={(event) => { if (event.key === 'Escape') closeSave(); }}>
              <button type="button" className="tmc-save-close" aria-label={t('landing.save.close')} onClick={closeSave}>×</button>
              <b>{t('landing.save.title')}</b>
              <span>{t('landing.save.body')}</span>
              <div>
                <Link to={`${demoPath(target, language)}&save=film2d`} className="tmc-btn" onClick={() => track(EVENTS.DEMO_SAVE_CHOSEN, { format: 'film2d' })}>{t('landing.save.free')}</Link>
                <Link to={`${demoPath(target, language)}&save=film25`} className="tmc-btn is-ghost" onClick={() => track(EVENTS.DEMO_SAVE_CHOSEN, { format: 'film25' })}>{t('landing.save.pro')}</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
