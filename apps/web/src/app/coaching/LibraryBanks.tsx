/** Above the library in a Team or a Club: which library is shown, and whose squad. */
import { useTranslation } from '@tmc/ui';
import { banksOf } from '../../lib/banks';
import { switchSquad } from '../../store/squadSync';
import { activeSquad, useClubStore } from '../../store/useClubStore';

export function LibraryBanks() {
  const { t } = useTranslation();
  const { club, squads, picked, bank, showBank } = useClubStore();
  if (!club) return null;
  const squad = activeSquad({ club, squads, picked });
  const mine = squads.filter((s) => s.organizationId === club.id);
  const label = (value: string) =>
    value === 'club' ? (club.staffOnly ? t('club.bank.club') : t('club.bank.team'))
      : value === 'staff' ? t('club.bank.staff') : t('club.bank.mine');

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2 sm:px-5" data-testid="library-banks">
      <div className="flex rounded-md border border-border bg-bg p-1" role="group" aria-label={t('club.bank.label')}>
        {banksOf(club).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={bank === value}
            onClick={() => showBank(value)}
            className={`h-9 rounded px-3 text-sm font-medium ${bank === value ? 'bg-accent text-bg' : 'text-muted hover:text-text'}`}
          >
            {label(value)}
          </button>
        ))}
      </div>
      {mine.length > 1 && (
        <select
          className="h-11 rounded-md border border-border bg-bg px-3 text-sm text-text"
          aria-label={t('club.squad')}
          value={squad?.id ?? ''}
          onChange={(event) => void switchSquad(event.target.value)}
        >
          {mine.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      {!club.active && <p className="text-xs text-muted" role="status">{t('organizationPanel.expired')}</p>}
    </div>
  );
}
