/**
 * The bottom of the editor on a phone: the moves in one row and the tools in
 * another. A tool with choices of its own takes the tool row, so the board and
 * the moves never move.
 */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isDefaultStepName, PITCH_BOARDS, type PitchBoardPreset, type Team } from '@tmc/core';
import {
  CloseButton, EQUIPMENT_ITEMS, MiniEquipmentGlyph, StepDuration, scrollHorizontalStrip, useLayer, useTranslation,
} from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { subscribeToProgress, usePlaybackStore } from '../../store/usePlaybackStore';
import { hasCoarsePointer } from './tutorialVisibility';
import { CaptionForm } from './CaptionForm';
import { openCaptionEditor } from './captionEditor';
import { useEffectPanel } from './effectPanel';
import { confirmRemoveMove } from './removeMove';
import { confirmClearStep } from './clearStep';
import './phoneBar.css';

const ICONS = {
  undo: 'M9 4 3 10l6 6M4 10h10q7 0 7 9',
  redo: 'M15 4l6 6-6 6M20 10H10q-7 0-7 9',
  add: 'M12 5v14M5 12h14',
  effects: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v5M16.5 18.5h5',
  pitch: 'M4 4h16v16H4zM9 4v4h6V4M9 20v-4h6v4',
  tilted: 'M7 7h10l4 11H3zM5.5 12h13',
  duplicate: 'M9 9h11v11H9zM5 15V4h11',
  caption: 'M3 5h18v14H3zM6.5 15.5h11',
  speed: 'M4 17a8 8 0 1 1 16 0M12 17l4-5',
  loop: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  clear: 'M14 4l6 6-9 9H8l-4-4zM9 9l6 6M11 19h9',
  player: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M5 20a7 7 0 0 1 14 0',
  ball: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  arrow: 'M5 19 19 5M9 5h10v10',
  zone: 'M4 6h16v12H4z',
  equipment: 'M12 4l6 15H6zM4 20h16M9.5 11h5',
  penalty: 'M3 4h18v3H3zM7 7v7h10V7',
  rotate: 'M20 12a8 8 0 1 1-2.5-5.8M18 3v4h-4',
  print: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>
  );
}

function Tool({ icon, label, children, className = '', ...button }:
  { icon?: keyof typeof ICONS; label: string; children?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`phone-tool ${className}`} {...button}>
      {children ?? (icon && <Icon name={icon} />)}
      <span>{label}</span>
    </button>
  );
}

function Progress({ step, steps }: { step: number; steps: number }) {
  const line = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => subscribeToProgress((progress) => {
    if (line.current) line.current.style.transform = `scaleX(${(step + progress) / steps})`;
  }), [step, steps]);
  return <span className="phone-progress" aria-hidden="true"><span ref={line} /></span>;
}

type Row = 'main' | 'step' | 'add' | 'equipment' | 'pitch';

export function PhoneBar({ onSelectBoard, onRotatePitch, onTogglePrint, isPrintMode, onOpenShow, activeBoardId }: {
  onSelectBoard: (board: PitchBoardPreset) => void;
  onRotatePitch: () => void;
  onTogglePrint: () => void;
  isPrintMode: boolean;
  onOpenShow?: () => void;
  activeBoardId: string;
}) {
  const { t } = useTranslation();
  const steps = useBoardStore((s) => s.document.steps);
  const index = useBoardStore((s) => s.currentStepIndex);
  const canUndo = useBoardStore((s) => s.historyIndex > 0);
  const canRedo = useBoardStore((s) => s.historyIndex < s.history.length - 1);
  const isPlaying = useUIStore((s) => s.isPlaying);
  const isLooping = useUIStore((s) => s.isLooping);
  const duration = useUIStore((s) => s.stepDuration);
  const speed = usePlaybackStore((s) => s.speed);
  const hidden = useUIStore((s) => Object.values(s.layerVisibility).includes(false));
  const effectsOpen = useEffectPanel((s) => s.isBarOpen);
  const [chosenRow, setRow] = useState<Row>('main');
  /** The 2.5D show is open between the bars: its controls take the row of moves. */
  const inShow = usePlaybackStore((s) => s.isShowOpen) && hasCoarsePointer();
  const row: Row = inShow ? 'main' : chosenRow;
  const [draft, setDraft] = useState<string | null>(null);
  const captionInput = useRef<{ focus: () => void }>(null);
  const active = useRef<HTMLButtonElement>(null);
  const board = useBoardStore.getState();
  const ui = useUIStore.getState();

  const step = steps[index];
  const caption = !step || isDefaultStepName(step.name) ? '' : step.name;

  useEffect(() => {
    const button = active.current;
    const strip = button?.parentElement;
    if (!button || !strip) return;
    const reveal = () => {
      const bounds = strip.getBoundingClientRect();
      const item = button.getBoundingClientRect();
      if (item.left < bounds.left) strip.scrollLeft += item.left - bounds.left;
      else if (item.right > bounds.right) strip.scrollLeft += item.right - bounds.right;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [index, steps.length]);

  const still = (action: () => void) => () => {
    if (isPlaying) ui.pause();
    action();
  };
  const toRow = (next: Row) => {
    useEffectPanel.setState({ isBarOpen: false, panel: null });
    ui.setBottomStrip(null);
    setRow(next);
  };
  /** One thing is added at a time, and the board is what to look at next. */
  const add = (action: () => void) => still(() => {
    action();
    setRow('main');
  });
  const player = (team: Team) => add(() => board.addPlayerAtCursor(team));
  const viewport = typeof document === 'undefined' ? null : document.querySelector('[data-testid="board-viewport"]');
  const preset = (id: PitchBoardPreset['id']) => PITCH_BOARDS.find((b) => b.id === id)!;
  const pitch = (id: PitchBoardPreset['id'], icon: keyof typeof ICONS, label: string) => (
    <Tool icon={icon} label={label} data-testid={`phone-pitch-${id}`} aria-pressed={activeBoardId === id}
      onClick={still(() => onSelectBoard(preset(id)))} />
  );
  const done = (
    <CloseButton className="phone-close" data-testid="phone-row-close" aria-label={t('phoneBar.close')}
      onClick={() => toRow('main')} />
  );
  // Back and Escape close the open row, like every other layer over the board.
  useLayer(row !== 'main', () => toRow('main'), { escape: true });
  useLayer(effectsOpen, () => useEffectPanel.getState().toggleBar(), { escape: true });

  return (
    <div className="phone-bar" data-testid="phone-bar" data-touch-layer="" data-show={inShow || undefined}
      // A tool of the board, tapped under the 2.5D view, goes back to the board and does its work there.
      onClickCapture={inShow ? (e) => {
        if ((e.target as Element).closest('.phone-tool')) usePlaybackStore.getState().setShowOpen(false);
      } : undefined}>
      {draft !== null && viewport && createPortal(
        <CaptionForm ref={captionInput} caption={draft}
          onSave={(text) => { if (text !== caption) board.renameStep(index, text); setDraft(null); }}
          onCancel={() => setDraft(null)} />,
        viewport,
      )}
      {inShow ? <div className="phone-moves-row" ref={usePlaybackStore.getState().setDock} /> : <div className="phone-moves-row">
        <button type="button" className="phone-play" data-testid="motion-play" disabled={steps.length < 2}
          aria-label={t(isPlaying ? 'bottomSteps.pause' : 'bottomSteps.play')}
          onClick={() => (isPlaying ? ui.pause() : ui.play())}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={isPlaying ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M6 3l15 9-15 9z'} />
          </svg>
        </button>
        <div className="phone-steps" data-testid="step-strip" onWheel={scrollHorizontalStrip}>
          {steps.map((item, i) => (
            <button key={item.id} type="button" ref={i === index ? active : undefined} data-testid={`step-chip-${i}`}
              aria-current={i === index ? 'step' : undefined} aria-expanded={i === index ? row === 'step' : undefined}
              aria-label={t('bottomSteps.defaultName', { number: i + 1 }) + (isDefaultStepName(item.name) ? '' : `: ${item.name}`)}
              draggable={steps.length > 1}
              onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const from = Number(e.dataTransfer.getData('text/plain'));
                if (from !== i) still(() => board.moveStep(from, i))();
              }}
              onClick={still(() => {
                if (i !== index) board.goToStep(i);
                else toRow(row === 'step' ? 'main' : 'step');
              })}>
              {i + 1}{i === index && <b aria-hidden="true">⋯</b>}
            </button>
          ))}
          {steps.length < 2 && <p className="phone-hint">{t('phoneBar.hint')}</p>}
        </div>
        <div className="phone-moves">
          {steps.length > 1 && <button type="button" data-testid="motion-remove" aria-label={`− ${t('motionBar.add')}`}
            onClick={still(() => confirmRemoveMove(index, t, true))}>−</button>}
          <button type="button" data-testid="motion-add" aria-label={`${t('motionBar.add')} +`} onClick={still(board.addStep)}>
            {t('phoneBar.move')} <b aria-hidden="true">+</b>
          </button>
        </div>
        {steps.length > 1 && <Progress step={index} steps={steps.length} />}
      </div>}

      <div className="phone-tools" data-testid="phone-tools" data-row={row} onWheel={scrollHorizontalStrip}>
        {row === 'main' && <>
          <Tool icon="undo" label={t('smartBottom.undo')} data-testid="phone-undo" disabled={!canUndo} onClick={still(board.undo)} />
          <Tool icon="redo" label={t('smartBottom.redo')} data-testid="phone-redo" disabled={!canRedo} onClick={still(board.redo)} />
          <Tool icon="add" label={t('phoneBar.add')} data-testid="phone-add" onClick={() => toRow('add')} />
          <Tool icon="effects" label={t('phoneBar.effects')} data-testid="open-effects" aria-pressed={effectsOpen}
            onClick={() => useEffectPanel.getState().toggleBar()} />
          {/* A printout shows on the tile, without opening it. */}
          <Tool icon={isPrintMode ? 'print' : 'pitch'} label={t('phoneBar.pitch')} data-testid="phone-pitch" aria-pressed={isPrintMode}
            className={hidden ? 'phone-warn' : ''} onClick={() => toRow('pitch')} />
          {inShow ? <Tool key="back-2d" icon="pitch" label="2D" data-testid="show-back-2d" />
            : onOpenShow && <Tool key="tilted" icon="tilted" label={t('viewSwitch.tilted')} data-testid="open-show" onClick={onOpenShow} />}
        </>}
        {row === 'step' && <>
          <Tool icon="duplicate" label={t('phoneBar.duplicate')} data-testid="step-duplicate"
            onClick={still(() => { board.duplicateStep(index); setRow('main'); })} />
          <Tool icon="caption" label={t('motionBar.caption')} data-testid="motion-caption" aria-pressed={caption !== ''}
            onClick={still(() => openCaptionEditor(() => setDraft(caption), captionInput))} />
          <div className="phone-tool phone-time">
            <StepDuration value={duration} onChange={(seconds) => useUIStore.getState().setStepDuration(seconds)} />
            <span>{t('phoneBar.time')}</span>
          </div>
          <Tool icon="speed" label={`${speed}×`} data-testid="playback-speed" aria-label={t('bottomSteps.speed', { speed })}
            aria-pressed={speed !== 1} onClick={() => usePlaybackStore.getState().nextSpeed()} />
          <Tool icon="loop" label={t('phoneBar.loop')} data-testid="step-loop" aria-pressed={isLooping} onClick={ui.toggleLoop} />
          <Tool icon="clear" label={t('phoneBar.clear')} data-testid="step-clear"
            onClick={still(() => { setRow('main'); confirmClearStep(t); })} />
          <Tool icon="trash" label={t('phoneBar.remove')} data-testid="step-remove" className="phone-danger" disabled={steps.length < 2}
            onClick={still(() => confirmRemoveMove(index, t, true))} />
          {done}
        </>}
        {row === 'add' && <>
          <Tool icon="player" label={t('phoneBar.own')} data-testid="phone-add-home" className="phone-home" onClick={player('home')} />
          <Tool icon="player" label={t('phoneBar.rivals')} data-testid="phone-add-away" className="phone-away" onClick={player('away')} />
          <Tool icon="ball" label={t('commands.toast.ball')} data-testid="phone-add-ball" onClick={add(board.addBallAtCursor)} />
          <Tool icon="arrow" label={t('phoneBar.arrow')} data-testid="phone-add-arrow"
            onClick={add(() => board.addArrowAtCursor(useUIStore.getState().defaultArrowType))} />
          <Tool icon="zone" label={t('phoneBar.zone')} data-testid="phone-add-zone" onClick={add(() => board.addZoneAtCursor())} />
          <Tool icon="equipment" label={t('phoneBar.equipment')} data-testid="phone-add-equipment" onClick={() => setRow('equipment')} />
          {done}
        </>}
        {row === 'equipment' && <>
          <div className="phone-scroll" onWheel={scrollHorizontalStrip}>
            {EQUIPMENT_ITEMS.map((item) => (
              <Tool key={`${item.type}-${item.variant ?? 'standard'}`} label={t(item.labelKey)}
                data-testid={`phone-equipment-${item.type}-${item.variant ?? 'standard'}`}
                onClick={add(() => board.addEquipmentAtCursor(item.type, item.variant))}>
                <MiniEquipmentGlyph type={item.type} variant={item.variant} />
              </Tool>
            ))}
          </div>
          {done}
        </>}
        {row === 'pitch' && <>
          {pitch('full', 'pitch', t('phoneBar.full'))}
          {pitch('half-2d', 'caption', t('phoneBar.half'))}
          {pitch('penalty-2d', 'penalty', t('phoneBar.penalty'))}
          <Tool icon="rotate" label={t('phoneBar.rotate')} data-testid="rotate-pitch" onClick={still(onRotatePitch)} />
          <Tool icon="print" label={t('phoneBar.print')} data-testid="phone-print" aria-pressed={isPrintMode} onClick={still(onTogglePrint)} />
          <Tool icon="eye" label={t(hidden ? 'viewStrip.hidden' : 'viewStrip.button')} data-testid="view-button"
            className={hidden ? 'phone-warn' : ''}
            onClick={() => { setRow('main'); ui.setBottomStrip('view'); }} />
          {done}
        </>}
      </div>
    </div>
  );
}
