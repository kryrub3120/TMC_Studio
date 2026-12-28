/**
 * Buying Team while holding the Pass: both stay, so the coach sees what they will pay first.
 */

import { useTranslation } from './i18n.js';
import { useDialog } from './useDialog.js';
import { PASS_AMOUNTS, TEAM_AMOUNTS, formatAmount } from './pricingConfig.js';
import type { Cycle } from './pricingConfig.js';
import type { PassHeld } from './checkout.js';

interface PassTeamWarningProps extends PassHeld {
  /** The billing cycle chosen for Team. */
  teamCycle: Cycle;
  busy: boolean;
  onStay: () => void;
  onAddTeam: () => void;
}

export function PassTeamWarning({ currency, passCycle, teamCycle, busy, onStay, onAddTeam }: PassTeamWarningProps) {
  const { t, language } = useTranslation();
  const dialogRef = useDialog(true, onStay);
  const pass = PASS_AMOUNTS[currency][passCycle];
  const team = TEAM_AMOUNTS[currency][teamCycle];
  const money = (amount: number) => formatAmount(amount, currency, language);
  const per = (cycle: Cycle) => t(cycle === 'yearly' ? 'pricing.billing.perYear' : 'pricing.billing.perMonth');

  // Two different cycles cannot be added up: one line for each.
  const totals = passCycle === teamCycle
    ? [{ label: t('pricing.passWarning.total'), amount: pass + team, cycle: teamCycle }]
    : (['monthly', 'yearly'] as Cycle[]).map((cycle) => ({
        label: t(`pricing.passWarning.${cycle}`), amount: cycle === teamCycle ? team : pass, cycle,
      }));

  const row = (tag: string, name: string, amount: number, cycle: Cycle) => (
    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
      <div className="min-w-0">
        <div className="text-xs text-muted">{tag}</div>
        <div className="mt-0.5 text-sm font-semibold text-text">{name}</div>
      </div>
      <div className="shrink-0 whitespace-nowrap text-sm text-text">
        <strong className="font-semibold">{money(amount)}</strong>
        <span className="text-muted">{per(cycle)}</span>
      </div>
    </div>
  );

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onStay} />
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pass-team-title"
        data-testid="pass-team-warning"
        className="relative max-h-full w-full max-w-[480px] overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-2xl outline-none sm:p-6"
      >
        <h2 id="pass-team-title" className="text-lg font-bold text-text sm:text-xl">{t('pricing.passWarning.title')}</h2>
        <p className="mt-1.5 text-sm text-muted">{t('pricing.passWarning.lead')}</p>

        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface2">
          {row(t('pricing.passWarning.have'), 'Tactics Made Clear Pass', pass, passCycle)}
          {row(t('pricing.passWarning.adding'), 'TMC Studio Team', team, teamCycle)}
          <div className="flex flex-col gap-1 bg-amber-500/10 px-4 py-3">
            {totals.map((total) => (
              <div key={total.label} className="flex items-baseline justify-between gap-3 text-text">
                <span className="text-sm font-semibold">{total.label}</span>
                <span className="whitespace-nowrap">
                  <strong className="text-[22px] font-bold">{money(total.amount)}</strong>
                  <span className="text-sm text-muted">{per(total.cycle)}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <ul className="mt-4 space-y-2">
          {['duplicate', 'libraries'].map((key) => (
            <li key={key} className="flex items-start gap-2.5 text-[13px] leading-5 text-text">
              <svg aria-hidden="true" className="mt-px h-[18px] w-[18px] shrink-0 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.01" />
              </svg>
              <span>{t(`pricing.passWarning.${key}`)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] leading-5 text-muted">{t('pricing.passWarning.stop')}</p>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" onClick={onStay} className="min-h-12 flex-1 rounded-xl border border-border bg-surface2 px-4 py-2.5 text-sm font-semibold text-text">
            {t('pricing.passWarning.stay')}
          </button>
          <button type="button" onClick={onAddTeam} disabled={busy} className="min-h-12 flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-[#062016] hover:bg-accent-hover disabled:opacity-50">
            {busy ? t('pricing.processing') : t('pricing.passWarning.add')}
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">{t('pricing.passWarning.next')}</p>
      </div>
    </div>
  );
}
