import { useEffect, useRef, useState } from 'react';
import { useBoardPoints } from '../../store/useViewTurnStore';
import { DEFAULT_TEAM_SETTINGS, FREE_SQUAD_LIMIT, isPlayerElement, type Position, type PlayerElement, type Team } from '@tmc/core';
import { formations } from '@tmc/presets';
import { useTranslation, useLayer } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { boardSquad } from '../../utils/boardSquad';
import { TouchGestureGuide } from './TouchGestureGuide';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import './coachDock.css';

const words = {
  pl: {
    help: 'Gesty na tablicy', undo: 'Cofnij', redo: 'Ponów', close: 'Zamknij', squad: 'Skład',
    formations: 'Formacje', manage: 'Edytuj skład', clear: 'Wyczyść tablicę',
    warning: 'Usunąć niezablokowane elementy z bieżącego kroku? Pozostałe kroki i zapisane składy zostaną zachowane.',
    place: 'Wskaż miejsce na boisku', empty: 'Dodaj zawodników w ustawieniach składu.',
    load: 'Wczytaj cały skład', lineups: 'Zapisane ustawienia', choose: 'Wybierz zawodnika, a potem stuknij boisko.',
    replace: 'Ustawienie zastąpi zawodników wybranej drużyny w tym kroku.',
    locked: 'Aby zmienić ustawienie, odblokuj zawodników tej drużyny.',
    cancel: 'Anuluj', apply: 'Zastosuj', home: 'Swoi', away: 'Rywale', team3: 'Drużyna 3', team4: 'Drużyna 4',
  },
  en: {
    help: 'Board gestures', undo: 'Undo', redo: 'Redo', close: 'Close', squad: 'Squad',
    formations: 'Formations', manage: 'Edit squad', clear: 'Clear board',
    warning: 'Remove unlocked elements from this step? Other steps and saved lineups will stay intact.',
    place: 'Tap a spot on the pitch', empty: 'Add players in squad settings.',
    load: 'Load full lineup', lineups: 'Saved lineups', choose: 'Choose a player, then tap the pitch.',
    replace: 'This replaces the selected team’s players in this step.',
    locked: 'Unlock this team’s players before changing their lineup.',
    cancel: 'Cancel', apply: 'Apply', home: 'Home', away: 'Away', team3: 'Team 3', team4: 'Team 4',
  },
  es: {
    help: 'Gestos en la pizarra', undo: 'Deshacer', redo: 'Rehacer', close: 'Cerrar', squad: 'Plantilla',
    formations: 'Formaciones', manage: 'Editar plantilla', clear: 'Borrar pizarra',
    warning: '¿Eliminar los elementos desbloqueados de este paso? Se conservan los demás pasos y las alineaciones guardadas.',
    place: 'Toca un punto del campo', empty: 'Añade jugadores en los ajustes de plantilla.',
    load: 'Cargar alineación completa', lineups: 'Alineaciones guardadas', choose: 'Elige un jugador y toca el campo.',
    replace: 'Se sustituirán los jugadores del equipo elegido en este paso.',
    locked: 'Desbloquea a los jugadores de este equipo para cambiar la alineación.',
    cancel: 'Cancelar', apply: 'Aplicar', home: 'Local', away: 'Visitante', team3: 'Equipo 3', team4: 'Equipo 4',
  },
};

type Props = {
  pan: Position;
  scale: number;
  width: number;
  height: number;
  pro: boolean;
  manage: () => void;
  dismissTools: () => void;
  /** The left rail already leads to the squad and the formations. */
  squadInRail?: boolean;
};
type Panel = 'squad' | 'formations' | 'help';

export function CoachDock({ pan, scale, width, height, pro, manage, dismissTools, squadInRail }: Props) {
  const points = useBoardPoints(pan, scale);
  const { language } = useTranslation();
  const l = words[language];
  const [panel, setPanel] = useState<Panel>();
  const [team, setTeam] = useState<Team>('home');
  // A wider screen gets the strip of shirts in the bar's place; a phone keeps the sheet.
  const strip = useUIStore(s => s.breakpoint !== 'sm');
  const [placing, setPlacing] = useState<{ name: string; number?: number | null; put: (position: Position) => void }>();
  const sheet = useRef<HTMLDialogElement>(null);
  useLayer(panel !== undefined, () => setPanel(undefined));
  useLayer(placing !== undefined, () => setPlacing(undefined));
  const startY = useRef<number | undefined>(undefined);
  const canUndo = useBoardStore(s => s.historyIndex > 0);
  const canRedo = useBoardStore(s => s.historyIndex < s.history.length - 1);
  const document = useBoardStore(s => s.document);
  const squad = boardSquad(document, useUIStore(s => s.coachingProfile.squad));
  const presets = useBoardStore(s => s.document.lineupPresets) ?? [];
  const elements = useBoardStore(s => s.elements);
  const store = useBoardStore.getState();
  const colors = useBoardStore(s => s.document.teamSettings?.[team]);
  const shirt = colors?.primaryColor ?? DEFAULT_TEAM_SETTINGS[team]?.primaryColor;
  const keeper = colors?.goalkeeperColor ?? DEFAULT_TEAM_SETTINGS[team]?.goalkeeperColor;
  const players = squad.filter(p => p.team === team);
  const lineups = presets.flatMap((p, index) => p?.team === team ? [{ ...p, index }] : []);
  const current = elements.filter(el => isPlayerElement(el) && el.team === team);
  const locked = current.some(el => store.isElementLocked(el.id));
  // In a later step the players run to the new formation instead of being replaced.
  const runs = useBoardStore(s => QUICK_ANIMATION_ENABLED && s.currentStepIndex > 0);
  const close = () => setPanel(undefined);
  const open = (next: Panel) => {
    dismissTools();
    setPanel(next);
  };
  const openSquad = (next: 'squad' | 'forms') => {
    if (!strip) return open(next === 'forms' ? 'formations' : 'squad');
    dismissTools();
    useUIStore.getState().setBottomStrip(next);
  };
  const visible = !!panel;
  useEffect(() => {
    if (!visible) return;
    const dialog = sheet.current!;
    dialog.showModal();
    return () => dialog.close();
  }, [visible]);

  function confirm(title: string, description: string, action: () => void, danger = false) {
    close();
    const ui = useUIStore.getState();
    ui.showConfirmModal({
      title, description, danger, cancelLabel: l.cancel, confirmLabel: danger ? l.clear : l.apply,
      onConfirm: () => {
        ui.closeConfirmModal();
        action();
      },
    });
  }

  function replace(title: string, action: () => void, moves = false) {
    if (locked) return;
    if (current.length && !(runs && moves)) confirm(title, l.replace, action);
    else { close(); action(); }
  }

  function pickPlayer(player: PlayerElement) {
    close();
    setPlacing({
      name: player.label ?? '', number: player.number,
      put: position => {
        store.addElement({ ...structuredClone(player), id: crypto.randomUUID(), position });
        store.markDirty();
      },
    });
  }

  function history(redo: boolean) {
    dismissTools();
    if (redo) store.redo();
    else store.undo();
  }

  const placement = placing && (
    <div data-touch-layer="" className="absolute inset-0 z-40 cursor-crosshair touch-none"
      data-testid="focus-place" onClick={e => {
        const box = e.currentTarget.getBoundingClientRect();
        const { x, y } = points.board({ x: e.clientX - box.left, y: e.clientY - box.top });
        if (x < 0 || y < 0 || x > width || y > height) return;
        placing.put({ x, y });
        setPlacing(undefined);
      }}>
      <button type="button" className="coach-pill absolute bottom-4 left-1/2 -translate-x-1/2 px-4"
        onClick={e => { e.stopPropagation(); setPlacing(undefined); }}>
        {placing.number} {placing.name} · {l.place} · {l.cancel} ×
      </button>
    </div>
  );

  const content = (
        <div className="coach-body">
          <div className="flex items-center gap-2">
            {panel === 'help' ? <h2 className="text-lg font-semibold">{l.help}</h2> :
              (['squad', 'formations'] as const).map(tab => (
                <button key={tab} type="button" data-testid={'focus-' + tab} aria-pressed={tab === panel}
                  onClick={() => setPanel(tab)}>{l[tab]}</button>
              ))}
            <button type="button" className="ml-auto text-xl" aria-label={l.close} onClick={close}>×</button>
          </div>
          {panel === 'help' ? <TouchGestureGuide close={close} /> : <>
            <div className="flex flex-wrap gap-2">
              {(['home', 'away', 'team3', 'team4'] as const).map(t => (
                <button type="button" key={t} aria-pressed={team === t} data-testid={'focus-team-' + t}
                  onClick={() => setTeam(t)}>{l[t]}</button>
              ))}
            </div>
            {locked && <p className="text-amber-200">{l.locked}</p>}
            {panel === 'squad' ? <>
              <p>{players.length || lineups.length ? l.choose : l.empty}</p>
              <div className="flex flex-wrap gap-2">
                {players.map(p => (
                  <button type="button" key={p.id} disabled={!pro && squad.indexOf(p) >= FREE_SQUAD_LIMIT}
                    onClick={() => { close(); setPlacing({
                      ...p, put: pos => store.addPlayerFromSquad(team, p.name, p.number, pos, p.isGoalkeeper),
                    }); }}>
                    <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-full border border-white/60"
                      style={{ backgroundColor: (p.isGoalkeeper ?? p.number === 1) ? keeper : shirt }} />
                    <b className="mr-2">{p.number}</b>{p.name}
                  </button>
                ))}
                <button type="button" onClick={() => { close(); manage(); }}>{l.manage}</button>
              </div>
              {lineups.length > 0 && <>
                <p>{l.lineups}</p>
                {lineups.map(p => (
                  <details key={p.index}>
                    <summary className="cursor-pointer py-3">{p.name} ({p.players.length})</summary>
                    <div className="flex flex-wrap gap-2">
                      {p.players.map((player, i) => (
                        <button key={player.id} type="button" data-testid="focus-lineup-player"
                          onClick={() => pickPlayer(player)}>
                          {player.number ?? (player.label ? '' : '#' + (i + 1))} {player.label}
                        </button>
                      ))}
                      <button type="button" disabled={locked}
                        onClick={() => replace(p.name, () => store.applyLineupPreset(p.index))}>{l.load}</button>
                    </div>
                  </details>
                ))}
              </>}
            </> : (
              <div className="grid grid-cols-3 gap-2">
                {formations.map(f => (
                  <button key={f.id} type="button" disabled={locked} data-testid={'focus-formation-' + f.id}
                    onClick={() => replace(f.shortName, () => store.applyFormation(f.id, team), true)}>
                    <svg viewBox="0 0 110 70" width="100%" height="64" aria-hidden="true">
                      <rect x="3" y="3" width="104" height="64" rx="4" fill="#125342" stroke="#548d80"/>
                      <path d="M3 21H16V49H3M107 21H94V49H107M55 3V67" fill="none" stroke="#548d80"/>
                      {f.positions.map((p, i) => <circle key={i} cx={team === 'away' ? 101 - p.x * 2 : 9 + p.x * 2}
                        cy={6 + (team === 'away' ? 100 - p.y : p.y) * .58} r="3.3" stroke="#fff" strokeWidth=".6" fill={p.role === 'GK' ? keeper : shirt} />)}
                    </svg>
                    {f.shortName}
                  </button>
                ))}
              </div>
            )}
            <div className="border-t border-white/15 pt-3">
              <button type="button" data-testid="focus-clear" className="text-rose-300"
                disabled={!elements.some(el => !store.isElementLocked(el.id))}
                onClick={() => confirm(l.clear, l.warning, () => { store.selectAll(); store.deleteSelected(); }, true)}>
                {l.clear}
              </button>
            </div>
          </>}
        </div>
  );
  if (placement) return placement;

  return (
    <div data-touch-layer="" className="coach-dock" onPointerDown={e => e.stopPropagation()}
      onPointerUp={e => e.stopPropagation()}>
      <button type="button" className="coach-pill coach-help" aria-label={l.help}
        data-testid="focus-help" onClick={() => open('help')}>?</button>
      <div className="coach-pill coach-group coach-bar" data-testid="focus-dock">
        {[false, true].map(redo => (
          <button type="button" key={String(redo)} className="coach-tile" aria-label={redo ? l.redo : l.undo} disabled={redo ? !canRedo : !canUndo}
            data-testid={redo ? 'focus-redo' : 'focus-undo'} onClick={() => history(redo)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
              style={{ transform: redo ? 'scaleX(-1)' : undefined }}>
              <path d="M9 4 3 10l6 6M4 10h10q7 0 7 9"/>
            </svg>
            <span>{redo ? l.redo : l.undo}</span>
          </button>
        ))}
        {!squadInRail && <button type="button" className="coach-launch" data-testid="focus-open" aria-expanded={!!panel}
          onPointerDown={e => { startY.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerUp={e => { if ((startY.current ?? 0) - e.clientY > 26) openSquad('squad'); }}
          onClick={() => openSquad('squad')}>
          {!strip && <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="m5 15 7-7 7 7"/></svg>}
          {strip ? l.squad : l.squad + ' · ' + l.formations}
        </button>}
        {!squadInRail && strip && <button type="button" data-testid="focus-open-formations" onClick={() => openSquad('forms')}>{l.formations}</button>}
      </div>
      {panel && <dialog ref={sheet} className={'coach-sheet ' + (panel === 'help' ? 'guide' : '')}
        aria-label={panel === 'help' ? l.help : l.squad + ' · ' + l.formations}
        onCancel={close} onKeyDown={e => e.stopPropagation()} onClick={e => {
          if (e.target === e.currentTarget) close();
        }}>
        {content}
      </dialog>}
    </div>
  );
}
