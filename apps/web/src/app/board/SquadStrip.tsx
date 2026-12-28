/** The squad and the formations as a row of shirts that takes the bottom bar's place. */

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import {
  DEFAULT_PITCH_CONFIG, DEFAULT_TEAM_SETTINGS, FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT, isPlayerElement,
  getPitchDimensions, type SquadPlayer, type Team,
} from '@tmc/core';
import { formations, getAbsolutePositions, type Formation } from '@tmc/presets';
import { CloseButton, parseSquadRoster, scrollHorizontalStrip, TEAM_KIT_PRESETS, useTranslation, useLayer } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { boardSquad } from '../../utils/boardSquad';
import { findOnBoard, findUnnamed, freePlace, isKeeper } from '../../utils/squadBoard';
import './squadStrip.css';

const TEAMS: Team[] = ['home', 'away', 'team3', 'team4'];
const PALETTE = ['#ef4444', '#991b1b', '#f97316', '#eab308', '#22c55e', '#166534', '#7dd3fc', '#3b82f6', '#1e3a8a',
  '#8b5cf6', '#ec4899', '#ffffff', '#64748b', '#000000'];
const SHIRT = 'M16 5L6 9L1 20L9 24L12 20V44H36V20L39 24L47 20L42 9L32 5Q24 12 16 5Z';
const TRIM = 'M16 5Q24 12 32 5M2 19.5L9.5 23M46 19.5L38.5 23';

/** The number stays readable on a shirt of a similar colour. */
function ink(shirt: string, wanted: string) {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [hi, lo] = [light(shirt), light(wanted)].sort((a, b) => b - a);
  return (hi! + 0.05) / (lo! + 0.05) >= 2.2 ? wanted : light(shirt) > 0.35 ? '#0b1425' : '#ffffff';
}

function Shirt({ fill, trim, number, text, size = 36 }: {
  fill: string; trim: string; number?: number; text?: string; size?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d={SHIRT} fill={fill} stroke="#ffffff55" />
      <path d={TRIM} fill="none" stroke={trim} strokeWidth="3" />
      {number !== undefined && <text x="24" y="34" textAnchor="middle" fontSize="18" fontWeight="800" fill={text}>{number}</text>}
    </svg>
  );
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );
}

function MiniPitch({ spots, fill, keeper }: { spots: Array<{ x: number; y: number; keeper: boolean }>; fill: string; keeper: string }) {
  return (
    <svg viewBox="0 0 110 70" width="68" height="44" aria-hidden="true">
      <rect x="3" y="3" width="104" height="64" rx="4" fill="#125342" stroke="#548d80" />
      <path d="M3 21H16V49H3M107 21H94V49H107M55 3V67" fill="none" stroke="#548d80" />
      {spots.map((s, i) => <circle key={i} cx={9 + s.x * 0.92} cy={6 + s.y * 0.58} r="3.8" stroke="#fff" strokeWidth=".8" fill={s.keeper ? keeper : fill} />)}
    </svg>
  );
}

type Popover =
  | { kind: 'player'; id: string; x: number }
  | { kind: 'add' | 'paste' | 'full'; x: number }
  | { kind: 'lineup'; slot: number; x: number };

export function SquadStrip({ pro }: { pro: boolean }) {
  const { t } = useTranslation();
  const bottomStrip = useUIStore((s) => s.bottomStrip);
  const mode = bottomStrip === 'squad' || bottomStrip === 'forms' ? bottomStrip : null;
  const team = useUIStore((s) => s.squadStripTeam);
  const profile = useUIStore((s) => s.coachingProfile);
  const document = useBoardStore((s) => s.document);
  const elements = useBoardStore((s) => s.elements);
  const canUndo = useBoardStore((s) => s.historyIndex > 0);
  const canRedo = useBoardStore((s) => s.historyIndex < s.history.length - 1);
  const store = useBoardStore.getState();

  const [editing, setEditing] = useState(false);
  const [kit, setKit] = useState(false);
  const [part, setPart] = useState<'kits' | 'primaryColor' | 'secondaryColor' | 'goalkeeperColor'>('kits');
  const [saved, setSaved] = useState(false);
  const [popover, setPopover] = useState<Popover>();
  useLayer(popover !== undefined, () => setPopover(undefined));
  useLayer(kit, () => setKit(false));
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [bulk, setBulk] = useState('');
  const [lineupName, setLineupName] = useState('');
  /** The formation a player joins when the coach taps a shirt. */
  const shape = useRef<Partial<Record<Team, string>>>({});
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPopover(undefined);
    setEditing(false);
    setKit(false);
    setSaved(false);
  }, [mode]);

  if (!mode) return null;

  const all = boardSquad(document, profile.squad);
  const players = all.filter((p) => p.team === team);
  const settings = { ...DEFAULT_TEAM_SETTINGS[team]!, ...document.teamSettings?.[team] };
  const keeperColor = settings.goalkeeperColor ?? DEFAULT_TEAM_SETTINGS[team]!.goalkeeperColor!;
  const teamName = (id: Team) => {
    const own = document.teamSettings?.[id]?.name;
    return own && own !== DEFAULT_TEAM_SETTINGS[id]?.name ? own : t(`squadStrip.${id}`);
  };
  // Free keeps the first players of the squad usable.
  const usable = (p: SquadPlayer) => pro || all.indexOf(p) < FREE_SQUAD_LIMIT;
  const room = Math.max(0, pro ? PREMIUM_SQUAD_PER_TEAM_LIMIT - players.length : FREE_SQUAD_LIMIT - all.length);
  const locked = elements.some((el) => isPlayerElement(el) && el.team === team && store.isElementLocked(el.id));
  const edit = mode === 'squad' && (editing || !players.length);
  const current = { primaryColor: settings.primaryColor, secondaryColor: settings.secondaryColor ?? '#ffffff', goalkeeperColor: keeperColor };
  const myKit = profile.myKit;
  const wearsMyKit = !!myKit && myKit.primaryColor === current.primaryColor
    && myKit.secondaryColor === current.secondaryColor && myKit.goalkeeperColor === current.goalkeeperColor;
  function saveMyKit() {
    useUIStore.getState().setCoachingProfile({ ...profile, myKit: current });
    useUIStore.getState().showToast(t('squadStrip.myKitSaved'));
    // The new tile is first in the row, which may be scrolled away from it.
    requestAnimationFrame(() => root.current?.querySelector('[data-testid="strip-kit-mine"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  }
  const lineups = (document.lineupPresets ?? []).flatMap((p, slot) => (p?.team === team ? [{ ...p, slot }] : []));

  /** A change of the squad goes to the board and to the coach's saved team, never replacing one with the other. */
  function changeSquad(change: (list: SquadPlayer[]) => SquadPlayer[]) {
    const own = profile.squad ?? [];
    const shown = boardSquad(useBoardStore.getState().document, own);
    store.setSquad(change(shown));
    // A board with somebody else's squad stays its own.
    const mine = !own.length || own.some((p) => shown.some((q) => q.id === p.id));
    if (mine) useUIStore.getState().setCoachingProfile({ ...profile, squad: change(own.length ? own : shown) });
  }
  const changePlayer = (id: string, patch: Partial<SquadPlayer>) => {
    const before = players.find((p) => p.id === id);
    const element = before && findOnBoard(elements, before);
    changeSquad((list) => list.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    // The player on the pitch is the same person: the new name and number follow.
    if (element && !store.isElementLocked(element.id)) {
      const after = { ...before, ...patch };
      useBoardStore.setState({ elements: useBoardStore.getState().elements.map((el) => el.id === element.id
        ? { ...element, label: after.name, number: after.number, isGoalkeeper: after.isGoalkeeper } : el) });
      store.pushHistory();
      store.markDirty();
    }
  };

  function places(formation: Formation) {
    const orientation = document.pitchSettings?.orientation ?? 'landscape';
    const size = getPitchDimensions(orientation, document.pitchSettings?.view ?? 'full');
    return getAbsolutePositions(formation, size.width, size.height, DEFAULT_PITCH_CONFIG.padding, team === 'away', orientation);
  }

  /** A selection opens the properties beside the board and shrinks it, so the strip leaves none. */
  const deselect = () => useBoardStore.getState().clearSelection();

  function toggleOnBoard(p: SquadPlayer) {
    const onBoard = findOnBoard(elements, p);
    if (onBoard) {
      if (store.isElementLocked(onBoard.id)) return;
      store.selectElement(onBoard.id, false);
      store.deleteSelected();
    } else {
      const unnamed = findUnnamed(elements, p);
      if (unnamed && !store.isElementLocked(unnamed.id)) {
        useBoardStore.setState({ elements: elements.map((el) => el.id === unnamed.id
          ? { ...unnamed, label: p.name, showLabel: true } : el) });
        store.pushHistory();
      } else {
        const formation = formations.find((f) => f.id === shape.current[team]) ?? formations[0]!;
        store.addPlayerFromSquad(team, p.name, p.number, freePlace(places(formation), elements, p), isKeeper(p));
      }
    }
    deselect();
    store.markDirty();
  }

  function apply(formation: Formation) {
    const run = () => {
      shape.current[team] = formation.id;
      store.applyFormation(formation.id, team, players.filter(usable));
      deselect();
      store.markDirty();
    };
    const replaces = elements.some((el) => isPlayerElement(el) && el.team === team);
    // In a later step the players run there, so nothing is lost.
    if (!replaces || useBoardStore.getState().currentStepIndex > 0) run();
    else confirm(formation.shortName, t('squadStrip.replace'), t('squadStrip.apply'), run);
  }

  function confirm(title: string, description: string, confirmLabel: string, action: () => void, danger = false) {
    const ui = useUIStore.getState();
    ui.showConfirmModal({
      title, description, danger, cancelLabel: t('squadStrip.cancel'), confirmLabel,
      onConfirm: () => {
        ui.closeConfirmModal();
        action();
      },
    });
  }

  /** The popover stands over the shirt that was tapped. */
  function at(event: MouseEvent<HTMLElement>) {
    const box = root.current!.getBoundingClientRect();
    const own = event.currentTarget.getBoundingClientRect();
    return own.left + own.width / 2 - box.left;
  }

  const nextNumber = () => {
    let n = 1;
    while (players.some((p) => p.number === n)) n++;
    return n;
  };
  const addPlayers = (added: Array<Omit<SquadPlayer, 'id'>>) => {
    const fresh = added.slice(0, room).map((p) => ({ ...p, id: crypto.randomUUID() }));
    if (fresh.length) changeSquad((list) => [...list, ...fresh]);
    setEditing(true);
  };
  function add() {
    const value = name.trim();
    if (!value) return;
    const wanted = Math.min(99, Math.max(1, parseInt(number, 10) || nextNumber()));
    addPlayers([{ name: value, number: wanted, team, isGoalkeeper: wanted === 1 }]);
    setName('');
    setNumber('');
  }
  function paste(event: ClipboardEvent) {
    const text = event.clipboardData.getData('text');
    if (!/[\n\r\u2028\u2029]/.test(text.trim())) return;
    event.preventDefault();
    addPlayers(parseSquadRoster(text, team, players).players);
    setPopover(undefined);
  }
  const onEnter = (action: () => void) => (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      action();
    }
  };

  function loadLineup(slot: number, title: string) {
    const run = () => {
      store.applyLineupPreset(slot);
      deselect();
    };
    if (elements.some((el) => isPlayerElement(el) && el.team === team)) {
      confirm(title, t('squadStrip.replace'), t('squadStrip.apply'), run);
    } else run();
  }

  function saveLineup() {
    const presets = useBoardStore.getState().document.lineupPresets ?? [];
    const empty = presets.findIndex((p) => p === null);
    const slot = empty >= 0 ? empty : presets.length;
    const label = lineupName.trim() || t('squadStrip.lineupDefault', { number: lineups.length + 1 });
    if (store.saveLineupPreset(slot, team, label)) setLineupName('');
    else useUIStore.getState().showToast(t('settings.lineupNeedsPlayers'), undefined, 'info');
  }

  const saveKitButton = !wearsMyKit && (
    <button key="save" type="button" className="strip-soft" data-testid="strip-kit-save" onClick={saveMyKit}>{t('squadStrip.saveMyKit')}</button>
  );
  const close = () => useUIStore.getState().setBottomStrip(null);
  const segment = (pressed: boolean, onClick: () => void, label: string, testid?: string) => (
    <button key={label} type="button" aria-pressed={pressed} data-testid={testid} onClick={onClick}>{label}</button>
  );
  const scroller = (label: string, children: ReactNode) => (
    <div className="strip-scroll" role="group" aria-label={label} onWheel={scrollHorizontalStrip}>{children}</div>
  );

  const chosen = popover?.kind === 'player' && edit && !kit ? players.find((p) => p.id === popover.id) : undefined;
  const adding = edit && !kit && popover?.kind === 'add';
  const pasting = edit && !kit && popover?.kind === 'paste';
  // A full squad says so: a disabled button shows nothing on a touch screen.
  const full = !room && edit && !kit && (popover?.kind === 'full' || popover?.kind === 'add');
  const lineup = popover?.kind === 'lineup' && mode === 'forms' ? lineups.find((p) => p.slot === popover.slot) : undefined;
  const parsed = pasting ? parseSquadRoster(bulk, team, players).players : [];
  const closePopover = (
    <CloseButton aria-label={t('squadStrip.closePopover')} onClick={() => setPopover(undefined)} />
  );

  return (
    <div ref={root} className={'squad-strip' + (edit ? ' editing' : '') + (mode === 'squad' && kit ? ' kit' : '')} data-testid="squad-strip" data-mode={mode}
      data-touch-layer="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') popover ? setPopover(undefined) : close();
      }}>
      <section aria-label={t(mode === 'forms' ? 'squadStrip.formations' : 'squadStrip.squad')}>
        <div className="strip-teams">
          {TEAMS.map((id) => {
            const own = { ...DEFAULT_TEAM_SETTINGS[id]!, ...document.teamSettings?.[id] };
            return (
              <button key={id} type="button" aria-pressed={team === id} data-testid={'focus-team-' + id}
                aria-label={teamName(id)} onClick={() => {
                  useUIStore.getState().setSquadStripTeam(id);
                  setPopover(undefined);
                }}>
                <Shirt fill={own.primaryColor} trim={own.secondaryColor} size={28} />
                <span>{teamName(id)}</span>
              </button>
            );
          })}
        </div>

        {mode === 'squad' && edit && (
          <div className="strip-segments">
            {segment(!kit, () => { setKit(false); setPopover(undefined); }, t('squadStrip.players'))}
            {segment(kit, () => { setKit(true); setPopover(undefined); }, t('squadStrip.kit'), 'strip-kit')}
          </div>
        )}
        {mode === 'forms' && (
          <div className="strip-segments">
            {segment(!saved, () => { setSaved(false); setPopover(undefined); }, t('squadStrip.ready'))}
            {segment(saved, () => { setSaved(true); setPopover(undefined); }, t('squadStrip.saved'), 'strip-saved')}
          </div>
        )}

        {mode === 'squad' && !kit && <>
          {edit && <>
            <input className="strip-name" aria-label={t('squadStrip.teamName')} placeholder={teamName(team)} maxLength={28}
              data-testid="strip-team-name"
              value={settings.name === DEFAULT_TEAM_SETTINGS[team]!.name ? '' : settings.name}
              onChange={(e) => store.updateTeamSettings(team, { name: e.target.value })} />
            <button type="button" className="strip-soft" data-testid="strip-add" data-full={!room || undefined}
              onClick={(e) => { setPopover({ kind: room ? 'add' : 'full', x: at(e) }); setNumber(''); }}>+ {t('squadStrip.player')}</button>
          </>}
          {scroller(t('squadStrip.squad'), players.map((p) => {
            const on = !!findOnBoard(elements, p);
            const fill = isKeeper(p) ? keeperColor : settings.primaryColor;
            const action = t(edit ? 'squadStrip.editPlayer' : on ? 'squadStrip.takeOff' : 'squadStrip.putOn');
            return (
              <button key={p.id} type="button" className="strip-tile" data-testid="strip-player"
                aria-label={`${p.number} ${p.name}: ${action}`}
                aria-pressed={edit ? chosen?.id === p.id : on} disabled={!edit && !usable(p)}
                draggable={!edit && !on && usable(p)}
                onDragStart={(e) => e.dataTransfer.setData('text/plain',
                  JSON.stringify({ team, name: p.name, number: p.number, isGoalkeeper: isKeeper(p) }))}
                onClick={(e) => (edit ? setPopover({ kind: 'player', id: p.id, x: at(e) }) : toggleOnBoard(p))}>
                <Shirt fill={fill} trim={ink(fill, settings.secondaryColor)} number={p.number} text={ink(fill, settings.secondaryColor)} />
                <span>{p.name}</span>
              </button>
            );
          }))}
          {edit && !players.length && (
            <button type="button" className="strip-soft" data-testid="strip-paste" data-full={!room || undefined}
              onClick={(e) => setPopover({ kind: room ? 'paste' : 'full', x: at(e) })}>{t('squadStrip.pasteList')}</button>
          )}
        </>}

        {mode === 'squad' && kit && <>
          <div className="strip-segments">
            {(['kits', 'primaryColor', 'secondaryColor', 'goalkeeperColor'] as const).map((id) =>
              segment(part === id, () => setPart(id), t(`squadStrip.part.${id}`), 'strip-part-' + id))}
          </div>
          {scroller(t('squadStrip.kit'), part === 'kits' ? [myKit && (
            <button key="mine" type="button" className="strip-kit mine" data-testid="strip-kit-mine" aria-pressed={wearsMyKit}
              onClick={() => store.updateTeamSettings(team, { ...myKit })}>
              <Shirt fill={myKit.primaryColor} trim={myKit.secondaryColor} />
              <Shirt fill={myKit.goalkeeperColor} trim="#0b1425" size={22} />
              <span>{t('squadStrip.myKit')}</span>
            </button>
          ), ...TEAM_KIT_PRESETS.map((preset) => (
            <button key={preset.id} type="button" className="strip-kit" data-testid={'strip-kit-' + preset.id}
              aria-label={t(preset.labelKey)}
              aria-pressed={preset.primaryColor === settings.primaryColor && preset.secondaryColor === settings.secondaryColor
                && preset.goalkeeperColor === keeperColor}
              onClick={() => store.updateTeamSettings(team, {
                primaryColor: preset.primaryColor, secondaryColor: preset.secondaryColor, goalkeeperColor: preset.goalkeeperColor,
              })}>
              <Shirt fill={preset.primaryColor} trim={preset.secondaryColor} />
              <Shirt fill={preset.goalkeeperColor} trim="#0b1425" size={22} />
            </button>
          )), saveKitButton] : <>
            {saveKitButton}
            {PALETTE.map((hex) => (
              <button key={hex} type="button" className="strip-color" aria-label={hex} aria-pressed={settings[part] === hex}
                onClick={() => store.updateTeamSettings(team, { [part]: hex })}><i style={{ background: hex }} /></button>
            ))}
            <label className="strip-custom">
              <input type="color" value={settings[part] ?? keeperColor}
                onChange={(e) => store.updateTeamSettings(team, { [part]: e.target.value })} />
              {t('squadStrip.custom')}
            </label>
          </>)}
        </>}

        {mode === 'forms' && !saved && scroller(t('squadStrip.formations'), formations.map((f) => (
          <button key={f.id} type="button" className="strip-shape" disabled={locked} data-testid={'focus-formation-' + f.id}
            title={locked ? t('squadStrip.locked') : undefined} onClick={() => apply(f)}>
            <MiniPitch fill={settings.primaryColor} keeper={keeperColor} spots={f.positions.map((p) => ({
              x: team === 'away' ? 100 - p.x : p.x, y: team === 'away' ? 100 - p.y : p.y, keeper: p.role === 'GK',
            }))} />
            <span>{f.shortName}</span>
          </button>
        )))}

        {mode === 'forms' && saved && <>
          <input className="strip-name" aria-label={t('squadStrip.lineupName')} placeholder={t('squadStrip.lineupName')}
            data-testid="strip-lineup-name" value={lineupName} onChange={(e) => setLineupName(e.target.value)} onKeyDown={onEnter(saveLineup)} />
          <button type="button" className="strip-soft" data-testid="strip-lineup-save" onClick={saveLineup}>{t('squadStrip.saveBoard')}</button>
          {scroller(t('squadStrip.saved'), lineups.map((p) => (
            <div key={p.slot} className="strip-lineup">
              <button type="button" className="strip-shape" data-testid="strip-lineup" disabled={locked}
                onClick={() => loadLineup(p.slot, p.name)}>
                <span>{p.name}</span>
              </button>
              <button type="button" className="strip-icon" data-testid="strip-lineup-edit"
                aria-label={t('squadStrip.editLineup', { name: p.name })}
                onClick={(e) => setPopover({ kind: 'lineup', slot: p.slot, x: at(e) })}><Icon d="M4 20h4L20 8l-4-4L4 16Z" size={18} /></button>
            </div>
          )))}
        </>}

        {mode === 'squad' && !edit && (
          <button type="button" className="strip-soft" data-testid="strip-edit"
            onClick={() => { setEditing(true); setPopover(undefined); }}>{t('squadStrip.edit')}</button>
        )}
        {mode === 'squad' && editing && players.length > 0 && (
          <button type="button" className="strip-done" data-testid="strip-done"
            onClick={() => { setEditing(false); setKit(false); setPopover(undefined); }}>{t('squadStrip.done')}</button>
        )}
        <>
          {/* The bar underneath is hidden, so what it undoes stays in reach. */}
          <button type="button" className="strip-icon" data-testid="focus-undo" aria-label={t('squadStrip.undo')} disabled={!canUndo}
            onClick={store.undo}><Icon d="M9 4 3 10l6 6M4 10h10q7 0 7 9" /></button>
          <button type="button" className="strip-icon redo" data-testid="focus-redo" aria-label={t('squadStrip.redo')} disabled={!canRedo}
            onClick={store.redo}><Icon d="M15 4l6 6-6 6M20 10H10q-7 0-7 9" /></button>
        </>
        {mode === 'forms' && (
          <button type="button" className="strip-icon" data-testid="focus-clear" aria-label={t('squadStrip.clear')}
            title={t('squadStrip.clear')} disabled={!elements.some((el) => !store.isElementLocked(el.id))}
            onClick={() => confirm(t('squadStrip.clear'), t('squadStrip.clearWarning'), t('squadStrip.clear'),
              () => { store.selectAll(); store.deleteSelected(); }, true)}>
            <Icon d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
          </button>
        )}
        <CloseButton data-testid="strip-close" aria-label={t('squadStrip.close')} onClick={close} />
      </section>

      {(chosen || adding || pasting || full || lineup) && (
        <div className="strip-popover" data-testid="strip-popover"
          style={{ left: `clamp(8px, ${popover!.x}px - ${pasting ? 176 : full ? 230 : 270}px, 100% - ${pasting ? 360 : full ? 468 : 548}px)` }}>
          {chosen && <>
            <button type="button" className="strip-icon" aria-label={t('squadStrip.lower')}
              onClick={() => changePlayer(chosen.id, { number: Math.max(1, chosen.number - 1) })}>−</button>
            <b>{chosen.number}</b>
            <button type="button" className="strip-icon" aria-label={t('squadStrip.raise')}
              onClick={() => changePlayer(chosen.id, { number: Math.min(99, chosen.number + 1) })}>+</button>
            {/* Written when the coach leaves the field, so that one rename is one step of undo. */}
            <input key={chosen.id} aria-label={t('settings.name')} data-testid="strip-player-name" defaultValue={chosen.name}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
              onBlur={(e) => {
                const value = e.target.value.trim();
                if (value && value !== chosen.name) changePlayer(chosen.id, { name: value });
              }} />
            <button type="button" aria-pressed={isKeeper(chosen)}
              onClick={() => changePlayer(chosen.id, { isGoalkeeper: !isKeeper(chosen) })}>{t('squadStrip.goalkeeper')}</button>
            <button type="button" className="strip-danger" data-testid="strip-remove" onClick={() => {
              const element = findOnBoard(elements, chosen);
              if (element && !store.isElementLocked(element.id)) toggleOnBoard(chosen);
              changeSquad((list) => list.filter((p) => p.id !== chosen.id));
              setPopover(undefined);
            }}>{t('squadStrip.remove')}</button>
            {closePopover}
          </>}
          {full && (
            <div className="strip-full">
              <span role="status">{t(pro ? 'settings.squadFull' : 'settings.squadFullFree')}</span>
              {closePopover}
            </div>
          )}
          {adding && !full && <>
            <input className="strip-number" aria-label={t('squadStrip.number')} inputMode="numeric" value={number}
              placeholder={String(nextNumber())} data-testid="strip-new-number"
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 2))} onKeyDown={onEnter(add)} />
            <input autoFocus aria-label={t('settings.name')} placeholder={t('squadStrip.nameAndEnter')} value={name}
              data-testid="strip-new-name" onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(add)} onPaste={paste} />
            <button type="button" className="strip-done" data-testid="strip-new-add" disabled={!room} onClick={add}>{t('squadStrip.add')}</button>
            <button type="button" onClick={() => setPopover({ kind: 'paste', x: popover!.x })}>{t('squadStrip.pasteList')}</button>
            {closePopover}
          </>}
          {pasting && (
            <div className="strip-paste">
              <label htmlFor="strip-bulk">{t('squadStrip.pasteHint')}</label>
              <textarea id="strip-bulk" data-testid="strip-bulk" value={bulk} onChange={(e) => setBulk(e.target.value)}
                placeholder={t('squadStrip.pasteExample')} />
              <div>
                <button type="button" className="strip-done" data-testid="strip-bulk-add" disabled={!parsed.length || !room}
                  onClick={() => { addPlayers(parsed); setBulk(''); setPopover(undefined); }}>
                  {t('squadStrip.addCount', { count: Math.min(parsed.length, room) })}
                </button>
                {closePopover}
              </div>
            </div>
          )}
          {lineup && <>
            <input aria-label={t('squadStrip.lineupName')} defaultValue={lineup.name} key={lineup.slot}
              onChange={(e) => store.renameLineupPreset(lineup.slot, e.target.value)} />
            <button type="button" className="strip-danger" onClick={() => {
              setPopover(undefined);
              store.removeLineupPreset(lineup.slot);
            }}>{t('squadStrip.remove')}</button>
            {closePopover}
            <div className="strip-lineup-players">
              {lineup.players.map((player, i) => (
                <button key={player.id} type="button" data-testid="focus-lineup-player" onClick={() => {
                  store.addElement({ ...structuredClone(player), id: crypto.randomUUID() });
                  deselect();
                  store.markDirty();
                }}>{player.number ?? (player.label ? '' : '#' + (i + 1))} {player.label}</button>
              ))}
            </div>
          </>}
        </div>
      )}
    </div>
  );
}
