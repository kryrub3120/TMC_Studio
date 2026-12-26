/** Vertical rail that switches the editor side panel. */

import type { ReactNode } from 'react';
import { useTranslation } from '@tmc/ui';

export type BoardPanel = 'library' | 'graphic' | 'exercise' | 'session' | 'add' | 'squad' | 'formations' | 'pitch';

/** The first four open a list under the pitch; the rest are tools for the board. */
const PANELS: BoardPanel[] = ['library', 'graphic', 'exercise', 'session', 'add', 'squad', 'formations', 'pitch'];
const LABELS: Partial<Record<BoardPanel, string>> = {
  graphic: 'boardRail.menu.graphic', exercise: 'boardRail.menu.exercise', session: 'boardRail.menu.session',
};

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width={30}
      height={30}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-[30px] w-[30px] shrink-0"
    >
      {children}
    </svg>
  );
}

/** Every panel gets its own simple outline icon. */
const ICONS: Record<BoardPanel, ReactNode> = {
  library: (
    <Icon>
      <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
      <path d="M10 4h4.5A1.5 1.5 0 0 1 16 5.5v13a1.5 1.5 0 0 1-1.5 1.5H10" />
      <path d="M18 6.5l2 .5-2.5 11.5-2-.5" />
    </Icon>
  ),
  graphic: (
    <Icon>
      <rect x="4" y="5" width="16" height="14" rx="1.5" />
      <path d="M4 16l5-5 4 4 3-3 4 4M15 9h.01" />
    </Icon>
  ),
  add: (
    <Icon>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8.5v7M8.5 12h7" />
    </Icon>
  ),
  squad: (
    <Icon>
      <circle cx="9" cy="8" r="2.5" />
      <path d="M4.5 19a4.5 4.5 0 0 1 9 0" />
      <circle cx="16.5" cy="9.5" r="2" />
      <path d="M15.5 14.2a4 4 0 0 1 4 4.3" />
    </Icon>
  ),
  formations: (
    <Icon>
      <rect x="4" y="3.5" width="16" height="17" rx="2" />
      <circle cx="12" cy="7.5" r="1.2" />
      <circle cx="8.5" cy="12" r="1.2" />
      <circle cx="15.5" cy="12" r="1.2" />
      <circle cx="12" cy="16.5" r="1.2" />
    </Icon>
  ),
  exercise: (
    <Icon>
      <path d="M7 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  ),
  session: (
    <Icon>
      <rect x="4" y="5.5" width="16" height="14" rx="2" />
      <path d="M4 10h16M8 3.5v4M16 3.5v4" />
      <path d="M8 14h2M12 14h2M16 14h.5" />
    </Icon>
  ),
  pitch: (
    <Icon>
      <rect x="3" y="4.5" width="18" height="15" rx="1.5" />
      <path d="M12 4.5v15" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M3 9h3v6H3M21 9h-3v6h3" />
    </Icon>
  ),
};

export function BoardRail({
  active,
  strip,
  onSelect,
}: {
  active: BoardPanel | null;
  /** The bottom strip that is open, marked next to the side panel. */
  strip: BoardPanel | null;
  onSelect: (panel: BoardPanel) => void;
}) {
  const { t } = useTranslation();
  return (
    <nav
      aria-label={t('boardRail.tools')}
      data-testid="board-rail"
      className="flex w-20 flex-col shrink-0 self-stretch overflow-y-auto bg-surface border-r border-border"
    >
      <div className="flex min-h-full flex-col gap-1 p-1.5">
        {PANELS.map((panel) => {
          const selected = active === panel || strip === panel;
          return (
            <button
              key={panel}
              type="button"
              data-testid={`rail-${panel}`}
              aria-pressed={selected}
              onClick={() => onSelect(panel)}
              className={`flex min-h-[44px] w-full flex-[0_1_58px] flex-col ${panel === 'add' ? 'mt-2' : ''} items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-xs font-medium leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface ${
                selected
                  ? 'bg-accent/10 text-accent hover:bg-accent/15'
                  : 'text-muted hover:bg-surface2 hover:text-text'
              }`}
            >
              {ICONS[panel]}
              <span>{t(LABELS[panel] ?? `boardRail.${panel}`)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
