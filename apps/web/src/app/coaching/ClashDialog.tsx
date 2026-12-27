import { useTranslation } from '@tmc/ui';
import { resolveClash, useSharedPlanStore } from '../../store/sharedPlan';

/** The same text changed by me and by someone else: I choose what stays. */
export function ClashDialog() {
  const { t } = useTranslation();
  const clash = useSharedPlanStore((s) => s.clashes?.[0]);
  if (!clash) return null;
  const versions = [['mine', clash.mine], ['theirs', clash.theirs]] as const;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <div role="alertdialog" aria-labelledby="clash-title" className="flex max-h-full w-full max-w-md flex-col gap-3 overflow-y-auto rounded-3xl border border-border bg-surface p-5 text-text">
        <h2 id="clash-title" className="text-lg font-bold">{t('club.clash.title')}</h2>
        <p className="text-sm text-muted">{t('club.clash.text', { field: t(`coaching.session.${clash.field}`) })}</p>
        {versions.map(([who, text]) => (
          <div key={who} className="rounded-2xl bg-surface2 p-3 text-sm">
            <b className="mb-1 block">{t(`club.clash.${who}Label`)}</b>
            <span className="whitespace-pre-wrap">{text}</span>
          </div>
        ))}
        <div className="flex flex-wrap justify-end gap-2">
          {(['mine', 'theirs', 'both'] as const).map((keep) => (
            <button key={keep} type="button" onClick={() => void resolveClash(clash, keep)}
              className="min-h-11 rounded-2xl bg-surface2 px-4 text-sm font-semibold">{t(`club.clash.${keep}`)}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
