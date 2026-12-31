/**
 * ModalOrchestrator - Renders all global modals and drawers
 * Dumb orchestrator: receives all state + callbacks from AppShell
 */

import { useLineups } from '../../hooks/useLineups';
import { lazy, Suspense } from 'react';
import { QUICK_ANIMATION_ENABLED } from '../../config/featureFlags';
import { useBoardStore } from '../../store';
import {
  AuthModal,
  PricingModal,
  PlanModal,
  ProjectsDrawer,
  SettingsModal,
  UpgradeSuccessModal,
  LimitReachedModal,
  CreateFolderModal,
  FolderOptionsModal,
  ConfirmModal,
  type ProjectItem,
  type FolderItem,
  type OrganizationPanelProps,
  type SettingsTab,
} from '@tmc/ui';
import { supabase, type ProjectFolder, type User } from '../../lib/supabase';
import type { PlanIntent } from '../../lib/planIntent';
import { useAuthStore } from '../../store/useAuthStore';
import type { ArrowType, ArrowDefaults, ZoneDefaults, TeamSettings, TeamSetting, PitchSettings, Team, PitchBoardPreset, SquadPlayer, ProjectType, LineupPreset, ExerciseDetails, SessionPlanDetails, CoachingProfile } from '@tmc/core';
import { useUIStore } from '../../store/useUIStore';
import { usePlaybackStore } from '../../store/usePlaybackStore';
import { useEntitlements } from '../../hooks/useEntitlements';
import { SharedLinks } from '../../components/SharedLinks';
import { listSharedLinks } from '../../lib/sharedSessions';

const ShowPreview = lazy(() => import('../../stage/ShowPreview'));

interface ModalOrchestratorProps {
  // Auth Modal
  authModalOpen: boolean;
  premiumDrill?: { library: string; href: string };
  onCloseAuthModal: () => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onSignInWithGoogle: () => Promise<void>;
  onSendResetLink: (email: string) => Promise<void>;
  onSendSignInLink: (email: string) => Promise<void>;
  onSignInWithApple: () => Promise<void>;
  onCancelOAuth: () => void;
  onClearAuthError: () => void;
  authOAuthInterrupted: boolean;
  authOAuthProvider: 'google' | 'apple';
  onResendConfirmation: (email: string) => Promise<void>;
  authError: string | null;
  authIsLoading: boolean;
  authOAuthStatus?: 'idle' | 'emailSubmitting' | 'oauthOpening' | 'oauthWaitingForProvider' | 'oauthCallbackReceived' | 'sessionReady' | 'profileHydrating' | 'done' | 'cancelled' | 'error';
  /** DEV-ONLY: see useAuthStore.devLogin */
  onDevLogin?: (tier: 'free' | 'pro' | 'team') => void;
  
  // Pricing Modal
  pricingModalOpen: boolean;
  onClosePricingModal: () => void;
  onOpenAuthModal: () => void;
  onAuthRequiredForPlan: (plan: 'free' | 'pro' | 'team', cycle: 'monthly' | 'yearly') => void;
  authIsPro: boolean;
  authIsAuthenticated: boolean;
  authUser: User | null;
  authAccessToken: string | null;
  pricingInitialCycle?: 'monthly' | 'yearly';
  onPlanSelected?: (plan: 'free' | 'pro' | 'team', cycle: 'monthly' | 'yearly', isAuthenticated: boolean) => void;
  onCheckoutStarted?: (plan: 'pro' | 'team', cycle: 'monthly' | 'yearly') => void;
  onCheckoutFailed?: (plan: 'pro' | 'team', cycle: 'monthly' | 'yearly') => void;
  
  // Limit Reached Modal
  limitReachedModalOpen: boolean;
  limitReachedType: 'guest-step' | 'guest-project' | 'free-step' | 'free-project';
  limitCountCurrent: number;
  limitCountMax: number;
  onReplaceGuestBoard?: () => void;
  onKeepBoth: () => void;

  // Plan window
  planWindow: (PlanIntent & { autoPay?: boolean }) | null;
  onClosePlanWindow: () => void;
  onComparePlans: (cycle: 'monthly' | 'yearly') => void;
  onPlanGoogle: (intent: PlanIntent) => Promise<void>;
  onPlanSendLink: (email: string, intent: PlanIntent) => Promise<void>;
  onPlanPassword: (intent: PlanIntent) => void;
  onCloseLimitReachedModal: () => void;
  onOpenPricingModal: () => void;
  
  // Projects Drawer
  projectsDrawerOpen: boolean;
  libraryFilter?: 'graphic' | 'exercise' | 'session' | 'all';
  onCloseProjectsDrawer: () => void;
  projectItems: ProjectItem[];
  projectsFolders: FolderItem[];
  currentProjectId: string | null;
  projectsIsLoading: boolean;
  onSelectProject: (projectId: string) => void;
  onOpenDetails?: (projectId: string) => void;
  onCreateProject: (type?: ProjectType, sourceGraphicProjectId?: string) => void;
  onDeleteProject: (projectId: string) => void;
  onDeleteProjects?: (projectIds: string[]) => void;
  trashItems: ProjectItem[];
  onRestoreProject: (projectId: string) => void;
  onDeleteForever: (projectIds: string[]) => void;
  onDuplicateProject: (projectId: string) => void;
  onToggleFavorite: (projectId: string) => void;
  onTogglePinProject?: (projectId: string) => void;
  onTogglePinFolder?: (folderId: string) => void;
  onMoveToFolder: (projectId: string, folderId: string | null) => void;
  onUpdateProjectTags: (projectId: string, tags: string[]) => void;
  onEditFolder: (folderId: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onRenameProject?: (projectId: string, newName: string) => void;
  onRenameFolder?: (folderId: string, newName: string) => void;
  onMoveFolderToParent?: (folderId: string, parentId: string | null, position: number) => void;
  onRefreshProjects: () => void;
  onUpdateCurrentProjectMetadata?: (updates: { projectType?: ProjectType; description?: string; exerciseDetails?: ExerciseDetails; sessionPlanDetails?: SessionPlanDetails }) => void;
  onAttachGraphicToExercise?: (sourceGraphicProjectId: string) => void;
  onOpenCreateFolderModal: (parentFolderId?: string | null) => void;
  
  // Create Folder Modal
  createFolderModalOpen: boolean;
  onCloseCreateFolderModal: () => void;
  onCreateFolder: (name: string, color: string, icon?: string) => void;
  
  // Folder Options Modal
  folderOptionsModalOpen: boolean;
  editingFolder: ProjectFolder | null;
  onCloseFolderOptionsModal: () => void;
  onUpdateFolder: (name: string, color: string) => void;
  
  // Settings Modal
  settingsModalOpen: boolean;
  settingsInitialTab?: SettingsTab;
  appVersion?: string;
  onCloseSettingsModal: () => void;
  onUpdateProfile: (data: { full_name?: string; avatar_url?: string }) => Promise<void>;
  onUploadAvatar: (file: File) => Promise<string | null>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  onDownloadData: () => Promise<void>;
  onManageBilling: () => Promise<void>;
  onUpgradeFromSettings: () => void;
  settingsRequestId: number;
  onSettingsSignIn: () => void;
  onSettingsLogout: () => void;
  onRestartTutorial: () => void;
  /** DEV-ONLY */
  onSettingsDevLogin?: (tier: 'guest' | 'free' | 'pro' | 'team') => void;
  onClearDevData?: () => void;
  organizationPanelProps?: OrganizationPanelProps;
  /** The library of a Team or Club: its tabs, the projects in the open one and what can be done with them. */
  libraryHeader?: React.ReactNode;
  libraryItems?: ProjectItem[];
  libraryActions?: (projectId: string) => { label: string; onClick: () => void }[];
  theme: 'light' | 'dark';
  gridVisible: boolean;
  snapEnabled: boolean;
  gridSize: number;
  defaultArrowType: ArrowType;
  stepDuration: number;
  onToggleTheme: () => void;
  themeMode?: 'light' | 'dark' | 'system';
  onSetThemeMode?: (mode: 'light' | 'dark' | 'system') => void;
  onToggleGrid: () => void;
  onToggleSnap: () => void;
  onSetGridSize: (size: number) => void;
  onSetDefaultArrowType: (type: ArrowType) => void;
  onSetStepDuration: (duration: number) => void;
  arrowDefaults?: ArrowDefaults;
  zoneDefaults?: ZoneDefaults;
  onSetArrowDefaults?: (patch: Partial<ArrowDefaults>) => void;
  onSetZoneDefaults?: (patch: Partial<ZoneDefaults>) => void;
  onResetElementDefaults?: () => void;
  shortcutOverrides?: Record<string, string>;
  onSetShortcutOverride?: (id: string, shortcut: string) => void;
  onResetShortcutOverrides?: () => void;
  
  // Squad Bench (from board store)
  squad?: SquadPlayer[];
  isPro?: boolean;
  onAddSquadPlayer?: (name: string, number: number, team: Team, isGoalkeeper?: boolean) => void;
  onAddSquadPlayers?: (players: Array<Omit<SquadPlayer, 'id'>>) => void;
  onRemoveSquadPlayer?: (id: string) => void;
  onUpdateSquadPlayer?: (id: string, updates: Partial<Omit<SquadPlayer, 'id'>>) => void;
  lineupPresets?: Array<LineupPreset | null> | null;
  onSaveLineupPreset?: (slot: number, team: Team, name?: string) => boolean;
  onApplyLineupPreset?: (slot: number) => boolean;
  onEditLineupPreset?: (slot: number) => boolean;
  onRenameLineupPreset?: (slot: number, name: string) => void;
  onRemoveLineupPreset?: (slot: number) => void;
  onSetLineupPresetShortcut?: (slot: number, shortcut: number | null) => void;
  // Board settings (Teams / Pitch — moved from the inspector)
  teamSettings?: TeamSettings;
  onUpdateTeam?: (team: Team, settings: Partial<TeamSetting>) => void;
  coachingProfile?: CoachingProfile;
  onUpdateCoachingProfile?: (profile: CoachingProfile) => void;
  pitchSettings?: PitchSettings;
  onUpdatePitch?: (settings: Partial<PitchSettings>) => void;
  onSelectBoard?: (board: PitchBoardPreset) => void;
  onRotatePitch?: () => void;
  isPrintMode?: boolean;
  onTogglePrintMode?: () => void;
  onExportBoard?: () => void;
  onImportBoard?: (file: File) => Promise<boolean>;
  onManualSave?: () => Promise<boolean>;
  
  // Upgrade Success Modal
  upgradeSuccessModalOpen: boolean;
  onCloseUpgradeSuccessModal: () => void;
  onCreateTeam?: () => void;
  upgradedTier: 'pro' | 'team';
  subscriptionActivating: boolean;
}

export function ModalOrchestrator(props: ModalOrchestratorProps) {
  const lineups = useLineups();
  const paidLinks = useEntitlements().can('export25D') === true;
  const isTeam = useAuthStore((s) => s.isTeam);
  const planPending = useAuthStore((s) => s.user?.planPending === true);
  const animated = useBoardStore((s) => s.document.steps.length > 1);
  // Get confirm modal state from UI store
  const confirmModal = useUIStore((s) => s.confirmModal);
  const closeConfirmModal = useUIStore((s) => s.closeConfirmModal);
  
  return (
    <>
      {/* Auth Modal */}
      <AuthModal
        isOpen={props.authModalOpen}
        key={props.premiumDrill?.library}
        premiumDrill={props.premiumDrill}
        onClose={props.onCloseAuthModal}
        onSignIn={props.onSignIn}
        onSignUp={props.onSignUp}
        onSignInWithGoogle={props.onSignInWithGoogle}
        onSendResetLink={props.onSendResetLink}
        onSendSignInLink={props.onSendSignInLink}
        onSignInWithApple={props.onSignInWithApple}
        onCancelOAuth={props.onCancelOAuth}
        onClearError={props.onClearAuthError}
        oauthInterrupted={props.authOAuthInterrupted}
        oauthProvider={props.authOAuthProvider}
        onResendConfirmation={props.onResendConfirmation}
        onDevLogin={props.onDevLogin}
        error={props.authError}
        isLoading={props.authIsLoading}
        oauthStatus={props.authOAuthStatus}
      />
      
      {/* Pricing Modal */}
      <PricingModal
        key={props.pricingInitialCycle}
        isOpen={props.pricingModalOpen}
        onClose={props.onClosePricingModal}
        currentPlan={props.authIsPro ? 'pro' : 'free'}
        isAuthenticated={props.authIsAuthenticated}
        onSignUp={(plan, cycle) => {
          props.onClosePricingModal();
          props.onAuthRequiredForPlan(plan, cycle);
        }}
        accessToken={props.authAccessToken}
        initialCycle={props.pricingInitialCycle}
        proPreview={QUICK_ANIMATION_ENABLED && animated ? <Suspense fallback={null}><ShowPreview /></Suspense> : null}
        onPlanSelected={props.onPlanSelected}
        onCheckoutStarted={props.onCheckoutStarted}
        onCheckoutFailed={props.onCheckoutFailed}
      />
      
      {/* The window of one plan. The sign-in window opens over it. */}
      {props.planWindow && (() => {
        const { plan, autoPay } = props.planWindow;
        return (
          <PlanModal
            key={`${plan}-${props.planWindow.cycle}-${autoPay ? 'pay' : 'look'}`}
            plan={plan}
            initialCycle={props.planWindow.cycle}
            autoPay={autoPay === true}
            isAuthenticated={props.authIsAuthenticated}
            planPending={planPending}
            currentPlan={!props.authIsAuthenticated ? 'guest' : isTeam ? 'team' : props.authIsPro ? 'pro' : 'free'}
            getAccessToken={async () => (supabase ? (await supabase.auth.getSession()).data.session?.access_token : props.authAccessToken)}
            onClose={props.onClosePlanWindow}
            onComparePlans={props.onComparePlans}
            onGoogle={(cycle) => props.onPlanGoogle({ plan, cycle })}
            onSendLink={(email, cycle) => props.onPlanSendLink(email, { plan, cycle })}
            onPassword={(cycle) => props.onPlanPassword({ plan, cycle })}
            onBeforeCheckout={async () => { if (useBoardStore.getState().isDirty) await useBoardStore.getState().saveToCloud(); }}
            onPlanSelected={(cycle) => props.onPlanSelected?.(plan, cycle, true)}
            onCheckoutStarted={(cycle) => props.onCheckoutStarted?.(plan, cycle)}
            onCheckoutFailed={(cycle) => props.onCheckoutFailed?.(plan, cycle)}
          />
        );
      })()}

      {/* Limit Reached Modal */}
      <LimitReachedModal
        isOpen={props.limitReachedModalOpen}
        type={props.limitReachedType}
        currentCount={props.limitCountCurrent}
        maxCount={props.limitCountMax}
        onSignup={() => {
          props.onCloseLimitReachedModal();
          props.onOpenAuthModal();
        }}
        onUpgrade={() => {
          props.onCloseLimitReachedModal();
          props.onOpenPricingModal();
        }}
        onReplaceGuestBoard={props.onReplaceGuestBoard}
        onKeepBoth={props.onKeepBoth}
        onClose={props.onCloseLimitReachedModal}
        onSeePlans={() => {
          props.onCloseLimitReachedModal();
          props.onOpenPricingModal();
        }}
      />
      
      {/* Projects Drawer */}
      <ProjectsDrawer
        isOpen={props.projectsDrawerOpen}
        initialFilter={props.libraryFilter}
        onClose={props.onCloseProjectsDrawer}
        projects={props.libraryItems ?? props.projectItems}
        header={props.libraryHeader}
        projectActions={props.libraryActions}
        folders={props.projectsFolders}
        currentProjectId={props.currentProjectId}
        isAuthenticated={props.authIsAuthenticated}
        isLoading={props.projectsIsLoading}
        onSelectProject={props.onSelectProject}
        onOpenDetails={props.onOpenDetails}
        onCreateProject={props.onCreateProject}
        onDeleteProject={props.onDeleteProject}
        onDeleteProjects={props.onDeleteProjects}
        trash={props.trashItems}
        onRestoreProject={props.onRestoreProject}
        onDeleteForever={props.onDeleteForever}
        onDuplicateProject={props.onDuplicateProject}
        onCreateFolder={props.onOpenCreateFolderModal}
        onToggleFavorite={props.onToggleFavorite}
        onTogglePinProject={props.onTogglePinProject}
        onTogglePinFolder={props.onTogglePinFolder}
        onMoveToFolder={props.onMoveToFolder}
        onUpdateProjectTags={props.onUpdateProjectTags}
        onEditFolder={props.onEditFolder}
        onDeleteFolder={props.onDeleteFolder}
        onRenameProject={props.onRenameProject}
        onRenameFolder={props.onRenameFolder}
        onMoveFolderToParent={props.onMoveFolderToParent}
        onSignIn={() => {
          props.onCloseProjectsDrawer();
          props.onOpenAuthModal();
        }}
        onRefresh={props.onRefreshProjects}
        onUpdateCurrentProjectMetadata={props.onUpdateCurrentProjectMetadata}
        onAttachGraphicToExercise={props.onAttachGraphicToExercise}
      />
      
      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={props.createFolderModalOpen}
        onClose={props.onCloseCreateFolderModal}
        onCreate={props.onCreateFolder}
      />
      
      {/* Folder Options Modal */}
      {props.editingFolder && (
        <FolderOptionsModal
          isOpen={props.folderOptionsModalOpen}
          folderName={props.editingFolder.name}
          folderColor={props.editingFolder.color}
          onClose={props.onCloseFolderOptionsModal}
          onSave={props.onUpdateFolder}
        />
      )}
      
      {/* Settings Modal */}
      <SettingsModal
        isOpen={props.settingsModalOpen}
        initialTab={props.settingsInitialTab}
        requestId={props.settingsRequestId}
        onSignIn={props.onSettingsSignIn}
        onLogout={props.onSettingsLogout}
        onRestartTutorial={props.onRestartTutorial}
        onOpenShortcuts={() => useUIStore.getState().setCheatSheetVisible(true)}
        onLeaveFocus={() => { const ui = useUIStore.getState(); if (ui.focusMode) ui.toggleFocusMode(); }}
        onDevLogin={props.onSettingsDevLogin}
        onClearDevData={props.onClearDevData}
        appVersion={props.appVersion}
        onClose={props.onCloseSettingsModal}
        user={props.authUser ?? null}
        onUpdateProfile={props.onUpdateProfile}
        onUploadAvatar={props.onUploadAvatar}
        onChangePassword={props.onChangePassword}
        onDeleteAccount={props.onDeleteAccount}
        onDownloadData={props.onDownloadData}
        onManageBilling={props.onManageBilling}
        onUpgrade={props.onUpgradeFromSettings}
        theme={props.theme}
        gridVisible={props.gridVisible}
        snapEnabled={props.snapEnabled}
        gridSize={props.gridSize}
        defaultArrowType={props.defaultArrowType}
        stepDuration={props.stepDuration}
        onToggleTheme={props.onToggleTheme}
        themeMode={props.themeMode}
        onSetThemeMode={props.onSetThemeMode}
        onToggleGrid={props.onToggleGrid}
        onToggleSnap={props.onToggleSnap}
        onSetGridSize={props.onSetGridSize}
        onSetDefaultArrowType={props.onSetDefaultArrowType}
        onSetStepDuration={props.onSetStepDuration}
        arrowDefaults={props.arrowDefaults}
        zoneDefaults={props.zoneDefaults}
        onSetArrowDefaults={props.onSetArrowDefaults}
        onSetZoneDefaults={props.onSetZoneDefaults}
        onResetElementDefaults={props.onResetElementDefaults}
        shortcutOverrides={props.shortcutOverrides}
        onSetShortcutOverride={props.onSetShortcutOverride}
        onResetShortcutOverrides={props.onResetShortcutOverrides}
        squad={props.squad}
        isPro={props.isPro}
        onAddSquadPlayer={props.onAddSquadPlayer}
        onAddSquadPlayers={props.onAddSquadPlayers}
        onRemoveSquadPlayer={props.onRemoveSquadPlayer}
        onUpdateSquadPlayer={props.onUpdateSquadPlayer}
        lineupPresets={props.lineupPresets}
        onSaveLineupPreset={props.onSaveLineupPreset}
        onApplyLineupPreset={props.onApplyLineupPreset}
        onEditLineupPreset={props.onEditLineupPreset}
        onRenameLineupPreset={props.onRenameLineupPreset}
        onRemoveLineupPreset={props.onRemoveLineupPreset}
        onSetLineupPresetShortcut={props.onSetLineupPresetShortcut}
        teamSettings={props.teamSettings}
        onUpdateTeam={props.onUpdateTeam}
        coachingProfile={props.coachingProfile}
        lineups={lineups}
        onUpdateCoachingProfile={props.onUpdateCoachingProfile}
        pitchSettings={props.pitchSettings}
        onUpdatePitch={props.onUpdatePitch}
        onSelectBoard={props.onSelectBoard}
        onRotatePitch={props.onRotatePitch}
        isPrintMode={props.isPrintMode}
        onTogglePrintMode={props.onTogglePrintMode}
        onExportBoard={props.onExportBoard}
        onImportBoard={props.onImportBoard}
        onManualSave={props.onManualSave}
        sharedLinks={{
          count: async () => (await listSharedLinks()).length,
          panel: (
            <SharedLinks paid={paidLinks} onUpgrade={props.onUpgradeFromSettings}
              onShare={() => { props.onCloseSettingsModal(); useUIStore.getState().pause(); usePlaybackStore.getState().setShowOpen(true, false, 'share'); }} />
          ),
        }}
        organizationPanelProps={props.organizationPanelProps}
      />
      
      {/* Upgrade Success Modal */}
      <UpgradeSuccessModal
        isOpen={props.upgradeSuccessModalOpen}
        onClose={props.onCloseUpgradeSuccessModal}
        onCreateTeam={props.onCreateTeam}
        plan={props.upgradedTier}
        mode={props.subscriptionActivating ? 'activating' : 'success'}
      />
      
      {/* Confirm Modal (replaces window.confirm) */}
      {confirmModal && (
        <ConfirmModal
          isOpen={true}
          title={confirmModal.title}
          description={confirmModal.description}
          confirmLabel={confirmModal.confirmLabel}
          cancelLabel={confirmModal.cancelLabel}
          danger={confirmModal.danger}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => {
            confirmModal.onCancel?.();
            closeConfirmModal();
          }}
        />
      )}
    </>
  );
}
