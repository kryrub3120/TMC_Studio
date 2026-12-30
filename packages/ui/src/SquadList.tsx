/** The squads of a Club in Settings: one row each, and many added at once from a pasted list. */
import { useState } from 'react';
import { Button } from './Button.js';
import { useTranslation } from './i18n.js';
import { parseSquadList } from './parseSquadList.js';

interface SquadListProps {
  squads: { id: string; name: string; staff: string[] }[];
  people: { userId: string; name: string }[];
  squadLimit: number;
  staffLimit: number;
  active: boolean;
  onSetStaff: (squadId: string, userId: string, on: boolean) => void;
  /** Adds all of them or none. */
  onAddMany: (names: string[]) => Promise<void>;
  /** The message for a failed adding. */
  errorText: (error: unknown) => string;
}

export function SquadRows({ squads, people, staffLimit, active, onSetStaff }: Pick<SquadListProps, 'squads' | 'people' | 'staffLimit' | 'active' | 'onSetStaff'>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<string[]>([]);
  return (
    <div className="space-y-1.5">
      {squads.map((squad) => {
        const expanded = open.includes(squad.id);
        const names = people.filter((p) => squad.staff.includes(p.userId)).map((p) => p.name.split(' ')[0]).join(', ');
        return (
          <div key={squad.id} className="rounded-lg border border-border bg-surface2">
            <button
              type="button"
              aria-expanded={expanded}
              className="flex min-h-11 w-full items-center gap-2 px-3 text-left"
              onClick={() => setOpen(expanded ? open.filter((id) => id !== squad.id) : [...open, squad.id])}
            >
              <span className={`text-muted ${expanded ? 'rotate-90' : ''}`} aria-hidden="true">›</span>
              <span className="max-w-[60%] flex-none truncate text-sm font-medium text-text">{squad.name}</span>
              <span className="min-w-0 flex-1 truncate text-xs text-muted">{names || t('organizationPanel.squads.noStaff')}</span>
              <span className="text-xs text-muted">{squad.staff.length}/{staffLimit}</span>
            </button>
            {expanded && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 px-3 pb-2 pl-7">
                {people.map((p) => (
                  <label key={p.userId} className="flex min-h-9 items-center gap-1.5 text-sm text-muted">
                    <input
                      type="checkbox"
                      checked={squad.staff.includes(p.userId)}
                      disabled={!active || (!squad.staff.includes(p.userId) && squad.staff.length >= staffLimit)}
                      onChange={(e) => onSetStaff(squad.id, p.userId, e.target.checked)}
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function SquadBulkAdd({ squads, squadLimit, onAddMany, errorText }: Pick<SquadListProps, 'squads' | 'squadLimit' | 'onAddMany' | 'errorText'>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const rows = parseSquadList(text, squads.map((s) => s.name));
  const names = rows.filter((row) => row.kind === 'new').map((row) => row.name);
  const free = Math.max(0, squadLimit - squads.length);
  const over = names.length - free;
  const wrong = rows.filter((row) => row.kind === 'invalid' || row.kind === 'long').length;

  const close = () => { setOpen(false); setText(''); };
  const add = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await onAddMany(names);
      setMessage({ error: false, text: t('organizationPanel.squads.added', { count: names.length }) });
      close();
    } catch (error) {
      // The list stays in the field: nothing was added.
      setMessage({ error: true, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  };

  const status = message && (
    <p role={message.error ? 'alert' : 'status'} className={`rounded-lg border p-2 text-sm ${message.error ? 'border-red-500/50 text-red-400' : 'border-accent/50 text-text'}`}>
      {message.text}
    </p>
  );
  if (!open) {
    if (!free) return status;
    return (
      <>
        {status}
        <button type="button" className="min-h-11 text-sm font-semibold text-accent" onClick={() => { setOpen(true); setMessage(null); }}>
          {t('organizationPanel.squads.paste')}
        </button>
      </>
    );
  }
  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <label className="block text-sm font-semibold text-text">
        {t('organizationPanel.squads.listLabel')}
        <span className="block text-xs font-normal text-muted">{t('organizationPanel.squads.listHint')}</span>
        <textarea
          autoFocus
          spellCheck={false}
          rows={6}
          className="mt-1.5 block w-full rounded-lg border border-border bg-surface2 px-3 py-2 text-base font-normal text-text"
          placeholder={'U13\nU14\nU15'}
          value={text}
          onChange={(e) => { setText(e.target.value); setMessage(null); }}
        />
      </label>
      {rows.length > 0 && (
        <ul className="max-h-48 overflow-y-auto border-t border-border" tabIndex={0} aria-label={t('organizationPanel.squads.checked')}>
          {rows.map((row, index) => (
            <li key={index} className="flex justify-between gap-2 border-b border-border py-1 text-sm">
              <span className={`min-w-0 break-words ${row.kind === 'exists' || row.kind === 'repeated' ? 'text-muted line-through' : 'text-text'}`}>
                {row.name || t('organizationPanel.squads.noName')}
              </span>
              {row.kind !== 'new' && (
                <span className={`flex-none text-right text-xs ${row.kind === 'invalid' || row.kind === 'long' ? 'font-semibold text-red-400' : 'text-muted'}`}>
                  {t(`organizationPanel.squads.row.${row.kind}`, { length: row.name.length })}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {over > 0 ? (
        <p role="alert" className="text-sm text-red-400">
          {t('organizationPanel.squads.tooMany', { total: names.length, free, over })}{' '}
          <a className="text-accent underline" href="/pricing#club" target="_blank" rel="noreferrer">{t('organizationPanel.squads.contact')}</a>
        </p>
      ) : wrong > 0 && <p role="alert" className="text-sm text-red-400">{t('organizationPanel.squads.fix', { rows: wrong })}</p>}
      {status}
      <p className="text-xs text-muted">{t('organizationPanel.squads.free', { free, limit: squadLimit })}</p>
      <div className="flex gap-2">
        <Button variant="primary" size="sm" disabled={busy || !names.length || over > 0 || wrong > 0} onClick={() => void add()}>
          {t('organizationPanel.squads.addMany', { total: names.length })}
        </Button>
        <button type="button" className="min-h-11 px-3 text-sm text-muted" onClick={() => { close(); setMessage(null); }}>
          {t('organizationPanel.squads.cancel')}
        </button>
      </div>
    </div>
  );
}
