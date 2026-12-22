/** The pitch in one tap: every view, only grass, and a quarter turn. The drawing stays. */

import { useEffect, useRef } from 'react';
import { getPitchBoardId, PITCH_BOARDS, type PitchBoardPreset, type PitchSettings } from '@tmc/core';
import { BoardThumb, useTranslation } from '@tmc/ui';

interface PitchQuickProps {
  pitchSettings: PitchSettings;
  onUpdatePitch: (settings: Partial<PitchSettings>) => void;
  onSelectBoard: (board: PitchBoardPreset) => void;
  onMore: () => void;
  onClose: () => void;
}

export function PitchQuick({ pitchSettings, onUpdatePitch, onSelectBoard, onMore, onClose }: PitchQuickProps) {
  const { t } = useTranslation();
  const panel = useRef<HTMLDivElement>(null);
  const active = getPitchBoardId(pitchSettings);
  const portrait = pitchSettings.orientation === 'portrait';
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element;
      // The button that opened the panel closes it by itself.
      if (!panel.current?.contains(target) && !target.closest('[data-testid="focus-settings"]')) onClose();
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [onClose]);

  return (
    <div ref={panel} className="coach-sheet-quick" role="group" aria-label={t('focusSettings.pitch')} data-testid="pitch-quick"
      data-touch-layer="">
      {PITCH_BOARDS.map((board) => (
        <button type="button" key={board.id} data-board-id={board.id} aria-pressed={active === board.id}
          onClick={() => onSelectBoard(board)}>
          <span className="coach-quick-thumb"><BoardThumb id={board.id} /></span>
          {t(board.labelKey)}
        </button>
      ))}
      <button type="button" data-testid="pitch-rotate" aria-label={t('focusSettings.rotate')}
        onClick={() => onUpdatePitch({ orientation: portrait ? 'landscape' : 'portrait' })}>
        <span className="coach-quick-thumb">
          <svg viewBox="0 0 48 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {portrait ? <rect x="17" y="5" width="14" height="22" rx="2" /> : <rect x="13" y="9" width="22" height="14" rx="2" />}
            <path d="M39 9a16 13 0 0 1 0 14m0 0l-4-2m4 2l3-4M9 23a16 13 0 0 1 0-14m0 0l4 2M9 9l-3 4" />
          </svg>
        </span>
        {t(portrait ? 'pitchPanel.portrait' : 'pitchPanel.landscape')}
      </button>
      <button type="button" data-testid="pitch-more" onClick={onMore}>
        <span className="coach-quick-thumb text-2xl" aria-hidden="true">⋯</span>
        {t('focusSettings.more')}
      </button>
    </div>
  );
}
