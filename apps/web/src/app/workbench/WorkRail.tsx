/** The menu at the side: what a coach works on, and at the bottom help and everything rare. */

import { useEffect, useRef, useState } from 'react';
import { LanguageSwitcher, useTranslation } from '@tmc/ui';
import { useUIStore } from '../../store/useUIStore';
import { WorkIcon } from './icons';
import type { WorkPanel } from './workbench';
import './workbench.css';

export type RailItem = WorkPanel | 'board';

export interface MoreActions {
  onOpenSettings: () => void;
  onOpenPalette?: () => void;
  onOpenShortcuts?: () => void;
  onNavigate?: (path: string) => void;
  version?: string;
}

interface WorkRailProps extends MoreActions {
  items: readonly RailItem[];
  active: RailItem | null;
  onPick: (item: RailItem) => void;
  onHelp?: () => void;
}

const LINKS = [
  ['/changelog', 'workbench.news'],
  ['/privacy', 'footer.privacy'],
  ['/terms', 'footer.terms'],
  ['/cookies', 'footer.cookies'],
  ['/report-bug', 'footer.reportBug'],
] as const;

export function WorkRail({ items, active, onPick, onHelp, ...more }: WorkRailProps) {
  const { t } = useTranslation();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    if (!isMoreOpen) return;
    const onDown = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setIsMoreOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMoreOpen(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [isMoreOpen]);

  const action = (label: string, run: () => void, testId?: string) => (
    <button type="button" data-testid={testId} onClick={() => { setIsMoreOpen(false); run(); }}>{label}</button>
  );

  return (
    <nav className="work-rail print:hidden" aria-label={t('workbench.menu')} data-testid="work-rail">
      {items.map((item) => (
        <div key={item} data-tour={item === 'library' ? 'projects' : undefined}>
          <button type="button" className="work-rail-item" data-testid={`rail-${item}`} aria-pressed={active === item}
            title={item === 'library' ? t('topbar.openProjects') : undefined} onClick={() => onPick(item)}>
            <WorkIcon name={item} />
            {t(`workbench.items.${item}`)}
          </button>
        </div>
      ))}
      <div className="mt-auto" />
      {onHelp && (
        <button type="button" className="work-rail-item" data-testid="rail-help" onClick={onHelp}>
          <WorkIcon name="help" />
          {t('workbench.help')}
        </button>
      )}
      <div ref={menu} className="relative">
        <button type="button" className="work-rail-item" data-testid="rail-more" aria-expanded={isMoreOpen}
          onClick={() => setIsMoreOpen(!isMoreOpen)}>
          <WorkIcon name="more" />
          {t('workbench.more')}
        </button>
        {isMoreOpen && (
          <div className="work-more" data-testid="more-menu" role="group" aria-label={t('workbench.more')}>
            {action(t('common.settings'), more.onOpenSettings, 'more-settings')}
            {more.onOpenPalette && action(t('workbench.commands'), more.onOpenPalette)}
            {more.onOpenShortcuts && action(t('cheatsheet.title'), more.onOpenShortcuts)}
            {action(t(theme === 'light' ? 'topbar.themeToDark' : 'topbar.themeToLight'), () => useUIStore.getState().toggleTheme())}
            <div className="flex items-center justify-between px-3 py-1 text-sm">{t('workbench.language')}<LanguageSwitcher /></div>
            <hr />
            {LINKS.map(([path, label]) => (
              <a key={path} href={path} onClick={(event) => {
                if (!more.onNavigate) return;
                event.preventDefault();
                more.onNavigate(path);
              }}>
                {t(label)}
                {path === '/changelog' && more.version && <span className="ml-auto text-xs text-muted">v{more.version}</span>}
              </a>
            ))}
            <a href="mailto:support@tacticsmadeclear.store">{t('footer.contact')}</a>
          </div>
        )}
      </div>
    </nav>
  );
}
