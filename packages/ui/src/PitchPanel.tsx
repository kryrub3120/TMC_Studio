/**
 * PitchPanel - Pitch appearance customization
 */

import type { PitchSettings, PitchTheme, PitchBoardPreset } from '@tmc/core';
import { PITCH_THEMES, DEFAULT_LINE_SETTINGS, PLAIN_PITCH_LINES, PITCH_BOARDS, getPitchBoardId, isPlainPitchLines } from '@tmc/core';
import { useTranslation } from './i18n.js';

export interface PitchPanelProps {
  pitchSettings: PitchSettings;
  onUpdatePitch: (settings: Partial<PitchSettings>) => void;
  isPrintMode?: boolean;
  onTogglePrintMode?: () => void;
  /**
   * Called when the user picks a board preset. Lets the host show a
   * confirm-reset dialog before applying. If omitted, the board is applied
   * directly via onUpdatePitch.
   */
  onSelectBoard?: (board: PitchBoardPreset) => void;
  /** Turns the pitch with everything on it by a quarter, clockwise. */
  onRotatePitch?: () => void;
}

/** Mini SVG preview for a board preset */
export function BoardThumb({ id }: { id: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.2,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };
  switch (id) {
    case 'half-2d':
      return (
        <svg viewBox="0 0 48 32" className="w-full h-full">
          <rect x="4" y="3" width="40" height="26" rx="2" {...common} />
          <rect x="16" y="3" width="16" height="7" {...common} />
          <path d="M19 10 a5 5 0 0 0 10 0" {...common} />
          <path d="M4 29 h40" {...common} />
          <path d="M16 29 a8 8 0 0 1 16 0" {...common} />
        </svg>
      );
    case 'penalty-2d':
      return (
        <svg viewBox="0 0 48 32" className="w-full h-full">
          <rect x="4" y="3" width="40" height="26" rx="2" {...common} />
          <rect x="9" y="3" width="30" height="16" {...common} />
          <rect x="18" y="3" width="12" height="7" {...common} />
          <path d="M21 19 a5 5 0 0 0 6 0" {...common} />
        </svg>
      );
    case 'plain':
      return (
        <svg viewBox="0 0 48 32" className="w-full h-full">
          <rect x="3" y="4" width="42" height="24" rx="2" fill="currentColor" fillOpacity="0.18" />
        </svg>
      );
    case 'full':
    default:
      return (
        <svg viewBox="0 0 48 32" className="w-full h-full">
          <rect x="3" y="4" width="42" height="24" rx="2" {...common} />
          <path d="M24 4 V28" {...common} />
          <circle cx="24" cy="16" r="5" {...common} />
          <rect x="3" y="9" width="6" height="14" {...common} />
          <rect x="39" y="9" width="6" height="14" {...common} />
        </svg>
      );
  }
}

/** Board preset button with mini preview */
function BoardButton({
  id,
  label,
  isActive,
  onClick,
}: {
  id: string;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      data-board-id={id}
      className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
        isActive ? 'bg-accent/20 ring-2 ring-accent text-text' : 'bg-surface2 hover:bg-surface2/80 text-muted'
      }`}
    >
      <div className="w-full aspect-[3/2] rounded-sm bg-pitch/30 flex items-center justify-center text-text/80">
        <BoardThumb id={id} />
      </div>
      <span className="text-[11px] leading-tight text-center text-text">{label}</span>
    </button>
  );
}

/** A small picture of a pitch: its field, stripes and lines. */
function MiniPitch({ field, stripe, line }: { field: string; stripe?: string; line?: string }) {
  return (
    <svg viewBox="0 0 48 32" className="h-8 w-full max-w-12 rounded-sm border border-white/20" aria-hidden="true">
      <rect width="48" height="32" fill={field} />
      {stripe && <path d="M0 0h12v32H0zM24 0h12v32H24z" fill={stripe} />}
      {line && <path d="M24 0v32M24 11a5 5 0 1 0 .1 0M0 9h7v14H0M48 9h-7v14h7" fill="none" stroke={line} strokeWidth="1.5" />}
    </svg>
  );
}

/** A tile that is on or off, with a picture over its name. */
function LookTile({ label, isActive, onClick, children, ...rest }: {
  label: string; isActive: boolean; onClick: () => void; children: React.ReactNode; 'data-testid'?: string;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={isActive} {...rest}
      className={`flex min-w-0 flex-col items-center gap-1.5 rounded-lg p-1.5 transition-all ${
        isActive ? 'bg-accent/20 ring-2 ring-accent' : 'bg-surface2 hover:bg-surface2/80'
      }`}>
      {children}
      <span className="text-center text-xs leading-tight text-text">{label}</span>
    </button>
  );
}

/** Theme button with preview */
function ThemeButton({
  theme,
  label,
  isActive,
  onClick,
}: {
  theme: PitchTheme;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  const colors = PITCH_THEMES[theme];
  
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      data-pitch-theme={theme}
      className={`flex min-w-0 flex-col items-center gap-1.5 p-1.5 rounded-lg transition-all ${
        isActive 
          ? 'bg-accent/20 ring-2 ring-accent' 
          : 'bg-surface2 hover:bg-surface2/80'
      }`}
    >
      {/* Mini pitch preview */}
      <div 
        className="w-full max-w-12 h-8 rounded-sm border border-white/20 relative overflow-hidden"
        style={{ backgroundColor: colors.primaryColor }}
      >
        {/* Stripes preview */}
        {colors.showStripes && (
          <>
            <div 
              className="absolute inset-y-0 left-0 w-1/4"
              style={{ backgroundColor: colors.stripeColor }}
            />
            <div 
              className="absolute inset-y-0 left-1/2 w-1/4"
              style={{ backgroundColor: colors.stripeColor }}
            />
          </>
        )}
        {/* Center line */}
        <div 
          className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2"
          style={{ backgroundColor: colors.lineColor }}
        />
        {/* Center circle */}
        <div 
          className="absolute top-1/2 left-1/2 w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2 border"
          style={{ borderColor: colors.lineColor }}
        />
      </div>
      <span className="text-xs text-text">{label}</span>
    </button>
  );
}

/** Main PitchPanel component */
export function PitchPanel({ 
  pitchSettings, 
  onUpdatePitch, 
  isPrintMode = false, 
  onTogglePrintMode,
  onSelectBoard,
  onRotatePitch,
}: PitchPanelProps) {
  const { t } = useTranslation();
  const activeBoardId = getPitchBoardId(pitchSettings);
  const handleSelectBoard = (board: PitchBoardPreset) => {
    if (onSelectBoard) {
      onSelectBoard(board);
    } else {
      const lines =
        board.lines ??
        (board.view === 'plain'
          ? PLAIN_PITCH_LINES
          : pitchSettings.view === 'plain'
            ? DEFAULT_LINE_SETTINGS
            : undefined);
      onUpdatePitch({
        view: board.view,
        projection: board.projection,
        ...(lines ? { lines } : {}),
      });
    }
  };
  const handleThemeSelect = (theme: PitchTheme) => {
    const { primaryColor, stripeColor, lineColor, showStripes } = PITCH_THEMES[theme];
    // A chosen surface has to be visible, so the print view ends.
    if (isPrintMode) onTogglePrintMode?.();
    onUpdatePitch({
      theme,
      primaryColor,
      stripeColor,
      lineColor,
      showStripes,
    });
  };

  const printActive = isPrintMode || pitchSettings.primaryColor === '#ffffff';

  // Check if all lines are hidden
  const lines = pitchSettings.lines ?? DEFAULT_LINE_SETTINGS;
  const allLinesHidden = isPlainPitchLines(lines);

  const handleLinesToggle = () => {
    if (allLinesHidden) {
      // Turn lines ON
      onUpdatePitch({
        lines: DEFAULT_LINE_SETTINGS,
        ...(pitchSettings.view === 'plain' ? { view: 'full' as const } : {}),
      });
    } else {
      // Turn lines OFF
      onUpdatePitch({ lines: PLAIN_PITCH_LINES });
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="text-xs text-muted uppercase tracking-wider">
        {t('pitchPanel.title')}
      </div>

      {/* Board view selector */}
      <div className="space-y-2">
        <label className="block text-xs text-muted">{t('pitchPanel.boardView')}</label>
        <div className="grid grid-cols-2 gap-2">
          {PITCH_BOARDS.map((board) => (
            <BoardButton
              key={board.id}
              id={board.id}
              label={t(board.labelKey)}
              isActive={activeBoardId === board.id}
              onClick={() => handleSelectBoard(board)}
            />
          ))}
        </div>
      </div>

      {/* Theme presets */}
      <div className="space-y-2">
        <label className="block text-xs text-muted">{t('pitchPanel.theme')}</label>
        <div className={`grid gap-1.5 ${onTogglePrintMode ? 'grid-cols-5' : 'grid-cols-4'}`}>
          <ThemeButton
            theme="grass"
            label={t('pitchPanel.grass')}
            isActive={!printActive && pitchSettings.theme === 'grass'}
            onClick={() => handleThemeSelect('grass')}
          />
          <ThemeButton
            theme="indoor"
            label={t('pitchPanel.indoor')}
            isActive={!printActive && pitchSettings.theme === 'indoor'}
            onClick={() => handleThemeSelect('indoor')}
          />
          <ThemeButton
            theme="chalk"
            label={t('pitchPanel.chalk')}
            isActive={!printActive && pitchSettings.theme === 'chalk'}
            onClick={() => handleThemeSelect('chalk')}
          />
          <ThemeButton
            theme="futsal"
            label={t('pitchPanel.futsal')}
            isActive={!printActive && pitchSettings.theme === 'futsal'}
            onClick={() => handleThemeSelect('futsal')}
          />
          {/* Print view: only what is shown and exported, the project keeps its colours. */}
          {onTogglePrintMode && <LookTile label={t('pitchPanel.printFriendly')} isActive={printActive} data-testid="pitch-print"
            onClick={() => {
              // Saved white by an older version of this button: back to grass.
              if (!isPrintMode && pitchSettings.primaryColor === '#ffffff') handleThemeSelect('grass');
              else onTogglePrintMode();
            }}>
            <MiniPitch field="#ffffff" line="#111111" />
          </LookTile>}
        </div>
      </div>

      {/* What is on the pitch */}
      <div className="space-y-2">
        <label className="block text-xs text-muted">{t('pitchPanel.onPitch')}</label>
        <div className="grid grid-cols-2 gap-2">
          <LookTile label={t('pitchPanel.stripes')} isActive={pitchSettings.showStripes} data-testid="pitch-stripes"
            onClick={() => onUpdatePitch({ showStripes: !pitchSettings.showStripes })}>
            <MiniPitch field={pitchSettings.primaryColor} stripe={pitchSettings.stripeColor === pitchSettings.primaryColor ? '#ffffff33' : pitchSettings.stripeColor} />
          </LookTile>
          <LookTile label={t('pitchPanel.lines')} isActive={!allLinesHidden} data-testid="pitch-lines" onClick={handleLinesToggle}>
            <MiniPitch field={pitchSettings.primaryColor} line={pitchSettings.lineColor} />
          </LookTile>
        </div>
      </div>

      {/* Custom colors section */}
      <div className="space-y-3 pt-3 border-t border-border">
        <div className="text-xs text-muted">{t('pitchPanel.customColors')}</div>
        
        {/* Primary color */}
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={pitchSettings.primaryColor}
            onChange={(e) => onUpdatePitch({ primaryColor: e.target.value, theme: 'custom' })}
            className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
          />
          <div className="flex-1">
            <label className="block text-xs text-muted mb-1">{t('pitchPanel.fieldColor')}</label>
            <input
              type="text"
              value={pitchSettings.primaryColor.toUpperCase()}
              onChange={(e) => {
                const val = e.target.value;
                if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                  onUpdatePitch({ primaryColor: val, theme: 'custom' });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono bg-surface2 border border-border rounded text-text focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>
        </div>

        {/* Line color */}
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={pitchSettings.lineColor.startsWith('rgba') ? '#ffffff' : pitchSettings.lineColor}
            onChange={(e) => onUpdatePitch({ lineColor: e.target.value, theme: 'custom' })}
            className="w-8 h-8 rounded cursor-pointer border border-border bg-transparent"
          />
          <div className="flex-1">
            <label className="block text-xs text-muted mb-1">{t('pitchPanel.lineColor')}</label>
            <input
              type="text"
              value={pitchSettings.lineColor.startsWith('rgba') ? 'white' : pitchSettings.lineColor.toUpperCase()}
              onChange={(e) => {
                const val = e.target.value;
                if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                  onUpdatePitch({ lineColor: val, theme: 'custom' });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono bg-surface2 border border-border rounded text-text focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="#FFFFFF"
            />
          </div>
        </div>
      </div>

      {/* Orientation toggle */}
      <div className="space-y-2 pt-3 border-t border-border">
        <div className="text-xs text-muted">{t('pitchPanel.orientation')}</div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-pressed={pitchSettings.orientation === 'landscape'}
            onClick={() => onUpdatePitch({ orientation: 'landscape' })}
            className={`flex-1 px-3 py-2 text-xs rounded-lg transition-colors ${
              pitchSettings.orientation === 'landscape'
                ? 'bg-accent text-[#062016]'
                : 'bg-surface2 text-text hover:bg-surface2/80'
            }`}
          >
            ↔ {t('pitchPanel.landscape')}
          </button>
          <button
            type="button"
            aria-pressed={pitchSettings.orientation === 'portrait'}
            onClick={() => onUpdatePitch({ orientation: 'portrait' })}
            className={`flex-1 px-3 py-2 text-xs rounded-lg transition-colors ${
              pitchSettings.orientation === 'portrait'
                ? 'bg-accent text-[#062016]'
                : 'bg-surface2 text-text hover:bg-surface2/80'
            }`}
          >
            ↕ {t('pitchPanel.portrait')}
          </button>
        </div>
        {onRotatePitch && (
          <button type="button" data-testid="panel-rotate" onClick={onRotatePitch}
            className="w-full px-3 py-2 text-xs rounded-lg bg-surface2 text-text hover:bg-surface2/80 transition-colors">
            ↻ {t('pitchPanel.quarterTurn')}
          </button>
        )}
      </div>


      {/* Help text */}
      <div className="text-xs text-muted pt-2 border-t border-border">
        {t('pitchPanel.help')}
      </div>
    </div>
  );
}
