/**
 * Everything a coach needs to animate without leaving Focus: play, moves,
 * and quick switches for arms and vision.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { isDefaultStepName, isPlayerElement, isTextElement, isZoneElement, type Position } from '@tmc/core';
import { scrollHorizontalStrip, useTranslation, useLayer } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { subscribeToProgress } from '../../store/usePlaybackStore';
import { StepOptions } from './StepOptions';
import { useUIStore } from '../../store/useUIStore';
import { CaptionForm } from './CaptionForm';
import { titleVars } from './CaptionStylePicker';
import { openCaptionEditor, stepCaption } from './captionEditor';
import { confirmRemoveMove } from './removeMove';
import { nextOutlineColor, useEffectPanel } from './effectPanel';
import { teamOf } from './pickPlayer';
import { toggleVision, visionShown } from './vision';

const ICONS = {
  arms: 'M12 8.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4M3 9.5q3 5 9 5t9-5M12 14.5V21',
  vision: 'M2.5 12Q12 0 21.5 12 12 24 2.5 12M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6',
  outline: 'M12 4 20 10 17 19 6 18 4 9ZM12 4h.01M20 10h.01M17 19h.01M6 18h.01M4 9h.01',
  caption: 'M3 5h18v14H3zM6.5 15.5h11',
  area: 'M8 8h8v8H8zM3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4',
  text: 'M4 4h16v11h-8l-5 5v-5H4zM8 8h8M8 11.5h5',
};

function EffectIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
  );
}

/** Where the vision shown in this step applies, and whether it turns apart from the body. */
export function VisionScope({ head, collapsed }: { head?: ReactNode; collapsed?: boolean }) {
  const { t } = useTranslation();
  const settings = useBoardStore((s) => s.document.playerOrientationSettings);
  const steps = useBoardStore((s) => s.document.steps);
  const index = useBoardStore((s) => s.currentStepIndex);
  const elements = useBoardStore((s) => s.elements);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const players = elements.filter(isPlayerElement);
  const chosen = players.filter((p) => selectedIds.includes(p.id));
  const seeing = (chosen.length ? chosen : players).filter((p) => p.showVision !== false).map((p) => p.id);
  if (!settings?.enabled || !settings.showVision || seeing.length === 0) return null;
  const board = useBoardStore.getState();
  const everywhere = steps.every((step, i) => (i === index ? elements : step.elements).every((e) =>
    !isPlayerElement(e) || !seeing.includes(e.id) || (steps.length > 1 ? e.showVision !== false : e.showVision === undefined)));
  return (
    <div className="coach-pill coach-group" data-testid="cloud-vision">
      {head}
      {!collapsed && <>
      <button type="button" data-testid="motion-vision-all" aria-pressed={everywhere}
        onClick={() => {
          board.showVision(seeing, !everywhere, 'all');
          if (everywhere) board.showVision(seeing, true, 'step');
        }}>
        {t('motionBar.allSteps')}
      </button>
      <button type="button" data-testid="motion-separate" aria-pressed={!!settings.separateVision}
        data-tip={t('motionBar.separateHint')}
        onClick={() => board.updatePlayerOrientationSettings({ separateVision: !settings.separateVision })}>
        {t('motionBar.separate')}
      </button>
      </>}
    </div>
  );
}

/** Opens the effects from the bottom bar of the board. */
export function EffectsButton() {
  const { t } = useTranslation();
  const { isBarOpen, toggleBar } = useEffectPanel();
  useLayer(isBarOpen, () => useEffectPanel.getState().toggleBar());
  return (
    <button type="button" data-testid="open-effects" aria-pressed={isBarOpen} onClick={toggleBar}
      className="mr-1 h-7 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-text hover:bg-surface2 aria-pressed:bg-accent aria-pressed:text-slate-950 [@media(pointer:coarse)]:h-11">
      {t('effects.open')}
    </button>
  );
}

/** How far the animation on the board has got, without rendering the bar again. */
function PlaybackProgress({ step, steps }: { step: number; steps: number }) {
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => subscribeToProgress((progress) => {
    if (line.current) line.current.style.transform = `scaleX(${(step + progress) / steps})`;
  }), [step, steps]);
  return <span className="coach-progress" aria-hidden="true"><span ref={line} /></span>;
}

/** The caption of this step as the show will write it; a tap changes it. */
export function StepTitle() {
  const { t } = useTranslation();
  const name = useBoardStore((s) => s.document.steps[s.currentStepIndex]?.name);
  const style = useBoardStore((s) => s.document.captionStyle);
  const titleLook = useBoardStore((s) => s.document.steps[s.currentStepIndex]?.titleLook);
  const printed = useUIStore((s) => s.isPrintMode);
  if (isDefaultStepName(name)) return null;
  return (
    <button type="button" className="coach-title on-pitch" data-testid="step-title" data-touch-layer="" data-align={style?.align} style={titleVars(style, titleLook)} data-print={printed || undefined} data-tip={t('motionBar.nameStep')}
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onClick={() => { useUIStore.getState().pause(); stepCaption.edit?.(); }}
      onContextMenu={(e) => {
        e.preventDefault();
        useEffectPanel.getState().pick({ shape: 'caption', x: e.clientX, y: e.clientY });
      }}>
      {name}
    </button>
  );
}

export function MotionBar({ dismissTools, center, stepArrows = false, effectsOnly = false }: {
  dismissTools: () => void;
  /** The middle of what is on the screen, on the board. */
  center: Position;
  /** Without playback and moves, where the board has its own bar for them. */
  effectsOnly?: boolean;
  stepArrows?: boolean;
}) {
  const { t } = useTranslation();
  const isPlaying = useUIStore((s) => s.isPlaying);
  const steps = useBoardStore((s) => s.document.steps);
  const index = useBoardStore((s) => s.currentStepIndex);
  const settings = useBoardStore((s) => s.document.playerOrientationSettings);
  const elements = useBoardStore((s) => s.elements);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const active = useRef<HTMLButtonElement>(null);
  const arms = !!settings?.enabled && settings.showArms;
  const players = elements.filter(isPlayerElement);
  const chosen = players.filter((p) => selectedIds.includes(p.id));
  const vision = useBoardStore(visionShown);
  const board = useBoardStore.getState();
  const ui = useUIStore.getState();

  const step = steps[index];
  const caption = isDefaultStepName(step?.name) ? '' : step.name;
  const [draft, setDraft] = useState<string | null>(null);
  useEffect(() => {
    const button = active.current;
    const strip = button?.parentElement;
    if (!button || !strip) return;
    const reveal = () => {
      const row = strip.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.left < row.left) strip.scrollLeft += item.left - row.left;
      else if (item.right > row.right) strip.scrollLeft += item.right - row.right;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [index, steps.length, effectsOnly]);

  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const endDrag = () => { setDragged(null); setOver(null); };
  const move = (from: number, to: number) => {
    dismissTools();
    if (isPlaying) ui.pause();
    board.moveStep(from, to);
  };

  const lastPress = useRef<{ step: number; time: number } | null>(null);
  const captionInput = useRef<{ focus: () => void }>(null);
  const editCaption = () => openCaptionEditor(() => setDraft(caption), captionInput);
  useEffect(() => {
    stepCaption.edit = editCaption;
    return () => { stepCaption.edit = null; };
  });
  const saveCaption = (text: string) => {
    if (text !== caption) board.renameStep(index, text);
    setDraft(null);
  };
  const { panel, open: openPanel } = useEffectPanel();
  const outlined = !!step?.outline?.length || !!step?.outlines?.length;
  const toggleOutline = () => {
    if (panel?.kind === 'outline') return openPanel(null);
    // A formation stays selected after it is placed; that is the team, not a choice of players.
    const wholeTeam = teamOf(elements).every((id) => selectedIds.includes(id));
    if (chosen.length > 1 && !wholeTeam) {
      const outlines = step?.outlines ?? [];
      board.setStepOutlines([...outlines, { players: chosen.map((p) => p.id), color: nextOutlineColor(outlines) }]);
    } else if (!outlined) board.setStepOutline(teamOf(elements));
    openPanel({ kind: 'outline', active: null });
  };
  const toggleText = () => {
    if (panel?.kind === 'text') {
      // Words being typed are kept.
      document.querySelector<HTMLFormElement>('[data-testid="motion-caption-form"]')?.requestSubmit();
      return openPanel(null);
    }
    const one = selectedIds.length === 1 ? elements.find((e) => e.id === selectedIds[0]) : undefined;
    const write = !one || !(isPlayerElement(one) || (isTextElement(one) && !!one.bubble));
    // In the same tap, so that a tablet shows its keyboard for the field.
    flushSync(() => openPanel({ kind: 'text', bubble: null, write }));
  };
  const spotlit = elements.some((e) => isZoneElement(e) && e.spotlight);
  const texts = elements.some((e) => isTextElement(e) && e.bubble);

  const stopAnd = (action: () => void) => () => {
    dismissTools();
    if (isPlaying) ui.pause();
    action();
  };

  return (
    <>
    {draft !== null && <CaptionForm ref={captionInput} caption={draft} onSave={saveCaption} onCancel={() => setDraft(null)} />}
    {!effectsOnly && <div className="coach-pill coach-group" data-testid="focus-motion" role="group" aria-label={t('motionBar.label')}>
      <button type="button" className="coach-play" data-testid="motion-play" disabled={steps.length < 2}
        aria-label={t(isPlaying ? 'bottomSteps.pause' : 'bottomSteps.play')} data-tip={t(isPlaying ? 'bottomSteps.pause' : 'bottomSteps.play')}
        onClick={() => { dismissTools(); if (isPlaying) ui.pause(); else ui.play(); }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={isPlaying ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'}/>
        </svg>
      </button>
      {stepArrows && steps.length > 1 && <button type="button" className="coach-neighbor" data-testid="strip-prev"
        disabled={index === 0} data-tip={t('bottomSteps.previous')} aria-label={t('bottomSteps.previous')}
        onClick={stopAnd(() => board.goToStep(index - 1))}>‹</button>}
      <div className="coach-steps" data-testid="step-strip" onWheel={scrollHorizontalStrip}>
        {steps.map((step, i) => (
          <button type="button" key={step.id} ref={i === index ? active : undefined} aria-pressed={i === index}
            data-testid={'motion-step-' + i} onClick={(e) => {
              // One click chooses the step, a second quick one (or Enter on the chosen one) writes on it.
              const again = i === index && lastPress.current?.step === i && e.timeStamp - lastPress.current.time < 400;
              lastPress.current = { step: i, time: e.timeStamp };
              stopAnd(() => (again || (i === index && e.detail === 0) ? editCaption() : board.goToStep(i)))();
            }}
            data-tip={[isDefaultStepName(step.name) ? '' : step.name, i === index ? t('motionBar.nameStep') : '',
              steps.length > 1 ? t('motionBar.moveHint') : ''].filter(Boolean).join(' · ') || undefined}
            aria-label={t('bottomSteps.defaultName', { number: i + 1 }) + (isDefaultStepName(step.name) ? '' : ': ' + step.name)}
            data-drop={over === i && dragged !== null && dragged !== i || undefined}
            draggable={steps.length > 1}
            onDragStart={(e) => {
              setDragged(i);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', String(i));
            }}
            onDragOver={(e) => {
              if (dragged === null) return;
              e.preventDefault();
              // The board takes dropped shirts; a dragged step is not one of them.
              e.stopPropagation();
              setOver(i);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (dragged !== null && dragged !== i) move(dragged, i);
              endDrag();
            }}
            onDragEnd={endDrag}
            onKeyDown={(e) => {
              if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
              // Keep the board shortcuts (Alt+arrows change stroke width) out of this.
              e.preventDefault();
              e.stopPropagation();
              const to = i + (e.key === 'ArrowLeft' ? -1 : 1);
              if (to >= 0 && to < steps.length) move(i, to);
            }}>
            {i + 1}
          </button>
        ))}
      </div>
      {stepArrows && steps.length > 1 && <button type="button" className="coach-neighbor" data-testid="strip-next"
        disabled={index >= steps.length - 1} data-tip={t('bottomSteps.next')} aria-label={t('bottomSteps.next')}
        onClick={stopAnd(() => board.goToStep(index + 1))}>›</button>}
      <div className="coach-moves">
        <button type="button" data-testid="motion-remove" disabled={steps.length < 2} aria-label={`− ${t('motionBar.add')}`}
          onClick={stopAnd(() => confirmRemoveMove(index, t))}><b aria-hidden="true">−</b></button>
        <button type="button" data-testid="motion-add" data-tip={t('bottomSteps.add')} data-tip-keys="add-step" onClick={stopAnd(board.addStep)}>
          {t('motionBar.add')} <b aria-hidden="true">+</b>
        </button>
      </div>
      <StepOptions dismissTools={dismissTools} />
      {steps.length > 1 && <PlaybackProgress step={index} steps={steps.length} />}
    </div>}
    <div className="coach-pill coach-group" data-testid="focus-effects" role="group" aria-label={t('motionBar.effects')}>
      <button type="button" className="coach-tile" data-testid="motion-arms" aria-pressed={arms} data-tip-keys="orientation-handles"
        onClick={() => board.updatePlayerOrientationSettings(
          arms ? { showArms: false } : { enabled: true, showArms: true },
        )}>
        <EffectIcon name="arms" />
        {t('motionBar.arms')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-vision" aria-pressed={vision} data-tip-keys="toggle-vision"
        onClick={toggleVision}>
        <EffectIcon name="vision" />
        {t('motionBar.vision')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-outline" aria-pressed={outlined} aria-expanded={panel?.kind === 'outline'} data-tip={t('motionBar.outlineHint')}
        disabled={players.length < 2} onClick={stopAnd(toggleOutline)}>
        <EffectIcon name="outline" />
        {t('motionBar.outline')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-area" aria-pressed={spotlit} data-tip={t('effects.areaHint')}
        onClick={stopAnd(() => {
          if (spotlit) { openPanel(null); board.removeSpotlights(); } else { board.addSpotlight(center); openPanel({ kind: 'area' }); }
        })}>
        <EffectIcon name="area" />
        {t('effects.area')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-text" aria-pressed={texts} aria-expanded={panel?.kind === 'text'}
        onClick={stopAnd(toggleText)}>
        <EffectIcon name="text" />
        {t('effects.text')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-caption" aria-pressed={caption !== ''} onClick={stopAnd(editCaption)}>
        <EffectIcon name="caption" />
        {t('motionBar.caption')}
      </button>
    </div>
    </>
  );
}
