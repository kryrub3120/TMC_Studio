/**
 * BoardTopBarSection - TopBar wiring for BoardPage
 */

import { ViewSwitch } from './ViewSwitch';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { ContentSiteReturnLink } from '../../components/ContentSiteReturnLink';
import { TopBar, PhoneTopBar, useTranslation, type ExportFormat, type PhoneMenuItem } from '@tmc/ui';
import { readContentSiteReturn } from '../../lib/contentSiteReturn';
import { askOnExitClick } from '../../lib/askOnExitClick';
import type { ArrowType, EquipmentType, EquipmentVariant, ZoneShape, Team, PitchBoardPreset } from '@tmc/core';

export interface BoardTopBarSectionProps {
  rail?: boolean;
  /** An upright phone: one row, the rest in a menu. */
  phone?: { onOpenSquad: () => void; onOpenFormations: () => void; onOpenPlan: () => void; onAddToPlan?: () => void };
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
  onSaveImage?: () => void;
  onSaveFilm?: () => void;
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

  const { t } = useTranslation();
  if (focusMode) return null;

  if (props.phone) {
    const back = readContentSiteReturn();
    const menu: PhoneMenuItem[] = [
      { id: 'library', label: t('phoneBar.library'), onClick: () => onOpenProjects() },
      ...(onNewAnimation ? [{ id: 'new', label: t('projects.newAnimation'), onClick: onNewAnimation }] : []),
      { id: 'plan', label: t('phoneBar.plan'), onClick: props.phone.onOpenPlan },
      ...(props.phone.onAddToPlan ? [{ id: 'add-to-plan', label: t('boardRail.addToPlan'), onClick: props.phone.onAddToPlan }] : []),
      { id: 'print', label: t('phoneBar.printPdf'), pro: !authIsPro, onClick: () => onExport('pdf') },
      { id: 'squad', label: t('boardRail.squad'), onClick: props.phone.onOpenSquad },
      { id: 'formations', label: t('boardRail.formations'), onClick: props.phone.onOpenFormations },
      { id: 'focus', label: 'Focus', onClick: onToggleFocus },
      { id: 'help', label: t('topbar.help'), onClick: onOpenHelp },
      ...(authIsAuthenticated ? [] : [{ id: 'sign-in', label: t('topbar.signIn'), onClick: onSignIn }]),
      { id: 'account', label: t('settingsPanel.title'), onClick: onOpenAccount },
      ...(back ? [{ id: 'back', label: t('common.backToSite', { site: back.name }), href: back.href, onClick: askOnExitClick }] : []),
    ];
    return (
      <PhoneTopBar
        projectName={projectName}
        saveState={!isOnline ? 'offline' : isSyncing ? 'saving' : isSaved ? 'saved' : 'unsaved'}
        plan={authIsPro ? 'pro' : (authIsAuthenticated ? 'free' : 'guest')}
        menu={menu}
        onRename={onRenameProject}
        onExport={onExport}
        onShare={props.onShare}
        onSaveImage={props.onSaveImage}
      />
    );
  }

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
      onSaveImage={props.onSaveImage}
      onSaveFilm={props.onSaveFilm}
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
