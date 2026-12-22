/**
 * Choices above the bar of Focus: which players a shape joins and in what
 * colour, and what kind of text to add. While players are being chosen, a
 * layer over the board takes the taps, so nothing moves by accident.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { isPlayerElement, isTextElement, type BubbleKind, type PlayerElement, type Position } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { CaptionForm } from './CaptionForm';
import { openCaptionEditor } from './captionEditor';
import { nextOutlineColor, OUTLINE_COLORS, useEffectPanel } from './effectPanel';
import { playerAt, teamOf } from './pickPlayer';

const BUBBLES: { kind: BubbleKind; icon: string }[] = [
  { kind: 'note', icon: 'M5 7V5h14v2M12 5v14M9.5 19h5' },
  { kind: 'speech', icon: 'M4 4h16v11h-8l-5 5v-5H4z' },
  { kind: 'thought', icon: 'M8 15a4.5 4.5 0 0 1-1-8.8 5.5 5.5 0 0 1 10.4 1A4 4 0 0 1 17 15zM8.5 18.5h.01M5.5 21.5h.01' },
  { kind: 'detail', icon: 'M8 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10M11.5 12.5 16 8M13 3h8v5h-8z' },
];
const MAX_BUBBLE = 80;

interface View {
  pan: Position;
  scale: number;
  /** The middle of what is on the screen, on the board. */
  center: Position;
}

/** Takes taps on players while they are being chosen. */
function PlayerPicker({ view, marked, color, onPick }: {
  view: View; marked: readonly string[]; color: string; onPick: (player: PlayerElement) => void;
}) {
  const elements = useBoardStore((s) => s.elements);
  const { pan, scale } = view;
  return (
    <div className="coach-picker" data-testid="player-picker"
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const place = { x: (e.clientX - box.left - pan.x) / scale, y: (e.clientY - box.top - pan.y) / scale };
        const player = playerAt(elements, place, scale);
        if (player) onPick(player);
      }}>
      <svg aria-hidden="true">
        {elements.filter(isPlayerElement).map((p) => {
          const on = marked.includes(p.id);
          return (
            <circle key={p.id} cx={pan.x + p.position.x * scale} cy={pan.y + p.position.y * scale}
              r={((p.radius ?? 18) + 7) * scale} fill="none" stroke={on ? color : '#ffffff'}
              strokeWidth={on ? 4 : 2} strokeDasharray={on ? undefined : '4 5'} opacity={on ? 1 : 0.65} />
          );
        })}
      </svg>
    </div>
  );
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="coach-pill coach-group" role="group" aria-label={label} data-testid="effect-panel">{children}</div>
);

function OutlinePanel({ active, view }: { active: number | null; view: View }) {
  const { t } = useTranslation();
  const open = useEffectPanel((s) => s.open);
  const elements = useBoardStore((s) => s.elements);
  const step = useBoardStore((s) => s.document.steps[s.currentStepIndex]);
  const board = useBoardStore.getState();
  const outlines = step?.outlines ?? [];
  const current = active === null ? undefined : outlines[active];
  const team = !!step?.outline?.length;

  const change = (patch: Partial<(typeof outlines)[number]>) =>
    board.setStepOutlines(outlines.map((o, i) => (i === active ? { ...o, ...patch } : o)));
  /** A shape needs two players; anything less is thrown away. */
  const finished = () => outlines.filter((o) => o.players.length > 1);
  const add = () => {
    const ready = finished();
    board.clearSelection();
    board.setStepOutlines([...ready, { players: [], color: nextOutlineColor(ready) }]);
    open({ kind: 'outline', active: ready.length });
  };
  const close = (panel: null | { kind: 'outline'; active: null }) => {
    const ready = finished();
    if (ready.length !== outlines.length) board.setStepOutlines(ready);
    open(panel);
  };

  if (current && active !== null) {
    return (
      <>
        <PlayerPicker view={view} marked={current.players} color={current.color} onPick={({ id }) => change({
          players: current.players.includes(id) ? current.players.filter((p) => p !== id) : [...current.players, id],
        })} />
        <Row label={t('motionBar.outline')}>
          <span className="coach-hint">{t('effects.tapPlayers')}</span>
          {OUTLINE_COLORS.map((color, i) => (
            <button type="button" key={color} className="coach-swatch" data-testid={'outline-color-' + i} aria-pressed={current.color === color}
              aria-label={t('effects.color') + ' ' + (i + 1)} onClick={() => change({ color })}>
              <span style={{ background: color }} />
            </button>
          ))}
          <button type="button" data-testid="outline-remove" aria-label={t('effects.removeOutline')}
            onClick={() => {
              board.setStepOutlines(outlines.filter((_, i) => i !== active));
              open({ kind: 'outline', active: null });
            }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15" />
            </svg>
          </button>
          <button type="button" className="coach-play" data-testid="outline-done" onClick={() => close({ kind: 'outline', active: null })}>
            {t('motionBar.done')}
          </button>
        </Row>
      </>
    );
  }
  return (
    <Row label={t('motionBar.outline')}>
      <button type="button" data-testid="outline-team" aria-pressed={team}
        onClick={() => board.setStepOutline(team ? [] : teamOf(elements))}>
        {t('effects.team')}
      </button>
      {outlines.map((o, i) => (
        <button type="button" key={i} className="coach-swatch" data-testid={'outline-' + i} aria-label={t('effects.outline', { number: i + 1 })}
          onClick={() => open({ kind: 'outline', active: i })}>
          <span style={{ background: o.color }} />
        </button>
      ))}
      <button type="button" data-testid="outline-add" onClick={add}>+ {t('effects.choosePlayers')}</button>
      <button type="button" className="coach-play" data-testid="effects-done" onClick={() => close(null)}>{t('motionBar.done')}</button>
    </Row>
  );
}

type Draft = { text: string; save: (text: string) => void };

function TextPanel({ bubble, view }: { bubble: Exclude<BubbleKind, 'note'> | null; view: View }) {
  const { t } = useTranslation();
  const open = useEffectPanel((s) => s.open);
  const selected = useBoardStore((s) => (s.selectedIds.length === 1 ? s.elements.find((e) => e.id === s.selectedIds[0]) : undefined));
  const board = useBoardStore.getState();
  const [draft, setDraft] = useState<Draft | null>(null);
  const input = useRef<{ focus: () => void }>(null);
  const edited = selected && isTextElement(selected) && selected.bubble ? selected : undefined;

  const write = (kind: BubbleKind, place: Position, playerId?: string) => openCaptionEditor(() => setDraft({
    text: '',
    save: (text) => { if (text) board.addBubble(kind, text, place, playerId); },
  }), input);
  const choose = (kind: BubbleKind) => {
    if (kind === 'note') write(kind, view.center);
    else if (selected && isPlayerElement(selected)) write(kind, selected.position, selected.id);
    else open({ kind: 'text', bubble: kind });
  };

  if (draft) {
    return (
      <CaptionForm ref={input} caption={draft.text} maxLength={MAX_BUBBLE} plain hint={t('effects.textHint')}
        onSave={(text) => { draft.save(text); open(null); }} onCancel={() => open(null)} />
    );
  }
  if (bubble) {
    return (
      <>
        <PlayerPicker view={view} marked={[]} color="#ffffff" onPick={(player) => write(bubble, player.position, player.id)} />
        <Row label={t('effects.text')}>
          <span className="coach-hint">{t('effects.tapPlayer')}</span>
          <button type="button" data-testid="bubble-cancel" onClick={() => open({ kind: 'text', bubble: null })}>{t('effects.cancel')}</button>
        </Row>
      </>
    );
  }
  return (
    <Row label={t('effects.text')}>
      {edited && (
        <button type="button" data-testid="bubble-edit" onClick={() => openCaptionEditor(() => setDraft({
          text: edited.content,
          save: (text) => {
            if (text) board.updateBubble(edited.id, text);
            else board.deleteSelected();
          },
        }), input)}>{t('effects.editText')}</button>
      )}
      {BUBBLES.map(({ kind, icon }) => (
        <button type="button" key={kind} className="coach-tile" data-testid={'bubble-' + kind} onClick={() => choose(kind)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
          {t(`effects.${kind}`)}
        </button>
      ))}
    </Row>
  );
}

export function EffectPanels({ view }: { view: View }) {
  const { panel, open } = useEffectPanel();
  const index = useBoardStore((s) => s.currentStepIndex);
  const project = useBoardStore((s) => s.document.createdAt);
  // Another step or board has its own effects.
  useEffect(() => () => open(null), [index, project, open]);
  if (panel?.kind === 'outline') return <OutlinePanel active={panel.active} view={view} />;
  if (panel?.kind === 'text') return <TextPanel bubble={panel.bubble} view={view} />;
  return null;
}
