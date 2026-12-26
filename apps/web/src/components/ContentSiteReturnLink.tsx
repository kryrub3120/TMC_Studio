import { useMemo } from 'react';
import { useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';
import { askOnExitClick } from '../lib/askOnExitClick';

/**
 * A door and "Rondopedia" / "Throwinpedia" for coaches who opened TMC Studio from a content site.
 * A door, never an arrow: it leaves
 * TMC Studio, while an arrow goes one step back inside it. `showName` keeps the site name on
 * phones too (exercise editor header).
 */
export function ContentSiteReturnLink({ showName = false }: { showName?: boolean }) {
  const { t } = useTranslation();
  const target = useMemo(() => readContentSiteReturn(), []);
  if (!target) return null;
  const label = t('common.backToSite', { site: target.name });
  return (
    <a
      href={target.href}
      onClick={askOnExitClick}
      aria-label={label}
      title={label}
      data-testid="content-site-return"
      className={`flex h-8 items-center gap-1 rounded-full ${showName ? "min-w-0" : "min-w-8 shrink-0 justify-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"} border border-border bg-surface2 px-2.5 text-xs font-semibold text-text hover:border-accent hover:text-accent`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d="M14 4H6v16h8M11 12h10M17 8l4 4-4 4" />
      </svg>
      <span className={showName ? "min-w-0 truncate" : "hidden sm:inline"}>{target.name}</span>
    </a>
  );
}
