import { useMemo } from 'react';
import { useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';

/**
 * "← Rondopedia" / "← Throwinpedia" for coaches who opened TMC Studio from a content site.
 * `showName` keeps the site name on phones too, where a bare arrow next to "← back to board"
 * would be ambiguous (exercise editor header).
 */
export function ContentSiteReturnLink({ showName = false }: { showName?: boolean }) {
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
      className={`flex h-8 items-center gap-1 rounded-full ${showName ? "min-w-0" : "min-w-8 shrink-0 justify-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"} border border-border bg-surface2 px-2.5 text-xs font-semibold text-text hover:border-accent hover:text-accent`}
    >
      <span aria-hidden="true">←</span>
      <span className={showName ? "min-w-0 truncate" : "hidden sm:inline lg:hidden 2xl:inline"}>{target.name}</span>
    </a>
  );
}
