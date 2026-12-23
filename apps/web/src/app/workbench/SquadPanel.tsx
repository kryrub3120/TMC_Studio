/** The team beside the pitch: players to place, the roster to edit, formations and saved lineups. */

import { useState, type FormEvent } from 'react';
import { DEFAULT_TEAM_SETTINGS, FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT, isPlayerElement, type SquadPlayer, type Team } from '@tmc/core';
import { formations } from '@tmc/presets';
import { formatOptionShortcut, useTranslation } from '@tmc/ui';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { boardSquad } from '../../utils/boardSquad';

const TEAMS: Team[] = ['home', 'away', 'team3', 'team4'];
const MAX_LINEUPS = 50;

interface SquadPanelProps {
  isPro: boolean;
  isWide: boolean;
  onOpenSettings: () => void;
  onUpgrade: () => void;
  onEditLineup: (slot: number) => void;
}

/** A field that saves when the coach leaves it, so that one name is one change. */
function RosterField({ value, onSave, ...input }: { value: string; onSave: (value: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input {...input} value={draft ?? value} onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
      onBlur={() => {
        const next = draft?.trim();
        if (next && next !== value) onSave(next);
        setDraft(null);
      }} />
  );
}

export function SquadPanel({ isPro, isWide, onOpenSettings, onUpgrade, onEditLineup }: SquadPanelProps) {
  const { t } = useTranslation();
  const [team, setTeam] = useState<Team>('home');
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [lineupName, setLineupName] = useState('');
  const document = useBoardStore((s) => s.document);
  const elements = useBoardStore((s) => s.elements);
  const isLaterStep = useBoardStore((s) => QUICK_ANIMATION_ENABLED && s.currentStepIndex > 0);
  const saved = useUIStore((s) => s.coachingProfile.squad);
  const squad = boardSquad(document, saved);
  const store = useBoardStore.getState();
  const settings = document.teamSettings?.[team] ?? DEFAULT_TEAM_SETTINGS[team];
  const shirt = settings?.primaryColor;
  const keeper = settings?.goalkeeperColor ?? shirt;
  const players = squad.filter((player) => player.team === team);
  const presets = document.lineupPresets ?? [];
  const lineups = presets.flatMap((preset, slot) => (preset?.team === team ? [{ ...preset, slot }] : []));
  /** The first nine lineups have Alt and their number unless the coach chose otherwise. */
  const shortcutOf = (lineup: { slot: number; shortcut?: number | null }) =>
    lineup.shortcut === undefined && lineup.slot < 9 ? lineup.slot + 1 : lineup.shortcut;
  const onPitch = elements.filter((element) => isPlayerElement(element) && element.team === team);
  const isTeamLocked = onPitch.some((element) => store.isElementLocked(element.id));
  const isFull = isPro ? players.length >= PREMIUM_SQUAD_PER_TEAM_LIMIT : squad.length >= FREE_SQUAD_LIMIT;
  const teamName = (id: Team) => document.teamSettings?.[id]?.name || t(`squadBench.${id}`);
  const isKeeper = (player: SquadPlayer) => player.isGoalkeeper ?? player.number === 1;

  /** Players already on the pitch are replaced, so ask first; in a later step they run there instead. */
  function replace(title: string, action: () => void, runs = false) {
    if (!onPitch.length || (isLaterStep && runs)) return action();
    const ui = useUIStore.getState();
    ui.showConfirmModal({
      title, description: t('workbench.replaceTeam', { team: teamName(team) }), danger: false,
      cancelLabel: t('confirm.cancel'), confirmLabel: t('squadBench.applySelectedLineup'),
      onConfirm: () => { ui.closeConfirmModal(); action(); },
    });
  }

  function addPlayer(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || isFull) return;
    const taken = new Set(players.map((player) => player.number));
    let next = Number(number);
    if (!next) for (next = 1; taken.has(next); next += 1);
    store.addSquadPlayer(name.trim(), next, team);
    setName('');
    setNumber('');
  }

  function saveLineup(event: FormEvent) {
    event.preventDefault();
    const free = presets.findIndex((preset) => !preset);
    const slot = free === -1 ? presets.length : free;
    if (!lineupName.trim() || slot >= MAX_LINEUPS) return;
    const isSaved = store.saveLineupPreset(slot, team, lineupName.trim());
    useUIStore.getState().showToast(isSaved ? t('settings.lineupSaved', { slot: slot + 1 }) : t('settings.lineupNeedsPlayers'));
    if (isSaved) setLineupName('');
  }

  return (
    <div className="p-4" data-tour="squad">
      <div className="mb-4 grid grid-cols-2 gap-2" role="group" aria-label={t('squadBench.teams')}>
        {TEAMS.map((id) => (
          <button type="button" key={id} className="work-choice" aria-pressed={team === id} data-testid={`squad-team-${id}`} onClick={() => setTeam(id)}>
            <span className="h-3 w-3 shrink-0 rounded-full border border-black/20"
              style={{ backgroundColor: (document.teamSettings?.[id] ?? DEFAULT_TEAM_SETTINGS[id])?.primaryColor }} />
            <span className="truncate">{teamName(id)}</span>
          </button>
        ))}
      </div>
      <div className={isWide ? 'grid grid-cols-2 gap-8' : 'grid grid-cols-1 gap-6'}>
        <section>
          <h3 className="work-heading">{t('workbench.players')}</h3>
          <p className="mb-2 text-xs text-muted">{t(players.length ? 'workbench.playersHint' : 'workbench.noPlayers')}</p>
          <ul className="grid gap-1.5">
            {players.map((player) => {
              const isLocked = !isPro && squad.indexOf(player) >= FREE_SQUAD_LIMIT;
              return (
                <li key={player.id} className="work-player" data-testid="squad-player">
                  <button type="button" draggable={!isLocked} disabled={isLocked} className="work-shirt" data-testid="squad-place"
                    style={{ backgroundColor: isKeeper(player) ? keeper : shirt }}
                    title={t(isLocked ? 'squadBench.unlockSlots' : 'workbench.place', { name: player.name })}
                    aria-label={t('workbench.place', { name: player.name })}
                    onDragStart={(event) => event.dataTransfer.setData('text/plain', JSON.stringify(player))}
                    onClick={() => store.addPlayerFromSquad(team, player.name, player.number, undefined, isKeeper(player))}>
                    {player.number}
                  </button>
                  <RosterField value={player.name} maxLength={40} className="min-w-0 flex-1" aria-label={t('squadBench.namePlaceholder')}
                    data-testid="squad-player-name" onSave={(next) => store.updateSquadPlayer(player.id, { name: next })} />
                  <RosterField value={String(player.number)} inputMode="numeric" maxLength={2} className="w-10 text-center tabular-nums"
                    aria-label={t('workbench.number')}
                    onSave={(next) => { if (/^\d+$/.test(next)) store.updateSquadPlayer(player.id, { number: Number(next) }); }} />
                  <button type="button" className="work-icon" title={t('squadBench.remove', { name: player.name })}
                    aria-label={t('squadBench.removeAria', { name: player.name })} onClick={() => store.removeSquadPlayer(player.id)}>×</button>
                </li>
              );
            })}
          </ul>
          {isFull ? (
            <p className="mt-3 text-sm text-muted">
              {t('workbench.squadFull')}{' '}
              {!isPro && <button type="button" className="font-semibold text-accent" onClick={onUpgrade}>{t('topbar.upgradePro')}</button>}
            </p>
          ) : (
            <form className="mt-2 flex gap-1.5" onSubmit={addPlayer}>
              <input value={number} onChange={(event) => setNumber(event.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={2}
                placeholder="#" aria-label={t('workbench.number')} className="work-input w-12 text-center" />
              <input value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder={t('squadBench.addPlayer')}
                aria-label={t('squadBench.addPlayer')} className="work-input min-w-0 flex-1" data-testid="squad-new-name" />
              <button type="submit" className="work-button" disabled={!name.trim()} aria-label={t('squadBench.addPlayer')} data-testid="squad-new-add">+</button>
            </form>
          )}
          <button type="button" className="mt-3 min-h-[44px] text-sm font-semibold text-accent" data-testid="squad-settings" onClick={onOpenSettings}>
            {t('workbench.squadSettings')}
          </button>
        </section>
        <div className="grid grid-cols-1 content-start gap-6">
          <section>
            <h3 className="work-heading">{t('workbench.lineups')}</h3>
            <ul className="grid gap-1.5" data-testid="squad-lineups">
              {lineups.map((lineup) => (
                <li key={lineup.slot} className="work-player pl-3">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{lineup.name}</span>
                  {shortcutOf(lineup) && <kbd className="shrink-0 rounded border border-border px-1 text-[11px] text-muted">{formatOptionShortcut(shortcutOf(lineup)!)}</kbd>}
                  <button type="button" className="work-icon" title={t('squadBench.editOnPitch')} aria-label={`${t('squadBench.editOnPitch')}: ${lineup.name}`}
                    data-testid="lineup-edit" onClick={() => onEditLineup(lineup.slot)}>✎</button>
                  <button type="button" className="work-button" disabled={isTeamLocked} data-testid="lineup-apply"
                    onClick={() => replace(lineup.name, () => { store.applyLineupPreset(lineup.slot); })}>{t('squadBench.applySelectedLineup')}</button>
                </li>
              ))}
            </ul>
            <form className="mt-2 flex gap-1.5" onSubmit={saveLineup}>
              <input value={lineupName} onChange={(event) => setLineupName(event.target.value)} maxLength={40} placeholder={t('workbench.saveLineup')}
                aria-label={t('workbench.saveLineup')} className="work-input min-w-0 flex-1" />
              <button type="submit" className="work-button" disabled={!lineupName.trim()}>{t('folders.save')}</button>
            </form>
          </section>
          <section>
            <h3 className="work-heading">{t('workbench.formations')}</h3>
            {isTeamLocked && <p className="mb-2 text-xs text-amber-600 dark:text-amber-300">{t('workbench.teamLocked')}</p>}
            <div className="work-tiles">
              {formations.map((formation) => (
                <button type="button" key={formation.id} className="work-tile" disabled={isTeamLocked} data-testid={`formation-${formation.id}`}
                  onClick={() => replace(formation.shortName, () => store.applyFormation(formation.id, team), true)}>
                  <svg viewBox="0 0 110 70" className="w-full" aria-hidden="true">
                    <rect x="3" y="3" width="104" height="64" rx="4" fill="#1d6b4f" stroke="#548d80" />
                    <path d="M3 21H16V49H3M107 21H94V49H107M55 3V67" fill="none" stroke="#7fb3a5" />
                    {formation.positions.map((spot, i) => (
                      <circle key={i} cx={team === 'away' ? 101 - spot.x * 2 : 9 + spot.x * 2} cy={6 + (team === 'away' ? 100 - spot.y : spot.y) * 0.58}
                        r="3.6" stroke="#fff" strokeWidth=".7" fill={spot.role === 'GK' ? keeper : shirt} />
                    ))}
                  </svg>
                  {formation.shortName}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
