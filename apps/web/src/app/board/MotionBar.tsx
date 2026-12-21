/**
 * Everything a coach needs to animate without leaving Focus: play, moves,
 * and quick switches for arms and vision.
 */

import { useEffect, useRef } from 'react';
import { isPlayerElement } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';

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

  const stopAnd = (action: () => void) => () => {
    dismissTools();
    if (isPlaying) ui.pause();
    action();
  };

  return (
    <div className="coach-pill coach-motion" data-testid="focus-motion" role="group" aria-label={t('motionBar.label')}>
      <button type="button" className="coach-play" data-testid="motion-play" disabled={steps.length < 2}
        aria-label={isPlaying ? t('bottomSteps.pause') : t('bottomSteps.play')}
        onClick={() => { dismissTools(); if (isPlaying) ui.pause(); else { board.clearSelection(); ui.play(); } }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={isPlaying ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'}/>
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
      <button type="button" data-testid="motion-add" onClick={stopAnd(board.addStep)}>+ {t('motionBar.add')}</button>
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
    </div>
  );
}
