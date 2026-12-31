import { Dialog, PRIMARY, QUIET, useTranslation } from '@tmc/ui';
import { useState } from 'react';
import { resolveClash, useSharedPlanStore } from '../../store/sharedPlan';

/** The same text changed by me and by someone else: I choose what stays, so there is no way to just close it. */
export function ClashDialog() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const clash = useSharedPlanStore((s) => s.clashes?.[0]);
  if (!clash) return null;
  const versions = [['mine', clash.mine], ['theirs', clash.theirs]] as const;
  const keep = async (which: 'mine' | 'theirs' | 'both') => {
    setBusy(true);
    try {
      await resolveClash(clash, which);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog size="question" role="alertdialog" history={false} busy={busy} testId="clash" title={t('club.clash.title')}
      description={t('club.clash.text', { field: t(`coaching.session.${clash.field}`) })}>
      <div className="flex flex-col gap-3">
        {versions.map(([who, text]) => (
          <div key={who} className="rounded-xl border border-border bg-surface2 p-4 text-[15px] leading-[22px] text-text">
            <b className="mb-1 block">{t(`club.clash.${who}Label`)}</b>
            <span className="whitespace-pre-wrap break-words">{text}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <button type="button" data-autofocus="" className={PRIMARY} disabled={busy} onClick={() => void keep('both')}>{t('club.clash.both')}</button>
        <div className="flex gap-3">
          <button type="button" className={QUIET} disabled={busy} onClick={() => void keep('mine')}>{t('club.clash.mine')}</button>
          <button type="button" className={QUIET} disabled={busy} onClick={() => void keep('theirs')}>{t('club.clash.theirs')}</button>
        </div>
      </div>
    </Dialog>
  );
}
