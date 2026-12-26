import { useMemo } from 'react';
import { useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';

/**
 * The way back to Rondopedia / Throwinpedia / Defensopedia for coaches who came from there.
 * A door and the name, never a bare arrow: arrows mean "one step back" inside the app.
 * `showName` keeps the name on phones too (exercise editor header).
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
      className={`flex h-8 items-center gap-1.5 rounded-full ${showName ? "min-w-0" : "min-w-8 shrink-0 justify-center [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"} border border-border bg-surface2 px-2.5 text-xs font-semibold text-text hover:border-accent hover:text-accent`}
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h9" />
      </svg>
      <span className={showName ? "min-w-0 truncate" : "hidden sm:inline"}>{target.name}</span>
    </a>
  );
}
