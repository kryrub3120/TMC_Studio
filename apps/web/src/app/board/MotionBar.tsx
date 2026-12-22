/**
 * Everything a coach needs to animate without leaving Focus: play, moves,
 * and quick switches for arms and vision.
 */

import { useEffect, useRef, useState } from 'react';
import { isDefaultStepName, isPlayerElement } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useUIStore } from '../../store/useUIStore';
import { CaptionForm } from './CaptionForm';
import { openCaptionEditor } from './captionEditor';
import { confirmRemoveMove } from './removeMove';
import { showsVision } from '../../store/slices/stepVision';

const ICONS = {
  arms: 'M12 8.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4M3 9.5q3 5 9 5t9-5M12 14.5V21',
  vision: 'M2.5 12Q12 0 21.5 12 12 24 2.5 12M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6',
  outline: 'M12 4 20 10 17 19 6 18 4 9ZM12 4h.01M20 10h.01M17 19h.01M6 18h.01M4 9h.01',
  caption: 'M5 7V5h14v2M12 5v14M9.5 19h5',
};

function EffectIcon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
  );
}

/** Where the vision shown in this step applies, and whether it turns apart from the body. */
export function VisionScope() {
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
    <div className="coach-pill coach-group">
      <button type="button" data-testid="motion-vision-all" aria-pressed={everywhere}
        onClick={() => {
          board.showVision(seeing, !everywhere, 'all');
          if (everywhere) board.showVision(seeing, true, 'step');
        }}>
        {t('motionBar.allSteps')}
      </button>
      <button type="button" data-testid="motion-separate" aria-pressed={!!settings.separateVision}
        title={t('motionBar.separateHint')}
        onClick={() => board.updatePlayerOrientationSettings({ separateVision: !settings.separateVision })}>
        {t('motionBar.separate')}
      </button>
    </div>
  );
}

export function MotionBar({ dismissTools }: { dismissTools: () => void }) {
  const { t } = useTranslation();
  const isPlaying = useUIStore((s) => s.isPlaying);
  const steps = useBoardStore((s) => s.document.steps);
  const index = useBoardStore((s) => s.currentStepIndex);
  const settings = useBoardStore((s) => s.document.playerOrientationSettings);
  const elements = useBoardStore((s) => s.elements);
  const selectedIds = useBoardStore((s) => s.selectedIds);
  const active = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Newer browsers return a promise here, which must not become the effect's cleanup.
    void active.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [index, steps.length]);

  const arms = !!settings?.enabled && settings.showArms;
  const players = elements.filter(isPlayerElement);
  const chosen = players.filter((p) => selectedIds.includes(p.id));
  const vision = !!settings?.enabled && settings.showVision === true && showsVision(chosen.length ? chosen : players);
  const board = useBoardStore.getState();
  const ui = useUIStore.getState();

  const step = steps[index];
  const caption = isDefaultStepName(step?.name) ? '' : step.name;
  const [draft, setDraft] = useState<string | null>(null);
  const captionInput = useRef<{ focus: () => void }>(null);
  const editCaption = () => openCaptionEditor(() => setDraft(caption), captionInput);
  const saveCaption = (text: string) => {
    if (text !== caption) board.renameStep(index, text);
    setDraft(null);
  };
  const toggleOutline = () => {
    const team = (chosen.length > 1 ? chosen : players.filter((p) => p.team === 'home' && !p.isGoalkeeper)).map((p) => p.id);
    const same = step?.outline?.length === team.length && team.every((id) => step.outline?.includes(id));
    // Another choice of players changes the shape; the same one, or none, takes it away.
    board.setStepOutline(step?.outline?.length && (chosen.length < 2 || same) ? [] : team);
  };

  const stopAnd = (action: () => void) => () => {
    dismissTools();
    if (isPlaying) ui.pause();
    action();
  };

  if (draft !== null) {
    return (
      <CaptionForm ref={captionInput} caption={draft} onSave={saveCaption} onCancel={() => setDraft(null)} />
    );
  }

  return (
    <>
    <div className="coach-pill coach-group" data-testid="focus-motion" role="group" aria-label={t('motionBar.label')}>
      <button type="button" className="coach-play" data-testid="motion-play" disabled={steps.length < 2}
        aria-label={t('bottomSteps.play')}
        onClick={stopAnd(() => { board.clearSelection(); usePlaybackStore.getState().setShowOpen(true); })}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M6 3l15 9-15 9z"/>
        </svg>
      </button>
      <div className="coach-steps">
        {steps.map((step, i) => (
          <button type="button" key={step.id} ref={i === index ? active : undefined} aria-pressed={i === index}
            data-testid={'motion-step-' + i} onClick={stopAnd(() => board.goToStep(i))}
            aria-label={t('bottomSteps.defaultName', { number: i + 1 })}>
            {i + 1}
          </button>
        ))}
      </div>
      <div className="coach-moves">
        <button type="button" data-testid="motion-remove" disabled={steps.length < 2} aria-label={`− ${t('motionBar.add')}`}
          onClick={stopAnd(() => confirmRemoveMove(index, t))}><b aria-hidden="true">−</b></button>
        <button type="button" data-testid="motion-add" onClick={stopAnd(board.addStep)}>
          {t('motionBar.add')} <b aria-hidden="true">+</b>
        </button>
      </div>
    </div>
    <div className="coach-pill coach-group" data-testid="focus-effects" role="group" aria-label={t('motionBar.effects')}>
      <button type="button" className="coach-tile" data-testid="motion-arms" aria-pressed={arms}
        onClick={() => board.updatePlayerOrientationSettings(
          arms ? { showArms: false } : { enabled: true, showArms: true },
        )}>
        <EffectIcon name="arms" />
        {t('motionBar.arms')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-vision" aria-pressed={vision}
        onClick={() => board.showVision(chosen.map((p) => p.id), !vision, 'step')}>
        <EffectIcon name="vision" />
        {t('motionBar.vision')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-outline" aria-pressed={!!step?.outline?.length} title={t('motionBar.outlineHint')}
        disabled={players.length < 2} onClick={stopAnd(toggleOutline)}>
        <EffectIcon name="outline" />
        {t('motionBar.outline')}
      </button>
      <button type="button" className="coach-tile" data-testid="motion-caption" aria-pressed={caption !== ''} onClick={stopAnd(editCaption)}>
        <EffectIcon name="caption" />
        {t('motionBar.caption')}
      </button>
    </div>
    </>
  );
}
