/**
 * Choices above the bar: which players a shape joins and in what colour, what
 * kind of text to add and what shape the bright area has. On a computer every
 * effect of the step has its own cloud, side by side; on a tablet and a phone
 * one is open at a time. While players or corners are being tapped, a layer
 * over the board takes the taps, so nothing moves by accident.
 */

import { useBoardPoints } from '../../store/useViewTurnStore';
import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { isPlayerElement, isTextElement, isZoneElement, type BubbleKind, type PlayerElement, type Position, type ZoneElement } from '@tmc/core';
import { useTranslation, useLayer } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { BoardHost } from './boardHost';
import { CaptionForm } from './CaptionForm';
import { visionShown } from './vision';
import { openCaptionEditor } from './captionEditor';
import { nextOutlineColor, OUTLINE_COLORS, useEffectPanel } from './effectPanel';
import { VisionScope } from './MotionBar';
import { playerAt, teamOf } from './pickPlayer';

const BUBBLES: { kind: BubbleKind; icon: string }[] = [
  { kind: 'note', icon: 'M5 7V5h14v2M12 5v14M9.5 19h5' },
  { kind: 'speech', icon: 'M4 4h16v11h-8l-5 5v-5H4z' },
  { kind: 'thought', icon: 'M8 15a4.5 4.5 0 0 1-1-8.8 5.5 5.5 0 0 1 10.4 1A4 4 0 0 1 17 15zM8.5 18.5h.01M5.5 21.5h.01' },
  { kind: 'detail', icon: 'M8 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10M11.5 12.5 16 8M13 3h8v5h-8z' },
];
const MAX_BUBBLE = 80;

function OnBoard({ children }: { children: ReactNode }) {
  const host = useContext(BoardHost);
  return host?.current ? createPortal(children, host.current) : <>{children}</>;
}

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
  const points = useBoardPoints(pan, scale);
  return (
    <OnBoard><div className="coach-picker" data-testid="player-picker" data-touch-layer=""
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        const place = points.board({ x: e.clientX - box.left, y: e.clientY - box.top });
        const player = playerAt(elements, place, scale);
        if (player) onPick(player);
      }}>
      <svg aria-hidden="true">
        {elements.filter(isPlayerElement).map((p) => {
          const on = marked.includes(p.id);
          const at = points.screen(p.position);
          return (
            <circle key={p.id} cx={at.x} cy={at.y}
              r={((p.radius ?? 18) + 7) * scale} fill="none" stroke={on ? color : '#ffffff'}
              strokeWidth={on ? 4 : 2} strokeDasharray={on ? undefined : '4 5'} opacity={on ? 1 : 0.65} />
          );
        })}
      </svg>
    </div></OnBoard>
  );
}

/** What a cloud of the desktop row has before its choices: its name, which folds it. */
interface CloudProps {
  head?: ReactNode;
  collapsed?: boolean;
}

const Row = ({ label, kind, head, collapsed, children }: CloudProps & { label: string; kind: string; children: ReactNode }) => (
  <div className="coach-pill coach-group" role="group" aria-label={label} data-testid="effect-panel" data-kind={kind}>
    {head}
    {!collapsed && children}
  </div>
);

function OutlinePanel({ active, view, head, collapsed }: CloudProps & { active: number | null; view: View }) {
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
        <Row kind="outline" label={t('motionBar.outline')}>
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
    <Row kind="outline" label={t('motionBar.outline')} head={head} collapsed={collapsed}>
      <button type="button" data-testid="outline-team" aria-pressed={team}
        onClick={() => board.setStepOutline(team ? [] : teamOf(elements))}>
        {t('effects.team')}
        {team && <span aria-hidden="true">×</span>}
      </button>
      {outlines.map((o, i) => (
        <span key={i} className="coach-shape">
          <button type="button" className="coach-swatch" data-testid={'outline-' + i} aria-label={t('effects.outline', { number: i + 1 })}
            onClick={() => open({ kind: 'outline', active: i })}>
            <span style={{ background: o.color }} />
          </button>
          <button type="button" className="coach-shape-remove" data-testid={'outline-delete-' + i}
            aria-label={`${t('effects.removeOutline')} ${i + 1}`}
            onClick={() => board.setStepOutlines(outlines.filter((_, at) => at !== i))}>×</button>
        </span>
      ))}
      <button type="button" data-testid="outline-add" onClick={add}>+ {t('effects.choosePlayers')}</button>
      {!head && <button type="button" className="coach-play" data-testid="effects-done" onClick={() => close(null)}>{t('motionBar.done')}</button>}
    </Row>
  );
}

type Draft = {
  text: string;
  save: (text: string) => void;
  /** A new text on the pitch whose kind can still be changed. */
  note?: boolean;
};

const Icon = ({ path }: { path: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
);

function TextPanel({ bubble, write: writeNow, typed, view, head, collapsed }: CloudProps & {
  bubble: Exclude<BubbleKind, 'note'> | null; write?: boolean; typed?: string; view: View;
}) {
  const { t } = useTranslation();
  const open = useEffectPanel((s) => s.open);
  const selected = useBoardStore((s) => (s.selectedIds.length === 1 ? s.elements.find((e) => e.id === s.selectedIds[0]) : undefined));
  const board = useBoardStore.getState();
  const noteDraft = (): Draft => ({
    text: '', note: true,
    save: (text) => { if (text) board.addBubble('note', text, view.center); },
  });
  const [draft, setDraft] = useState<Draft | null>(() => (writeNow ? noteDraft() : null));
  const input = useRef<{ focus: () => void }>(null);
  const edited = selected && isTextElement(selected) && selected.bubble ? selected : undefined;

  const write = (kind: BubbleKind, place: Position, playerId?: string) => openCaptionEditor(() => setDraft({
    text: typed ?? '',
    save: (text) => { if (text) board.addBubble(kind, text, place, playerId); },
  }), input);
  const choose = (kind: BubbleKind, text?: string) => {
    if (kind === 'note') {
      if (draft) input.current?.focus();
      else openCaptionEditor(() => setDraft(noteDraft()), input);
    } else if (selected && isPlayerElement(selected)) write(kind, selected.position, selected.id);
    else {
      setDraft(null);
      open({ kind: 'text', bubble: kind, typed: text });
    }
  };
  const kinds = (text?: string, current?: BubbleKind) => BUBBLES.map(({ kind, icon }) => (
    <button type="button" key={kind} className="coach-tile" data-testid={'bubble-' + kind} aria-pressed={current === kind}
      // Keeps the typing field, also in Safari, which does not focus a clicked button.
      onMouseDown={(e) => e.preventDefault()} onClick={() => choose(kind, text)}>
      <Icon path={icon} />
      {t(`effects.${kind}`)}
    </button>
  ));

  if (draft) {
    return (
      <CaptionForm ref={input} caption={draft.text} maxLength={MAX_BUBBLE} plain note hint={t('effects.textHint')}
        extra={draft.note ? (text) => <div className="coach-kinds coach-group">{kinds(text, 'note')}</div> : undefined}
        onSave={(text) => { draft.save(text); setDraft(null); open(null); }} onCancel={() => { setDraft(null); open(null); }} />
    );
  }
  if (bubble) {
    return (
      <>
        <PlayerPicker view={view} marked={[]} color="#ffffff" onPick={(player) => write(bubble, player.position, player.id)} />
        <Row kind="text" label={t('effects.text')}>
          <span className="coach-hint">{t('effects.tapPlayer')}</span>
          <button type="button" data-testid="bubble-cancel" onClick={() => open({ kind: 'text', bubble: null })}>{t('effects.cancel')}</button>
        </Row>
      </>
    );
  }
  return (
    <Row kind="text" label={t('effects.text')} head={head} collapsed={collapsed}>
      {edited && (
        <button type="button" data-testid="bubble-edit" onClick={() => openCaptionEditor(() => setDraft({
          text: edited.content,
          save: (text) => {
            if (text) board.updateBubble(edited.id, text);
            else board.deleteSelected();
          },
        }), input)}>{t('effects.editText')}</button>
      )}
      {kinds()}
    </Row>
  );
}

const AREAS = [
  { shape: 'rect', label: 'areaRect' },
  { shape: 'ellipse', label: 'areaCircle' },
  { shape: 'lane', label: 'areaLane' },
  { shape: 'free', label: 'areaFree' },
] as const;

/** Takes the taps that are the corners of an area of any shape. */
function AreaPicker({ view }: { view: View }) {
  const { t } = useTranslation();
  const open = useEffectPanel((s) => s.open);
  const [corners, setCorners] = useState<Position[]>([]);
  const { pan, scale } = view;
  const points = useBoardPoints(pan, scale);
  const finish = () => {
    useBoardStore.getState().addSpotlight(view.center, corners.flatMap((p) => [p.x, p.y]));
    open({ kind: 'area' });
  };
  const shown = corners.map(points.screen);
  return (
    <>
      <OnBoard>
        <div className="coach-picker" data-testid="area-picker" data-touch-layer=""
          onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const [x, y] = [e.clientX - box.left, e.clientY - box.top];
            // A tap on the first corner closes the shape.
            if (corners.length > 2 && Math.hypot(x - shown[0].x, y - shown[0].y) < 24) return finish();
            setCorners([...corners, points.board({ x, y })]);
          }}>
          <svg aria-hidden="true">
            <polygon points={shown.map((p) => `${p.x},${p.y}`).join(' ')} fill="#ffffff26" stroke="#ffffff" strokeWidth="3" strokeDasharray="7 5" />
            {shown.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i ? 5 : 9} fill="#75efd0" />)}
          </svg>
        </div>
      </OnBoard>
      <Row kind="area" label={t('effects.area')}>
        <span className="coach-hint">{t('effects.tapCorners')}</span>
        <button type="button" data-testid="area-cancel" onClick={() => open({ kind: 'area' })}>{t('effects.cancel')}</button>
        <button type="button" className="coach-play" data-testid="area-done" disabled={corners.length < 3} onClick={finish}>{t('motionBar.done')}</button>
      </Row>
    </>
  );
}

const shapeOf = (zone: ZoneElement, lane: boolean) =>
  zone.shape === 'polygon' ? 'free' : zone.shape === 'ellipse' ? 'ellipse' : lane ? 'lane' : 'rect';

function AreaPanel({ view, head, collapsed }: CloudProps & { view: View }) {
  const { t } = useTranslation();
  const open = useEffectPanel((s) => s.open);
  const zone = useBoardStore((s) => s.elements.filter(isZoneElement).find((z) => z.spotlight));
  const orientation = useBoardStore((s) => s.document.pitchSettings?.orientation ?? 'landscape');
  const board = useBoardStore.getState();
  if (!zone) return null;
  // A lane runs across the pitch: far longer than it is wide.
  const active = shapeOf(zone, zone.height > zone.width * (orientation === 'portrait' ? 3 : 2.5));
  return (
    <Row kind="area" label={t('effects.area')} head={head} collapsed={collapsed}>
      {AREAS.map(({ shape, label }) => (
        <button type="button" key={shape} data-testid={'area-' + shape} aria-pressed={active === shape}
          onClick={() => (shape === 'free' ? open({ kind: 'area', drawing: true }) : board.addSpotlight(view.center, shape))}>
          {t(`effects.${label}`)}
        </button>
      ))}
      <button type="button" data-testid="area-dim" aria-pressed={!zone.noDim} onClick={() => board.setSpotlightDim(!!zone.noDim)}>
        {t('effects.areaDim')}
      </button>
      <button type="button" data-testid="area-remove" onClick={() => { open(null); board.removeSpotlights(); }}>{t('effects.areaRemove')}</button>
    </Row>
  );
}

type CloudKind = 'vision' | 'outline' | 'area' | 'text';

/**
 * Every effect of the step side by side. When they do not fit, those opened
 * the longest ago fold to their names.
 */
function Clouds({ kinds, render }: { kinds: CloudKind[]; render: (kind: CloudKind, cloud: CloudProps) => ReactNode }) {
  const { t } = useTranslation();
  const names: Record<CloudKind, string> = {
    vision: t('motionBar.vision'), outline: t('motionBar.outline'), area: t('effects.area'), text: t('effects.text'),
  };
  const row = useRef<HTMLDivElement>(null);
  const age = useRef<CloudKind[]>([]);
  age.current = [...age.current.filter((k) => kinds.includes(k)), ...kinds.filter((k) => !age.current.includes(k))];
  const [closed, setClosed] = useState<CloudKind[]>([]);
  const [fitted, setFitted] = useState({ key: '', count: 0 });
  const [width, setWidth] = useState(0);
  const key = `${width}|${age.current.join()}|${closed.join()}`;
  const count = fitted.key === key ? fitted.count : 0;
  const folded = [...closed, ...age.current.slice(0, count)];

  useEffect(() => {
    const node = row.current!;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // Fold one more for as long as the row is too narrow.
  useLayoutEffect(() => {
    const node = row.current!;
    if (node.scrollWidth > node.clientWidth + 1 && count < age.current.length - 1) setFitted({ key, count: count + 1 });
    else if (fitted.key !== key) setFitted({ key, count });
  });

  return (
    <div ref={row} className="coach-clouds">
      {kinds.map((kind) => {
        const collapsed = folded.includes(kind);
        return (
          <div key={kind} className="contents">
            {render(kind, {
              collapsed,
              head: (
                <button type="button" className="coach-cloud-name" data-testid={'cloud-fold-' + kind} aria-expanded={!collapsed}
                  onClick={() => {
                    if (!collapsed) return setClosed([...closed, kind]);
                    // Just opened: the last to fold.
                    age.current = [...age.current.filter((k) => k !== kind), kind];
                    setClosed(closed.filter((k) => k !== kind));
                    setFitted({ key: '', count: 0 });
                  }}>
                  {names[kind]} <span aria-hidden="true">{collapsed ? '+' : '−'}</span>
                </button>
              ),
            })}
          </div>
        );
      })}
    </div>
  );
}

/** The panels of effects. `desktop` shows one cloud for each effect of the step. */
export function EffectPanels({ view, desktop = false }: { view: View; desktop?: boolean }) {
  const { panel, open } = useEffectPanel();
  const index = useBoardStore((s) => s.currentStepIndex);
  const project = useBoardStore((s) => s.document.createdAt);
  const step = useBoardStore((s) => s.document.steps[s.currentStepIndex]);
  const spotlit = useBoardStore((s) => s.elements.some((e) => isZoneElement(e) && e.spotlight));
  const onSpotlight = useBoardStore((s) => s.selectedIds.length === 1 &&
    s.elements.some((e) => e.id === s.selectedIds[0] && isZoneElement(e) && e.spotlight));
  const settings = useBoardStore((s) => s.document.playerOrientationSettings);
  // While one player of an outline is picked, Escape only drops the pick.
  useLayer(panel !== null, () => open(null), { escape: !(panel?.kind === 'outline' && panel.active !== null) });
  // Back and Escape also close the choices of the field of view; the view stays on.
  const vision = useBoardStore(visionShown);
  const visionClosed = useEffectPanel((s) => s.visionClosed);
  const selection = useBoardStore((s) => s.selectedIds);
  useLayer(vision && !visionClosed && panel === null, () => useEffectPanel.setState({ visionClosed: true }), { escape: true });
  // Turned on again, or other players chosen: the choices are back.
  useEffect(() => { useEffectPanel.setState({ visionClosed: false }); }, [vision, selection, index, project]);
  // Another step or board has its own effects.
  useEffect(() => () => open(null), [index, project, open]);

  // Tapping players or corners takes the whole board, so it stands alone.
  if (panel?.kind === 'outline' && panel.active !== null) return <OutlinePanel active={panel.active} view={view} />;
  if (panel?.kind === 'area' && panel.drawing) return <AreaPicker view={view} />;
  const text = panel?.kind === 'text' && (
    <TextPanel key={panel.bubble ?? 'all'} bubble={panel.bubble} write={panel.write} typed={panel.typed} view={view} />
  );
  if (panel?.kind === 'text' && panel.bubble) return <>{text}</>;

  if (desktop) {
    const kinds: CloudKind[] = [
      ...(settings?.enabled && settings.showVision && !visionClosed ? ['vision' as const] : []),
      ...(panel?.kind === 'outline' || step?.outline?.length || step?.outlines?.length ? ['outline' as const] : []),
      ...(spotlit ? ['area' as const] : []),
      ...(panel?.kind === 'text' ? ['text' as const] : []),
    ];
    return (
      <Clouds kinds={kinds} render={(kind, cloud) => (
        kind === 'vision' ? <VisionScope {...cloud} />
          : kind === 'outline' ? <OutlinePanel active={null} view={view} {...cloud} />
            : kind === 'area' ? <AreaPanel view={view} {...cloud} />
              : <TextPanel key="all" bubble={null} write={panel?.kind === 'text' && panel.write} typed={panel?.kind === 'text' ? panel.typed : undefined} view={view} {...cloud} />
      )} />
    );
  }
  if (panel?.kind === 'outline') return <OutlinePanel active={null} view={view} />;
  if (text) return <>{text}</>;
  if (panel?.kind === 'area' || onSpotlight) return <AreaPanel view={view} />;
  return visionClosed ? null : <VisionScope />;
}
