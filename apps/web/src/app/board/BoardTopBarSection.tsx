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
  /** A tablet keeps this bar in Focus too; only the left menu goes. */
  tablet?: boolean;
  /** An upright phone: one row, the rest in a menu. */
  phone?: {
    onOpenSquad: () => void; onOpenFormations: () => void; onOpenPlan: () => void; onAddToPlan?: () => void;
    onNewPlan?: () => void; onNewBoard?: () => void; onBackToPlan?: () => void;
  };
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
  if (focusMode && !props.tablet) return null;

  if (props.phone) {
    const back = readContentSiteReturn();
    const menu: PhoneMenuItem[] = [
      ...(props.phone.onNewPlan ? [{ id: 'new-plan', group: 'main' as const, label: t('phoneBar.newPlan'), onClick: props.phone.onNewPlan }] : []),
      ...(props.phone.onAddToPlan ? [{ id: 'add-to-plan', group: 'main' as const, label: t('phoneBar.addBoardToPlan'), onClick: props.phone.onAddToPlan }] : []),
      { id: 'plan', group: 'grid', label: t('phoneBar.plans'), onClick: props.phone.onOpenPlan },
      { id: 'library', group: 'grid', label: t('phoneBar.library'), onClick: () => onOpenProjects() },
      ...(props.phone.onNewBoard ? [{ id: 'new-board', group: 'grid' as const, label: t('phoneBar.newBoard'), onClick: props.phone.onNewBoard }] : []),
      ...(onNewAnimation ? [{ id: 'new', group: 'grid' as const, label: t('projects.newAnimation'), onClick: onNewAnimation }] : []),
      { id: 'squad', group: 'grid', label: t('boardRail.squad'), onClick: props.phone.onOpenSquad },
      { id: 'formations', group: 'grid', label: t('boardRail.formations'), onClick: props.phone.onOpenFormations },
      { id: 'print', group: 'grid', label: t('phoneBar.printPdf'), pro: !authIsPro, onClick: () => onExport('pdf') },
      { id: 'help', group: 'grid', label: t('topbar.help'), onClick: onOpenHelp },
      { id: 'account', label: t('settingsPanel.title'), onClick: onOpenAccount },
      { id: 'focus', label: 'Focus', onClick: onToggleFocus },
      ...(authIsAuthenticated ? [] : [{ id: 'sign-in', label: t('topbar.signIn'), onClick: onSignIn }]),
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
        back={props.phone.onBackToPlan ? { label: t('phoneBar.backToPlan'), onClick: props.phone.onBackToPlan } : undefined}
      />
    );
  }

  return (
    <TopBar
      rail={props.rail}
      viewSwitch={props.rail && QUICK_ANIMATION_ENABLED && <ViewSwitch className="in-header" />}
      leading={focusMode ? (
        <button type="button" data-testid="focus-menu" aria-label={t('phoneBar.menu')} onClick={onToggleFocus}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text hover:bg-surface2">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      ) : <ContentSiteReturnLink />}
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
