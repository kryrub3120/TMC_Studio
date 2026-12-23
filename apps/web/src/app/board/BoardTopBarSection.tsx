/**
 * BoardTopBarSection - TopBar wiring for BoardPage
 */

import { ViewSwitch } from './ViewSwitch';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { ContentSiteReturnLink } from '../../components/ContentSiteReturnLink';
import { TopBar, type ExportFormat } from '@tmc/ui';
import type { ArrowType, EquipmentType, EquipmentVariant, ZoneShape, Team, PitchBoardPreset } from '@tmc/core';

export interface BoardTopBarSectionProps {
  rail?: boolean;
  // Document
  projectName: string;
  isSaved: boolean;
  isSyncing: boolean;
  stepInfo?: string;
  tutorialMenu?: string | null;
  
  // Auth
  authIsPro: boolean;
  authIsAuthenticated: boolean;
  userInitials: string;
  
  // UI state
  focusMode: boolean;
  theme: 'light' | 'dark';
  isOnline?: boolean; // PR-L5-MINI
  
  // Handlers
  onExport: (format: ExportFormat) => void;
  onShare?: () => void;
  onToggleFocus: () => void;
  onToggleTheme: () => void;
  onOpenPalette: () => void;
  onOpenHelp: () => void;
  onToggleShortcuts?: () => void;
  shortcutsOpen?: boolean;
  onSelectArrowTool?: (type: ArrowType) => void;
  onSelectZoneTool?: (shape: ZoneShape) => void;
  onAddEquipment?: (type: EquipmentType, variant?: EquipmentVariant) => void;
  onAddBall?: (variant: 'single' | 'cluster') => void;
  onAddPlayer?: (team: Team) => void;
  onOpenSquadSettings?: () => void;
  onSelectBoard?: (board: PitchBoardPreset) => void;
  activeBoardId?: string;
  onOpenProjects: () => void;
  onRenameProject: (newName: string) => void;
  onNewAnimation?: () => void;
  onToggleInspector: () => void;
  onOpenAccount: () => void;
  onSignIn: () => void;
  avatarUrl?: string;
  accountOpen?: boolean;
}

export function BoardTopBarSection(props: BoardTopBarSectionProps) {
  const {
    projectName,
    isSaved,
    isSyncing,
    stepInfo,
    tutorialMenu,
    authIsPro,
    authIsAuthenticated,
    userInitials,
    focusMode,
    theme,
    isOnline = true,
    onExport,
    onToggleFocus,
    onToggleTheme,
    onOpenPalette,
    onOpenHelp,
    onToggleShortcuts,
    shortcutsOpen,
    onSelectArrowTool,
    onSelectZoneTool,
    onAddEquipment,
    onAddBall,
    onAddPlayer,
    onOpenSquadSettings,
    onOpenProjects,
    onSelectBoard,
    activeBoardId,
    onRenameProject,
    onNewAnimation,
    onToggleInspector,
    onOpenAccount,
    onSignIn,
    avatarUrl,
    accountOpen,
  } = props;

  if (focusMode) return null;

  return (
    <TopBar
      rail={props.rail}
      viewSwitch={props.rail && QUICK_ANIMATION_ENABLED && <ViewSwitch className="in-header" />}
      leading={<ContentSiteReturnLink />}
      projectName={projectName}
      isSaved={isSaved}
      focusMode={focusMode}
      theme={theme}
      plan={authIsPro ? 'pro' : (authIsAuthenticated ? 'free' : 'guest')}
      userInitials={userInitials}
      isSyncing={isSyncing}
      stepInfo={stepInfo}
      tutorialMenu={tutorialMenu}
      isOnline={isOnline}
      onExport={onExport}
      onShare={props.onShare}
      onToggleFocus={onToggleFocus}
      onToggleTheme={onToggleTheme}
      onOpenPalette={onOpenPalette}
      onOpenHelp={onOpenHelp}
      onToggleShortcuts={onToggleShortcuts}
      shortcutsOpen={shortcutsOpen}
      onSelectArrowTool={onSelectArrowTool}
      onSelectZoneTool={onSelectZoneTool}
      onAddEquipment={onAddEquipment}
      onAddBall={onAddBall}
      onAddPlayer={onAddPlayer}
      onOpenSquadSettings={onOpenSquadSettings}
      onOpenProjects={onOpenProjects}
      onSelectBoard={onSelectBoard}
      activeBoardId={activeBoardId}
      onRename={onRenameProject}
      onNewAnimation={onNewAnimation}
      onToggleInspector={onToggleInspector}
      onOpenAccount={onOpenAccount}
      onSignIn={onSignIn}
      avatarUrl={avatarUrl}
      accountOpen={accountOpen}
    />
  );
}
