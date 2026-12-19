import { useMemo } from 'react';
import { useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';

/** "← Rondopedia" / "← Throwinpedia" for coaches who opened TMC Studio from a content site. */
export function ContentSiteReturnLink() {
  const { t } = useTranslation();
  const target = useMemo(() => readContentSiteReturn(), []);
  if (!target) return null;
  const label = t('common.backToSite', { site: target.name });
  return (
    <a
      href={target.href}
      aria-label={label}
      title={label}
      data-testid="content-site-return"
      className="flex h-8 shrink-0 items-center gap-1 rounded-full border border-border bg-surface2 px-2.5 text-xs font-semibold text-text hover:border-accent hover:text-accent"
    >
      <span aria-hidden="true">←</span>
      <span className="hidden sm:inline">{target.name}</span>
    </a>
  );
}
