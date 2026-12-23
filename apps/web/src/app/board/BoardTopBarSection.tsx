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
  isOnline?: boolean; // PR-L5-MINI
  
  // Handlers
  onExport: (format: ExportFormat) => void;
  onShare?: () => void;
  onToggleFocus: () => void;
  onOpenPalette: () => void;
  onOpenHelp: () => void;
  onSelectArrowTool?: (type: ArrowType) => void;
  onSelectZoneTool?: (shape: ZoneShape) => void;
  onAddEquipment?: (type: EquipmentType, variant?: EquipmentVariant) => void;
  onAddBall?: (variant: 'single' | 'cluster') => void;
  onAddPlayer?: (team: Team) => void;
  onOpenSquadSettings?: () => void;
  onOpenFormations?: () => void;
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
    isOnline = true,
    onExport,
    onToggleFocus,
    onOpenPalette,
    onOpenHelp,
    onSelectArrowTool,
    onSelectZoneTool,
    onAddEquipment,
    onAddBall,
    onAddPlayer,
    onOpenSquadSettings,
    onOpenFormations,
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
      plan={authIsPro ? 'pro' : (authIsAuthenticated ? 'free' : 'guest')}
      userInitials={userInitials}
      isSyncing={isSyncing}
      stepInfo={stepInfo}
      tutorialMenu={tutorialMenu}
      isOnline={isOnline}
      onExport={onExport}
      onShare={props.onShare}
      onToggleFocus={onToggleFocus}
      onOpenPalette={onOpenPalette}
      onOpenHelp={onOpenHelp}
      onSelectArrowTool={onSelectArrowTool}
      onSelectZoneTool={onSelectZoneTool}
      onAddEquipment={onAddEquipment}
      onAddBall={onAddBall}
      onAddPlayer={onAddPlayer}
      onOpenSquadSettings={onOpenSquadSettings}
      onOpenFormations={onOpenFormations}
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
