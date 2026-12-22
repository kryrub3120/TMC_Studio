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
  const visionOn = !!settings?.enabled && settings.showVision === true;
  const vision = visionOn && (chosen.length ? chosen : players).some((p) => p.showVision !== false);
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
    {vision && (
      <div className="coach-pill coach-separate">
        <button type="button" data-testid="motion-separate" aria-pressed={!!settings?.separateVision}
          title={t('motionBar.separateHint')}
          onClick={() => board.updatePlayerOrientationSettings({ separateVision: !settings?.separateVision })}>
          {t('motionBar.separate')}
        </button>
      </div>
    )}
    <div className="coach-pill coach-motion" data-testid="focus-motion" role="group" aria-label={t('motionBar.label')}>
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
      <span className="coach-divider" aria-hidden="true" />
      <button type="button" data-testid="motion-arms" aria-pressed={arms}
        onClick={() => board.updatePlayerOrientationSettings(
          arms ? { showArms: false } : { enabled: true, showArms: true },
        )}>
        {t('motionBar.arms')}
      </button>
      <button type="button" data-testid="motion-vision" aria-pressed={vision}
        onClick={() => board.showVisionInAllSteps(chosen.map((p) => p.id), !vision)}>
        {t('motionBar.vision')}
      </button>
      <button type="button" data-testid="motion-outline" aria-pressed={!!step?.outline?.length} title={t('motionBar.outlineHint')}
        disabled={players.length < 2} onClick={stopAnd(toggleOutline)}>
        {t('motionBar.outline')}
      </button>
      <button type="button" data-testid="motion-caption" aria-pressed={caption !== ''} onClick={stopAnd(editCaption)}>
        {t('motionBar.caption')}
      </button>
    </div>
    </>
  );
}
