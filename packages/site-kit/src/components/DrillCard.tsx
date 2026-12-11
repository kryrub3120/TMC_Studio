import type { ReactNode } from 'react';
import { SaveDrillButton } from '../saved-drills';
import type { SiteLanguage } from '../types';
import { SiteIcon } from './SiteIcon';

interface DrillCardProps {
  title: string;
  href: string;
  diagram?: ReactNode;
  zone?: string;
  premiumLabel?: string;
  tags: readonly string[];
  facts: readonly string[];
  savedDrill?: { id: string; language: SiteLanguage };
  save?: { label: string; pressed: boolean; onToggle: () => void };
}

export function DrillCard({ title, href, diagram, zone, premiumLabel, tags, facts, save, savedDrill }: DrillCardProps) {
  return (
    <article className="relative min-w-0 rounded-xl border border-border bg-surface">
      <a href={href} className="block h-full focus-visible:-outline-offset-4">
        <div className="relative aspect-[10/7] overflow-hidden rounded-t-xl bg-[#2D8A3E] [&>img]:h-full [&>img]:w-full [&>img]:object-cover">
          {diagram}
          {(zone || premiumLabel) && (
            <div className="absolute left-2 right-14 top-2 flex flex-wrap gap-1 text-xs font-bold">
              {zone && <span className="rounded-md bg-white px-2 py-1 text-[#0B1220]">{zone}</span>}
              {premiumLabel && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#0B1220] px-2 py-1 text-white">
                  <span aria-hidden="true" className="text-[var(--site-accent-on-dark)]">★</span> {premiumLabel}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="p-4">
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold text-accent-text">
            {tags.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          <h3 className="mt-1 break-words text-base font-bold leading-snug">{title}</h3>
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {facts.map((fact) => <li key={fact}>{fact}</li>)}
          </ul>
        </div>
      </a>
      {savedDrill && <div className="absolute right-2 top-2"><SaveDrillButton {...savedDrill} compact /></div>}
      {save && (
        <button type="button" aria-label={save.label} aria-pressed={save.pressed} onClick={save.onToggle}
          className="kit-icon-button absolute right-2 top-2 aria-pressed:text-accent-text">
          <SiteIcon name="heart" filled={save.pressed} />
        </button>
      )}
    </article>
  );
}
