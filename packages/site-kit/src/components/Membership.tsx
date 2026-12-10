import type { SiteLink } from './SiteNavigation';
import { SiteIcon } from './SiteIcon';

interface PaywallProps {
  label: string;
  title: string;
  body: string;
  primary: SiteLink;
  secondary?: SiteLink;
}

export function Paywall({ label, title, body, primary, secondary }: PaywallProps) {
  return (
    <aside className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--site-accent-soft-border)] bg-[var(--site-accent-soft)] p-5 md:flex-row md:items-center md:p-6">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2 py-1 text-xs font-bold text-white">
          <span className="text-[var(--site-accent-on-dark)]"><SiteIcon name="star" filled /></span>{label}
        </span>
        <h2 className="mt-2 text-xl font-bold leading-tight">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="kit-button kit-button-brand" href={primary.href}>{primary.label}</a>
        {secondary && <a className="kit-button kit-button-outline" href={secondary.href}>{secondary.label}</a>}
      </div>
    </aside>
  );
}

type PlanCounterProps = {
  used: number;
  allowance: { limit: number; label: string; atLimitMessage?: string } | { limit: null; label: string };
};

export function PlanCounter({ used, allowance }: PlanCounterProps) {
  const { limit, label } = allowance;
  const atLimitMessage = limit !== null && used >= limit ? allowance.atLimitMessage : undefined;
  return (
    <div role="status" className="rounded-xl border border-border bg-surface p-4">
      <p className="text-sm font-bold">{label}</p>
      {limit !== null && (
        <meter aria-label={label} min={0} max={limit} value={Math.min(used, limit)} className="kit-plan-meter mt-2 w-full" />
      )}
      {atLimitMessage && <p className="mt-2 text-sm text-muted">{atLimitMessage}</p>}
    </div>
  );
}
