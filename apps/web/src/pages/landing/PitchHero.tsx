/**
 * The top of the home page: a small pitch the visitor can try before opening
 * the editor. It is one SVG and loads nothing from the editor.
 */
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useTranslation } from '@tmc/ui';
import { LocalizedLink as Link } from '../../components/LocalizedLink';
import {
  clampTarget, DEFAULT_TARGET, DEMO_END, demoPath, frameAt, runBend, START, type DemoId, type Point,
} from '../../lib/pitchDemo';

const COLORS = {
  h: ['#e23140', '#8f1822'],
  a: ['#3f7cf0', '#1f489c'],
  g: ['#f47a1c', '#a34a08'],
} as const;

const stillPreferred = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Player({ id }: { id: DemoId }) {
  const [fill, dark] = COLORS[id[0] as keyof typeof COLORS];
  return (
    <>
      <g strokeLinecap="round" fill="none">
        <path d="M-16-6Q-30-8-27-25M16-6Q30-8 27-25" stroke={dark} strokeWidth="8" />
        <circle cx="-27" cy="-26" r="4.5" fill="#fff" />
        <circle cx="27" cy="-26" r="4.5" fill="#fff" />
      </g>
      <circle className="tmc-pitch-side" cy="8" r="20" fill={dark} />
      <circle r="20" fill={fill} stroke="#fff" strokeWidth="2.5" />
      <text y="7.5" textAnchor="middle" className="tmc-pitch-number">{Number(id.slice(1))}</text>
    </>
  );
}

export function PitchHero({ header }: { header: ReactNode }) {
  const { t, language } = useTranslation();
  const svg = useRef<SVGSVGElement>(null);
  const seven = useRef<SVGGElement>(null);
  const frameRequest = useRef(0);
  const dragging = useRef(false);
  const [target, setTarget] = useState<Point>(DEFAULT_TARGET);
  const [seconds, setSeconds] = useState(0);
  const [idle, setIdle] = useState(true);
  const [tilted, setTilted] = useState(false);
  /** 0 = drag the seven, 1 = the move plays, 2 = watch it in 2.5D, 3 = all done. */
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = useRef<HTMLDivElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);

  const stop = () => cancelAnimationFrame(frameRequest.current);
  useEffect(() => () => cancelAnimationFrame(frameRequest.current), []);

  const play = (reached = 2) => {
    stop();
    setIdle(false);
    setTouched(true);
    if (stillPreferred()) {
      setSeconds(DEMO_END);
      setStep(reached);
      return;
    }
    setStep((previous) => Math.max(previous, 1));
    const began = performance.now();
    const tick = (now: number) => {
      const passed = Math.min(DEMO_END, (now - began) / 1000);
      setSeconds(passed);
      if (passed < DEMO_END) frameRequest.current = requestAnimationFrame(tick);
      else setStep(reached);
    };
    frameRequest.current = requestAnimationFrame(tick);
  };

  const reset = () => {
    stop();
    setSeconds(0);
    setIdle(true);
  };

  // A finger on the seven moves it; anywhere else it scrolls the page. Some
  // browsers ignore touch-action inside an SVG, so the scroll is stopped here.
  useEffect(() => {
    const node = seven.current;
    if (!node) return;
    const block = (event: TouchEvent) => event.preventDefault();
    node.addEventListener('touchstart', block, { passive: false });
    return () => node.removeEventListener('touchstart', block);
  }, []);

  const pointOf = (event: ReactPointerEvent): Point => {
    const box = svg.current!.getBoundingClientRect();
    return clampTarget([
      ((event.clientX - box.left) / box.width) * 680,
      ((event.clientY - box.top) / box.height) * 540,
    ]);
  };

  const [dragPoint, setDragPoint] = useState<Point | null>(null);

  const release = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setDragPoint(null);
    play();
  };

  const frame = frameAt(seconds, target);
  const places: Record<DemoId, Point> = dragPoint ? { ...frame.players, h7: dragPoint } : frame.players;
  const bend = runBend(START.h7, target);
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
        </div>

        <div className={`tmc-pitch${tilted ? ' is-tilted' : ''}`} data-testid="hero-pitch" data-seven={`${target[0]},${target[1]}`}>
          <svg ref={svg} viewBox="0 0 680 540" role="group" aria-label={t('landing.hero.boardLabel')}>
            <defs><clipPath id="tmc-grass-clip"><rect width="680" height="540" rx="10" /></clipPath></defs>
            <g clipPath="url(#tmc-grass-clip)">
              {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} y={i * 90} width="680" height="90" fill={i % 2 ? '#349942' : '#2f913c'} />)}
            </g>
            <g fill="none" stroke="#fff" strokeWidth="3" opacity="0.9">
              <path d="M8 540V40H672V540" />
              <path d="M138 40V205H542V40M248 40V95H432V40M268 205a80 80 0 0 0 144 0" />
              <circle cx="340" cy="150" r="2" fill="#fff" />
              <path d="M303 40V14H377V40" strokeWidth="5" />
            </g>
            {idle && (
              <g fill="none" stroke="#ffd60a" aria-hidden="true">
                <path d={`M${START.h7[0]} ${START.h7[1] - 24}Q${bend[0]} ${bend[1]} ${target[0] + 2} ${target[1] + 14}`} strokeWidth="5" strokeDasharray="11 9" />
                <circle cx={target[0]} cy={target[1]} r="20" strokeWidth="4" strokeDasharray="8 6" />
              </g>
            )}
            {(Object.keys(START) as DemoId[]).map((id) => {
              const [x, y] = places[id];
              const own = id === 'h7';
              return (
                <g
                  key={id}
                  ref={own ? seven : undefined}
                  transform={`translate(${x} ${y})`}
                  {...(own ? {
                    className: 'tmc-pitch-grab',
                    tabIndex: 0,
                    role: 'button',
                    'aria-label': t('landing.hero.sevenLabel'),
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
                        setTarget(([tx, ty]) => clampTarget([tx + move[0], ty + move[1]]));
                      } else if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        play();
                      }
                    },
                  } : {})}
                >
                  {own && idle && <circle r="34" fill="none" stroke="#ffd60a" strokeWidth="4" />}
                  {own && <circle r="44" fill="transparent" />}
                  <Player id={id} />
                </g>
              );
            })}
            <g transform={`translate(${frame.ball[0]} ${frame.ball[1]})`} pointerEvents="none">
              <circle r="9" fill="#fff" stroke="#101d26" strokeWidth="2" />
              <circle r="3.5" fill="#101d26" />
            </g>
            <text x="340" y="300" textAnchor="middle" className="tmc-pitch-goal" opacity={frame.goal} aria-hidden="true">{t('landing.hero.goal')}</text>
          </svg>
          <div className="tmc-pitch-bar">
            <button type="button" onClick={() => play()}>{t('landing.hero.play')}</button>
            <button type="button" aria-pressed={!tilted} onClick={() => setTilted(false)}>{t('landing.hero.top')}</button>
            <button type="button" aria-pressed={tilted} onClick={() => { setTilted(true); play(3); }}>{t('landing.hero.tilt')}</button>
            <button ref={saveButton} type="button" className="is-save" aria-haspopup="dialog" onClick={() => setSaving(true)}>{t('landing.hero.save')}</button>
          </div>
          {saving && (
            <div ref={save} className="tmc-save" role="dialog" aria-label={t('landing.save.title')}
              onKeyDown={(event) => { if (event.key === 'Escape') closeSave(); }}>
              <button type="button" className="tmc-save-close" aria-label={t('landing.save.close')} onClick={closeSave}>×</button>
              <b>{t('landing.save.title')}</b>
              <span>{t('landing.save.body')}</span>
              <div>
                <Link to={demoPath(target, language)} className="tmc-btn">{t('landing.save.free')}</Link>
                <Link to={`${demoPath(target, language)}&upgrade=pro`} className="tmc-btn is-ghost">{t('landing.save.pro')}</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
