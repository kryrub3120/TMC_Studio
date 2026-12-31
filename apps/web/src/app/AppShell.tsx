/**
 * AppShell - Global app orchestration
 * Handles auth, billing, projects, settings, and global modals
 * Pure composition - no board/canvas logic
 */

import { useClubStore } from '../store/useClubStore';
import { useLibraryBanks } from './coaching/useLibraryBanks';
import { useLive } from './coaching/useLive';
import { activeSquad } from '../store/useClubStore';
import { findPlan, flushPlan, useSharedPlanStore } from '../store/sharedPlan';
import { withCurrentStepElements } from '../store/slices/documentSlice';
import { ClashDialog } from './coaching/ClashDialog';
import { isPrivate } from '../lib/banks';
import { selectPitchBoard } from './board/selectPitchBoard';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProjectLibraryStrip, isDialogOpen, setEscapeGuard, useTranslation, type ProjectItem, type SettingsTab, ClubWelcomeModal, useLayer } from '@tmc/ui';
import { DEFAULT_TEAM_SETTINGS, DEFAULT_PITCH_SETTINGS, planDisplayName } from '@tmc/core';
import type { BoardDocument, BoardElement, PitchBoardPreset, Team } from '@tmc/core';
import { type ProjectFolder } from '../lib/supabase';
import { supabase } from '../lib/supabase';
import {
  contentClient,
  importContent,
  isImportedDrill,
  parseContentImportPath,
  savePendingContentImport,
  type ContentImportRequest,
  contentImportSource,
  importShared,
  importDemo,
} from '../lib/contentImport';
import { DEMO_WORDS, type DemoNames } from '../lib/pitchDemo';
import { readContentSiteReturn } from '../lib/contentSiteReturn';
import { takeImportForSession, type ProjectImport } from '../lib/projectImport';
import { takeOnce } from '../lib/takeOnce';
import { logger } from '../lib/logger';
import appPkg from '../../package.json';
import { useAuthStore } from '../store/useAuthStore';
import { useUIStore } from '../store/useUIStore';
import { useBoardStore } from '../store';
import { openResume } from '../stage/openResume';
import { clearPlanIntent, savePlanIntent, takePlanIntent, type PlanIntent } from '../lib/planIntent';
import { clearNewAfterSignIn, saveNewAfterSignIn, takeNewAfterSignIn } from '../lib/newAfterSignIn';
import { startBoardSession, track, EVENTS } from '../lib/analytics';
import { useBillingController, useProjectsController, useSettingsController, usePaymentReturn, useOrganization } from '../hooks';
import { createOrganization as createOrganizationApi } from '../lib/organizations';
import { BoardPage } from './board/BoardPage';
import { ExerciseWorkspace, SessionWorkspace } from './coaching/CoachingWorkspace';
import { NewPlanDay } from './coaching/NewPlanDay';
import { PlanCalendar } from './coaching/PlanCalendar';
import { PlanDays } from './coaching/PlanDays';
import { toDateValue } from './coaching/useSharedPlan';
import type { LibrarySection } from './board/BoardRail';
import { ModalOrchestrator } from './orchestrators/ModalOrchestrator';
import { LeavePrompt } from '../components/LeavePrompt';
import { getFormationIds } from '@tmc/presets';

/** A plan's older name ends with its date, which is shown next to the name anyway. */
const shownName = (name: string, board: BoardDocument) =>
  board.projectType === 'session' ? planDisplayName(name, board.sessionPlanDetails?.date) : name;

type LineupEditSession = {
  slot: number;
  name: string;
  team: Team;
  originalElements: BoardElement[];
  originalSelectedIds: string[];
  originalIsDirty: boolean;
};

function GoogleAuthStatus({ title, description }: { title: string; description: string }) {
  return (
    <div className="fixed top-16 right-4 z-toast pointer-events-none max-w-[min(360px,calc(100vw-32px))]">
      <div className="flex items-start gap-3 rounded-lg border border-border bg-surface/95 px-4 py-3 shadow-lg backdrop-blur-sm">
        <div className="mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text">{title}</p>
          <p className="mt-0.5 text-xs leading-5 text-muted">{description}</p>
        </div>
      </div>
    </div>
  );
}

/** Global app shell - orchestrates auth, billing, projects, settings */
const STRIP_MIN_HEIGHT = '(min-height: 500px)';

export function AppShell() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // Auth state
  const [authModal, setAuthModalOpen] = useState<boolean | { library: string; href: string }>(false);
  const authModalOpen = Boolean(authModal);
  const [limitReachedModalOpen, setLimitReachedModalOpen] = useState(false);
  /** The window of one plan: price, account and payment together. */
  const [planWindow, setPlanWindow] = useState<(PlanIntent & { autoPay?: boolean }) | null>(null);
  const openPlanWindow = useCallback((plan: PlanIntent['plan'], cycle: PlanIntent['cycle'], from: string) => {
    track(EVENTS.PLAN_WINDOW_VIEWED, { plan, cycle, from });
    setPlanWindow({ plan, cycle });
  }, []);
  /** "Replace it with the new one" for the guest's board. */
  const [replaceGuest, setReplaceGuest] = useState<{ run: () => void; animation: boolean | null } | null>(null);
  const [limitReachedType, setLimitReachedType] = useState<'guest-step' | 'guest-project' | 'free-step' | 'free-project'>('guest-step');
  const [limitCountCurrent, setLimitCountCurrent] = useState(0);
  const [limitCountMax, setLimitCountMax] = useState(0);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab | undefined>(undefined);
  const [settingsRequestId, setSettingsRequestId] = useState(0);
  const openSettings = useCallback((tab?: SettingsTab) => {
    setSettingsInitialTab(tab);
    setSettingsRequestId((id) => id + 1);
    setSettingsModalOpen(true);
  }, []);
  // The library shares the bottom of the editor with the other strips, so only one is ever open.
  const projectsDrawerOpen = useUIStore((s) => s.bottomStrip === 'library');
  const bottomStrip = useUIStore((s) => s.bottomStrip);
  const sessionOpen = useUIStore((s) => s.session !== null);
  const setProjectsDrawerOpen = useCallback((open: boolean) => {
    const ui = useUIStore.getState();
    if (open) ui.setBottomStrip('library');
    else if (ui.bottomStrip === 'library') ui.setBottomStrip(null);
  }, []);
  // "All projects" in the strip opens the full library over the board.
  const [libraryExpanded, setLibraryExpanded] = useState(false);
  const breakpoint = useUIStore((s) => s.breakpoint);
  const [tallEnough, setTallEnough] = useState(() => window.matchMedia(STRIP_MIN_HEIGHT).matches);
  useEffect(() => {
    const query = window.matchMedia(STRIP_MIN_HEIGHT);
    const update = () => setTallEnough(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const [createFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [createFolderParentId, setCreateFolderParentId] = useState<string | null>(null);
  const [folderOptionsModalOpen, setFolderOptionsModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ProjectFolder | null>(null);
  const [clubWelcomeModalOpen, setClubWelcomeModalOpen] = useState(false);
  // A pitch opened from the library stays the view after a reload of the tab.
  const [boardEditorOverride, setBoardEditorOverride] = useState(() => sessionStorage.getItem('tmc-on-pitch') === '1');
  useEffect(() => {
    if (!boardEditorOverride) sessionStorage.removeItem('tmc-on-pitch');
  }, [boardEditorOverride]);
  const [lineupEditSession, setLineupEditSession] = useState<LineupEditSession | null>(null);

  // Auth store
  const authUser = useAuthStore((s) => s.user);
  const authIsAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const authIsPro = useAuthStore((s) => s.isPro);
  const authIsLoading = useAuthStore((s) => s.isLoading);

  // Work done before signing in (as a guest) is uploaded to the account right
  // away, not only after the next edit — otherwise it only lives in this browser.
  const adoptedLocalDocument = useRef(false);
  useEffect(() => {
    if (!authIsAuthenticated || authIsLoading) {
      if (!authIsAuthenticated) adoptedLocalDocument.current = false;
      return;
    }
    if (adoptedLocalDocument.current) return;
    adoptedLocalDocument.current = true;
    useBoardStore.getState().adoptLocalDocument();
  }, [authIsAuthenticated, authIsLoading]);
  const authOAuthInProgress = useAuthStore((s) => s.isOAuthInProgress);
  const authFlow = useAuthStore((s) => s.authFlow);
  const authError = useAuthStore((s) => s.error);
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const sendResetLink = useAuthStore((s) => s.sendResetLink);
  const sendSignInLink = useAuthStore((s) => s.sendSignInLink);
  const resendConfirmation = useAuthStore((s) => s.resendConfirmation);
  const clearAuthError = useAuthStore((s) => s.clearError);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const oauthInterrupted = useAuthStore((s) => s.oauthInterrupted);
  // DEV-ONLY: see useAuthStore.devLogin
  const devLogin = useAuthStore((s) => s.devLogin);
  const teamId = useAuthStore((s) => s.teamId);
  // Back from Google without signing in: the sign-in window says so and offers another try.
  useEffect(() => {
    if (oauthInterrupted) setAuthModalOpen((open) => open || true);
  }, [oauthInterrupted]);

  // Track Supabase access token for billing API calls
  const [authAccessToken, setAuthAccessToken] = useState<string | null>(null);

  // Subscribe to auth state changes to keep access token in sync
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthAccessToken(session?.access_token ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthAccessToken(session?.access_token ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !authIsAuthenticated) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthAccessToken(session?.access_token ?? null);
    });
  }, [authIsAuthenticated]);

  // UI store actions
  const showToast = useUIStore((s) => s.showToast);
  const showError = useUIStore((s) => s.showError);
  const clubWelcomeSeen = useUIStore((s) => s.clubWelcomeSeen);
  const setClubWelcomeSeen = useUIStore((s) => s.setClubWelcomeSeen);

  // Board store - minimal global state
  const cloudProjects = useBoardStore((s) => s.cloudProjects);
  const clubPeople = useClubStore((s) => s.people);
  const cloudProjectId = useBoardStore((s) => s.cloudProjectId);
  useLive();
  const hasElements = useBoardStore((s) => s.elements.length > 0);
  const document = useBoardStore((s) => s.document);
  const addSquadPlayer = useBoardStore((s) => s.addSquadPlayer);
  const removeSquadPlayer = useBoardStore((s) => s.removeSquadPlayer);
  const coachingProfile = useUIStore((s) => s.coachingProfile);
  const setCoachingProfile = useUIStore((s) => s.setCoachingProfile);
  const updateTeamSettings = useBoardStore((s) => s.updateTeamSettings);
  const updatePitchSettings = useBoardStore((s) => s.updatePitchSettings);
  const handleSelectBoard = useCallback((board: PitchBoardPreset) => selectPitchBoard(board, t), [t]);
  const isPrintMode = useUIStore((s) => s.isPrintMode);
  const togglePrintMode = useUIStore((s) => s.togglePrintMode);
  const exportBoardToFile = useBoardStore((s) => s.exportBoardToFile);
  const importBoardFromFile = useBoardStore((s) => s.importBoardFromFile);
  const themeMode = useUIStore((s) => s.themeMode);
  const setThemeMode = useUIStore((s) => s.setThemeMode);
  const gridSize = useUIStore((s) => s.gridSize);
  const setGridSize = useUIStore((s) => s.setGridSize);
  const defaultArrowType = useUIStore((s) => s.defaultArrowType);
  const setDefaultArrowType = useUIStore((s) => s.setDefaultArrowType);
  const rotatePitch = useBoardStore((s) => s.rotatePitch);
  const stepDuration = useUIStore((s) => s.stepDuration);
  const setStepDuration = useUIStore((s) => s.setStepDuration);
  const arrowDefaults = useUIStore((s) => s.arrowDefaults);
  const zoneDefaults = useUIStore((s) => s.zoneDefaults);
  const setArrowDefaults = useUIStore((s) => s.setArrowDefaults);
  const setZoneDefaults = useUIStore((s) => s.setZoneDefaults);
  const resetElementDefaults = useUIStore((s) => s.resetElementDefaults);
  const shortcutOverrides = useUIStore((s) => s.shortcutOverrides);
  const setShortcutOverride = useUIStore((s) => s.setShortcutOverride);
  const resetShortcutOverrides = useUIStore((s) => s.resetShortcutOverrides);
  const projectSaveStatus = useUIStore((s) => s.projectSaveStatus);
  const theme = useUIStore((s) => s.theme);
  const gridVisible = useUIStore((s) => s.gridVisible);
  const snapEnabled = useUIStore((s) => s.snapEnabled);
  const manualSave = useBoardStore((s) => s.manualSave);

  // Controllers
  const billingController = useBillingController();

  useEffect(() => {
    if (!authIsAuthenticated) return;

    // Signed in from the show, maybe in a new tab from the link in the e-mail.
    if (openResume('login')) return;

    const pending = takePlanIntent();
    if (!pending) return;

    track(EVENTS.PLAN_SELECTED, { ...pending, isAuthenticated: true, resumedAfterAuth: true });
    track(EVENTS.PLAN_WINDOW_VIEWED, { ...pending, from: 'auth' });
    setPlanWindow({ ...pending, autoPay: true });
  }, [authIsAuthenticated]);

  // S6: editor mount — start time-to-first-export timer + funnel event.
  useEffect(() => {
    startBoardSession();
    track(EVENTS.OPEN_BOARD);
  }, []);

  const [blockedImport, setBlockedImport] = useState<ProjectImport | null>(null);
  const openImportedBoard = useCallback(() => setBoardEditorOverride(true), []);
  const showLimit = useCallback((type: typeof limitReachedType, current: number, max: number) => {
    track(EVENTS.LIMIT_HIT, { type, current, max });
    // A free account gives no more steps, so a guest is shown Pro at once.
    if (type === 'guest-step') return openPlanWindow('pro', 'monthly', 'limit');
    setLimitReachedType(type);
    setLimitCountCurrent(current);
    setLimitCountMax(max);
    setLimitReachedModalOpen(true);
  }, [openPlanWindow]);
  const projectsController = useProjectsController({
    onDrillBoardReady: openImportedBoard,
    isDrawerOpen: projectsDrawerOpen,
    onOpenLimitModal: (type, current, max, content, replace) => {
      if (content || type === 'guest-project') setBlockedImport(content ?? null);
      if (type === 'guest-project' && replace) setReplaceGuest({ run: replace, animation: content ? null : newIsAnimation.current });
      showLimit(type, current, max);
    },
    onCloseDrawer: () => setProjectsDrawerOpen(false),
  });

  const settingsController = useSettingsController({
    onCloseModal: () => setSettingsModalOpen(false),
    showToast,
  });

  const organizationPanelProps = useOrganization();

  // Payment return flow
  usePaymentReturn({
    // Bought from the show: the coach goes back there, and it says what is going on.
    onActivateStart: () => {
      if (openResume('activating')) return;
      billingController.openUpgradeActivationModal();
    },
    onActivateSuccess: (tier) => {
      track(EVENTS.UPGRADE, { tier });
      if (!openResume('paid')) billingController.openUpgradeSuccessModal(tier);
      showToast(t('appToast.upgradeSuccessful'));
    },
    onActivateDelayed: () => {
      if (openResume('delayed')) return;
      billingController.closeUpgradeSuccessModal();
      showToast(t('appToast.subscriptionActivating'), undefined, 'info');
    },
    onPortalReturn: (tierChanged, newTier) => {
      if (tierChanged && newTier) {
        if (newTier === 'free') {
          showToast(t('appToast.subscriptionFree'));
        } else if (newTier === 'pro') {
          showToast(t('appToast.subscriptionPro'));
        } else {
          showToast(t('appToast.subscriptionTeam'));
        }
      } else {
        showToast(t('appToast.billingUpdated'));
      }
    },
    onCancelled: () => {
      track(EVENTS.CHECKOUT_CANCELLED);
      if (openResume('cancelled')) return;
      showToast(t('appToast.checkoutCancelled'), undefined, 'info');
    },
  });

  // Purchase intent from the public /pricing page. `/board?upgrade=pro|team&cycle=yearly`
  // opens the pricing modal directly so visitors land on checkout, not a
  // blank board. Runs once on mount, then strips the param from the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const upgrade = params.get('upgrade');
    const cycle = params.get('cycle');
    const source = params.get('source');
    const formation = params.get('formation');
    const openProfile = params.get('settings') === 'profile';

    if (openProfile) {
      setSettingsInitialTab('profile');
      setSettingsModalOpen(true);
      params.delete('settings');
    }


    if (source) {
      if (formation && getFormationIds().includes(formation)) {
        useBoardStore.getState().applyFormation(formation, 'home');
      }
      track(EVENTS.CONTENT_OPEN_BOARD, {
        source,
        formation: formation && getFormationIds().includes(formation) ? formation : undefined,
      });
      params.delete('source');
      params.delete('formation');
    }

    if (upgrade === 'pro' || upgrade === 'team') {
      openPlanWindow(upgrade, cycle === 'yearly' ? 'yearly' : 'monthly', 'link');
      params.delete('upgrade');
      params.delete('cycle');
    }

    if (source || openProfile || upgrade === 'pro' || upgrade === 'team') {
      const qs = params.toString();
      window.history.replaceState(window.history.state, '', window.location.pathname + (qs ? `?${qs}` : ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Projects drawer handlers
  /** What the last "new" asked for, to make it after signing in. */
  const newIsAnimation = useRef(false);
  const [librarySection, setLibrarySection] = useState<LibrarySection>('all');
  const handleOpenProjectsDrawer = useCallback((section?: LibrarySection) => {
    // Existing buttons can also pass a click event. Only the left menu asks for a list.
    setLibrarySection(section === 'graphic' || section === 'exercise' || section === 'session' ? section : 'all');
    setLibraryExpanded(false);
    setProjectsDrawerOpen(true);
  }, []);

  const selectProject = projectsController.selectProject;
  const createProject = projectsController.createProject;
  /** An exercise or a session plan opens on the pitch with its bar; a narrow screen keeps the form. */
  const showOnPitch = useCallback((id: string) => {
    const { cloudProjectId: opened, document: board } = useBoardStore.getState();
    const type = board.projectType;
    if (opened !== id || (type !== 'exercise' && type !== 'session')) return;
    const ui = useUIStore.getState();
    // Without the left menu only the plan has a bar; an exercise keeps its form there.
    if ((type === 'exercise' && ui.breakpoint !== 'lg' && ui.breakpoint !== 'xl') || window.innerHeight <= 500) return;
    // Focus hides the bar.
    if (ui.focusMode) ui.toggleFocusMode();
    setBoardEditorOverride(true);
    sessionStorage.setItem('tmc-on-pitch', '1');
    // An open session stays: an exercise looked at from a list does not replace it with its bar.
    if (type === 'exercise' && ui.session) return;
    ui.setBottomStrip(type);
    // Another session than the open one starts at its first exercise.
    if (type === 'session' && useUIStore.getState().session?.id !== id) ui.setSession({ id, item: null, show: true });
  }, []);
  // After a reload the bar returns with the pitch.
  const barPending = useRef(boardEditorOverride);
  useEffect(() => {
    const id = useBoardStore.getState().cloudProjectId;
    if (!barPending.current || !id) return;
    barPending.current = false;
    showOnPitch(id);
  });
  // A project the strip has only previewed: its bar or form is still to be shown.
  const previewed = useRef<string | null>(null);
  const handleSelectProject = useCallback(async (id: string) => {
    previewed.current = null;
    setBoardEditorOverride(false);
    await selectProject(id);
    showOnPitch(id);
  }, [selectProject, showOnPitch]);
  /** The full form of an exercise or a session plan, from the card's menu. */
  const handleOpenDetails = useCallback(async (id: string) => {
    previewed.current = null;
    if (useBoardStore.getState().cloudProjectId !== id) await selectProject(id);
    else setProjectsDrawerOpen(false);
    useUIStore.getState().setBottomStrip(null);
    setBoardEditorOverride(false);
  }, [selectProject, setProjectsDrawerOpen]);
  // One click in the strip previews a project on the pitch and the strip stays
  // open; a double click opens it and hides the strip, which frees the editing bar.
  // Clicks during a load are ignored: two loads at once could finish out of order.
  const stripLoading = useRef<Promise<unknown> | null>(null);
  const loadInStrip = useCallback(async (id: string) => {
    // An exercise or a session plan stays on the pitch too, not on its own page.
    setBoardEditorOverride(true);
    sessionStorage.setItem('tmc-on-pitch', '1');
    const loading = selectProject(id, { keepLibrary: true });
    stripLoading.current = loading;
    try {
      await loading;
    } finally {
      stripLoading.current = null;
    }
  }, [selectProject]);
  /** Puts an exercise of the open session on the pitch, keeping what leaves it. */
  const openBoard = useCallback(async (id: string) => {
    await stripLoading.current;
    const board = useBoardStore.getState();
    if (board.cloudProjectId === id) return true;
    // The session's own changes first: they may still be on their way into the board that leaves.
    await Promise.all(Object.keys(useSharedPlanStore.getState().drafts).map(flushPlan));
    if (useBoardStore.getState().isDirty) {
      board.clearAutoSaveTimer();
      // Loading would replace the only copy of the unsaved changes.
      if (!await useBoardStore.getState().saveToCloud()) {
        showToast(t('projectToast.saveCloudFailed'));
        return false;
      }
    }
    // The list keeps the board as it left the pitch, for its picture and for the plan in it.
    const { cloudProjectId: left, document: leaving, elements, currentStepIndex } = useBoardStore.getState();
    const newest = { ...leaving, steps: withCurrentStepElements(leaving.steps, currentStepIndex, elements) };
    useBoardStore.setState((state) => ({
      cloudProjects: state.cloudProjects.map((item) => item.id === left ? { ...item, name: newest.name, document: newest } : item),
    }));
    setBoardEditorOverride(true);
    sessionStorage.setItem('tmc-on-pitch', '1');
    if (!await useBoardStore.getState().loadFromCloud(id)) {
      showError(t('projectToast.loadFailed'));
      return false;
    }
    return true;
  }, [showToast, showError, t]);
  /** The bar of an exercise or a plan under the pitch; a narrow screen has a form instead. */
  const finishOpen = useCallback((id: string) => {
    previewed.current = null;
    setBoardEditorOverride(false);
    showOnPitch(id);
  }, [showOnPitch]);
  const handleStripSelect = useCallback(async (id: string) => {
    if (stripLoading.current || id === useBoardStore.getState().cloudProjectId) return;
    await loadInStrip(id);
    if (useBoardStore.getState().cloudProjectId === id) previewed.current = id;
  }, [loadInStrip]);
  const handleStripOpen = useCallback(async (id: string) => {
    // The first click of a double click may still be loading this project.
    await stripLoading.current;
    if (stripLoading.current) return;
    if (useBoardStore.getState().cloudProjectId !== id) await loadInStrip(id);
    if (useBoardStore.getState().cloudProjectId !== id) return;
    setProjectsDrawerOpen(false);
    finishOpen(id);
  }, [finishOpen, loadInStrip, setProjectsDrawerOpen]);
  // Closing the strip after a preview opens what is on the pitch. Another strip
  // taking its place is left alone.
  useEffect(() => {
    const id = previewed.current;
    if (id && bottomStrip === null && useBoardStore.getState().cloudProjectId === id) finishOpen(id);
  }, [bottomStrip, finishOpen]);
  // "+ This graphic" on a training of the list: the graphic is saved, the training
  // is opened with its bar, and the bar adds the graphic as it adds any exercise.
  const addGraphicToPlan = useCallback(async (planId: string) => {
    await stripLoading.current;
    if (!useBoardStore.getState().cloudProjectId || useBoardStore.getState().isDirty) await useBoardStore.getState().saveToCloud();
    const { cloudProjectId: id, document: board } = useBoardStore.getState();
    const source: ProjectItem = {
      // Refused or offline: it goes in as a copy of what is on the pitch.
      id: id ?? `unsaved-${crypto.randomUUID()}`, name: shownName(board.name, board),
      projectType: board.projectType, document: structuredClone(board), exerciseDetails: board.exerciseDetails,
      isCloud: !!id, updatedAt: new Date().toISOString(),
    };
    await handleStripOpen(planId);
    if (useBoardStore.getState().cloudProjectId === planId) useUIStore.setState({ planAsk: 'graphic', planSource: source });
  }, [handleStripOpen]);
  /** A new session plan first asks for its day; this keeps what to make after the answer. */
  const [restorePlan, setRestorePlan] = useState<((day: string) => void) | null>(null);
  const [planDayFor, setPlanDayFor] = useState<((day: string) => void) | null>(null);
  const handleCreateProject = useCallback(async (type?: 'graphic' | 'exercise' | 'session', sourceGraphicProjectId?: string) => {
    const create = async (day?: string) => {
      setBoardEditorOverride(false);
      newIsAnimation.current = false;
      await createProject(type, sourceGraphicProjectId, undefined, day);
    };
    if (type === 'session') return setPlanDayFor(() => (day: string) => void create(day));
    await create();
  }, [createProject]);
  /** A new session plan from the list opens on the pitch with its bar, not on a page of its own. */
  const handleStripCreate = useCallback(async (type?: 'graphic' | 'exercise' | 'session', sourceGraphicProjectId?: string, sessionDay?: string) => {
    const create = async (day?: string) => {
      const before = useBoardStore.getState().cloudProjectId;
      setBoardEditorOverride(false);
      await createProject(type, sourceGraphicProjectId, undefined, day);
      const opened = useBoardStore.getState().cloudProjectId;
      if (type === 'session' && opened && opened !== before) showOnPitch(opened);
    };
    // A day picked in the calendar needs no second question.
    if (type === 'session' && !sessionDay) return setPlanDayFor(() => (day: string) => void create(day));
    await create(sessionDay);
  }, [createProject, showOnPitch]);
  /** A day picked in the list of plans: its plan opens, a free day gets a new one. */
  const openPlanOfDay = (day: string) => {
    // The list is newest first, so this is the latest plan of that day.
    // In a club: the session of the open squad.
    const squad = activeSquad()?.id;
    const plan = squad ? findPlan(useBoardStore.getState().cloudProjects, day, squad)
      : projectItems.find((item) => item.projectType === 'session' && item.sessionPlanDetails?.date === day);
    if (plan) void handleStripOpen(plan.id);
    else void handleStripCreate('session', undefined, day);
  };
  // "Open in TMC Studio" on Rondopedia / Throwinpedia: /import/drill/:code and /import/plan/:id.
  // Step 1 reads the content once auth is known (RLS decides what this session sees) and
  // refreshes the project list so the Free / guest limits count real projects. A plan, or a
  // Premium drill opened by a guest, waits in localStorage until the user signs in.
  // Step 2 runs on the next render, when createProject sees that fresh list.
  const contentImportRequest = useRef<ContentImportRequest | null>(
    parseContentImportPath(window.location.pathname, window.location.search),
  );
  const [pendingContentSeed, setPendingContentSeed] = useState<ProjectImport | null>(null);
  const [startedFromContentImport, setStartedFromContentImport] = useState(() => contentImportRequest.current !== null);
  const readyImport = blockedImport && projectsController.hasProjectSpace(blockedImport.seed.type)
    ? blockedImport.request : null;
  const wasAuthenticated = useRef(false);
  useEffect(() => {
    if (authIsLoading) return;
    const request = takeImportForSession(
      authIsAuthenticated, wasAuthenticated.current, readyImport, contentImportRequest.current,
    );
    wasAuthenticated.current = authIsAuthenticated;
    if (!request) return;
    if (blockedImport) {
      setBlockedImport(null);
      setLimitReachedModalOpen(false);
    }
    contentImportRequest.current = null;
    setStartedFromContentImport(true);
    // Same pattern as the query-param intents above: the editor stays mounted, the address becomes /board.
    if (window.location.pathname.startsWith('/import/')) window.history.replaceState(window.history.state, '', '/board');
    if (request.kind === 'plan' && !authIsAuthenticated) {
      savePendingContentImport(request);
      showToast(t('contentImport.signInPlan'), undefined, 'info');
      setAuthModalOpen(true);
      return;
    }
    if (request.kind === 'demo') {
      void (async () => {
        try {
          if (authIsAuthenticated) await useBoardStore.getState().fetchCloudProjects();
          const names = Object.fromEntries(DEMO_WORDS.map((word) => [word, t(`landing.demo.${word}`)])) as DemoNames;
          const result = importDemo(request, names);
          if (result.status === 'ok') setPendingContentSeed({ request, seed: result.seed });
        } catch (error) {
          logger.error('[demoImport] failed', error);
          showError(t('contentImport.failed'));
        }
      })();
      return;
    }
    if (request.kind === 'shared') {
      showToast(t('sharedPage.opening'), undefined, 'info');
      void (async () => {
        try {
          if (authIsAuthenticated) await useBoardStore.getState().fetchCloudProjects();
          const result = await importShared(request);
          if (result.status === 'ok') setPendingContentSeed({ request, seed: result.seed });
          else showError(t('sharedPage.goneTitle'));
        } catch (error) {
          logger.error('[sharedImport] failed', error);
          showError(t('contentImport.failed'));
        }
      })();
      return;
    }
    const client = contentClient();
    if (!client) {
      showError(t('contentImport.failed'));
      return;
    }
    const source = contentImportSource(request, readContentSiteReturn()?.name ?? null);
    track(EVENTS.CONTENT_OPEN_BOARD, { source: source.name.toLowerCase(), kind: request.kind });
    showToast(t(request.kind === 'plan' ? 'contentImport.openingPlan' : 'contentImport.opening'), undefined, 'info');
    void (async () => {
      try {
        if (authIsAuthenticated) await useBoardStore.getState().fetchCloudProjects();
        const result = await importContent(client, request, {
          easier: t('contentImport.easier'),
          harder: t('contentImport.harder'),
          variants: t('contentImport.variants'),
          area: t('contentImport.area'),
          setup: t('contentImport.setup'),
          playersCount: (count) => t('contentImport.players', { count }),
        }, authIsAuthenticated);
        if (result.status === 'ok') {
          setPendingContentSeed({ request, seed: result.seed });
        } else if (result.status === 'sign_in' || result.status === 'locked') {
          if (result.status === 'sign_in') savePendingContentImport(request);
          setAuthModalOpen({
            library: source.name,
            href: source.premiumHref,
          });
        } else {
          showError(t(request.kind === 'plan' ? 'contentImport.planNotFound' : 'contentImport.notFound'));
        }
      } catch (error) {
        logger.error('[contentImport] failed', error);
        showError(t('contentImport.failed'));
      }
    })();
  }, [authIsAuthenticated, authIsLoading, blockedImport, readyImport, showToast, showError, t]);
  // "Keep both": the guest's board is already on its way to the account; now the new one.
  const [newBoard, setNewBoard] = useState<{ animation: boolean } | null>(null);
  useEffect(() => {
    if (!authIsAuthenticated || authIsLoading) return;
    const wantedNew = takeNewAfterSignIn();
    if (!wantedNew) return;
    void useBoardStore.getState().fetchCloudProjects().then(() => setNewBoard(wantedNew));
  }, [authIsAuthenticated, authIsLoading]);
  const createAnimation = projectsController.createAnimation;
  const startedNewBoard = useRef<{ animation: boolean } | null>(null);
  useEffect(() => {
    if (!takeOnce(startedNewBoard, newBoard)) return;
    setNewBoard(null);
    setBoardEditorOverride(false);
    window.setTimeout(() => { void (newBoard.animation ? createAnimation() : createProject('graphic')); }, 0);
  }, [newBoard, createAnimation, createProject]);
  const startedContentSeed = useRef<ProjectImport | null>(null);
  useEffect(() => {
    if (!takeOnce(startedContentSeed, pendingContentSeed)) return;
    setPendingContentSeed(null);
    setBoardEditorOverride(false);
    // Run like a click handler, outside this effect flush: creating the document synchronously
    // inside a passive effect cascades store updates into the library drawer (React #185).
    window.setTimeout(() => { void createProject(pendingContentSeed.seed.type, undefined, pendingContentSeed); }, 0);
  }, [pendingContentSeed, createProject]);

  const handleDeleteProject = projectsController.deleteProject;
  const handleDeleteForever = (ids: string[]) => void projectsController.deleteForever(ids);
  const handleRestoreProject = (id: string) => {
    if (projectsController.restoreNeedsSpace(id)) return;
    const project = cloudTrash.find((item) => item.id === id);
    const day = project?.document.projectType === 'session' ? project.document.sessionPlanDetails?.date : undefined;
    // One session a day: a taken day asks for another one.
    if (day && cloudProjects.some((item) => item.document.projectType === 'session' && item.document.sessionPlanDetails?.date === day)) {
      setRestorePlan(() => (next: string) => void projectsController.restoreProjects([id], next));
      return;
    }
    void projectsController.restoreProjects([id]);
  };
  const handleDuplicateProject = projectsController.duplicateProject;
  const handleRenameProject = projectsController.renameProject;
  const handleCreateFolder = projectsController.createFolder;
  const handleToggleFavorite = projectsController.toggleFavorite;
  const handleMoveToFolder = projectsController.moveToFolder;
  const handleUpdateProjectTags = projectsController.updateTags;
  const handleDeleteFolder = projectsController.deleteFolder;

  const handleEditFolder = useCallback(async (folderId: string) => {
    const folder = projectsController.folders.find(f => f.id === folderId);
    if (folder) {
      setEditingFolder(folder);
      setFolderOptionsModalOpen(true);
    }
  }, [projectsController.folders]);

  const handleUpdateFolder = useCallback(async (name: string, color: string) => {
    if (!editingFolder) return;
    await projectsController.updateFolder(editingFolder.id, name, color);
    setFolderOptionsModalOpen(false);
    setEditingFolder(null);
  }, [editingFolder, projectsController]);

  // L1 Pin/Unpin handlers
  const handleTogglePinProject = projectsController.togglePinProject;
  const handleTogglePinFolder = projectsController.togglePinFolder;

  // L1 Inline rename handlers
  const handleRenameProjectById = projectsController.renameProjectById;
  const handleRenameFolderById = projectsController.renameFolderById;

  // PR-L5-MINI: Online/offline detection
  useEffect(() => {
    const handleOnline = () => {
      useUIStore.getState().setOnline(true);
    };

    const handleOffline = () => {
      useUIStore.getState().setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Convert cloud projects to ProjectItem format
  const cloudTrash = useBoardStore((s) => s.cloudTrash);
  const trashItems: ProjectItem[] = cloudTrash.map((p) => ({
    id: p.id, name: shownName(p.name, p.document), updatedAt: p.updated_at, document: p.document,
    thumbnailUrl: p.thumbnail_url ?? undefined, projectType: p.document.projectType ?? 'graphic',
    isCloud: true,
    sessionPlanDetails: p.document.sessionPlanDetails, deletedAt: p.deleted_at ?? undefined,
    shared: !isPrivate(p), deletedBy: !isPrivate(p) && p.deleted_by ? clubPeople[p.deleted_by] : undefined,
  }));
  const projectItems: ProjectItem[] = cloudProjects.map((p) => {
    const projectDocument = cloudProjectId === p.id ? document : p.document;
    return ({
    id: p.id,
    name: shownName(p.name, projectDocument),
    updatedAt: projectDocument.updatedAt ?? p.updated_at,
    thumbnailUrl: p.thumbnail_url ?? undefined,
    document: projectDocument,
    isCloud: true,
    saveStatus: cloudProjectId === p.id ? projectSaveStatus : undefined,
    folderId: p.folder_id ?? undefined,
    tags: p.tags ?? undefined,
    isFavorite: p.is_favorite ?? false,
    isPinned: p.is_pinned ?? false,
    projectType: projectDocument.projectType ?? 'graphic',
    description: projectDocument.description ?? p.description ?? undefined,
    lastOpenedAt: projectDocument.lastOpenedAt,
    exerciseDetails: projectDocument.exerciseDetails,
    sessionPlanDetails: projectDocument.sessionPlanDetails,
  });
  });

  const library = useLibraryBanks(cloudProjects, projectItems);
  const activeCloudProject = cloudProjects.find((project) => project.id === cloudProjectId);
  const activeProject: ProjectItem = {
    id: cloudProjectId ?? 'local-current-project',
    name: shownName(document.name, document),
    updatedAt: document.updatedAt,
    thumbnailUrl: activeCloudProject?.thumbnail_url ?? undefined,
    document,
    isCloud: Boolean(cloudProjectId),
    saveStatus: projectSaveStatus,
    folderId: activeCloudProject?.folder_id ?? undefined,
    tags: activeCloudProject?.tags ?? undefined,
    isFavorite: activeCloudProject?.is_favorite ?? false,
    isPinned: activeCloudProject?.is_pinned ?? false,
    projectType: document.projectType ?? 'graphic',
    description: document.description,
    lastOpenedAt: document.lastOpenedAt,
    exerciseDetails: document.exerciseDetails,
    sessionPlanDetails: document.sessionPlanDetails,
  };
  const importedDrill = document.projectType === 'exercise' && isImportedDrill(document.exerciseDetails);
  const workspaceUserInitials = (authUser?.full_name || authUser?.email || 'TMC')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  // The board the coach left for a drill or a plan is the one to come back to.
  const boardId = useBoardStore((s) => (s.document.projectType ?? 'graphic') === 'graphic' ? s.cloudProjectId : null);
  const lastBoardId = useRef<string | null>(null);
  if (boardId) lastBoardId.current = boardId;

  const handleOpenDrawingBoard = async () => {
    const graphic = projectItems.find((project) => project.id === lastBoardId.current) ?? [...projectItems]
      .filter((project) => (project.projectType ?? 'graphic') === 'graphic')
      .sort((a, b) => new Date(b.lastOpenedAt ?? b.updatedAt).getTime() - new Date(a.lastOpenedAt ?? a.updatedAt).getTime())[0];
    if (graphic) await handleSelectProject(graphic.id);
    else await handleCreateProject('graphic');
  };

  /** Settings show the saved team, so an edit starts from it and never from a board that has other players. */
  const editSavedSquad = (edit: (board: ReturnType<typeof useBoardStore.getState>) => void) => {
    const board = useBoardStore.getState();
    if (coachingProfile.squad?.length) board.setSquad(structuredClone(coachingProfile.squad));
    edit(board);
    setCoachingProfile({ ...coachingProfile, squad: structuredClone(useBoardStore.getState().document.squad ?? []) });
  };

  const handleEditLineupPreset = (slot: number) => {
    const store = useBoardStore.getState();
    const preset = store.document.lineupPresets?.[slot];
    if (!preset) return false;
    const snapshot: LineupEditSession = {
      slot,
      name: preset.name,
      team: preset.team,
      originalElements: structuredClone(store.elements),
      originalSelectedIds: [...store.selectedIds],
      originalIsDirty: store.isDirty,
    };
    const applied = store.applyLineupPreset(slot);
    if (applied) {
      setSettingsModalOpen(false);
      setLineupEditSession(snapshot);
    }
    return applied;
  };

  // Club Welcome Modal trigger: show once for first-time Club Premium admins
  // that haven't seen the welcome flow yet AND have a team
  useEffect(() => {
    // Club Premium welcome is disabled — every plan now gets the same unified
    // in-app tutorial (its final step covers Settings/club management).
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    void teamId; void clubWelcomeSeen;
  }, [teamId, clubWelcomeSeen]);

  const handleClubWelcomeComplete = useCallback(() => {
    setClubWelcomeSeen(true);
    setClubWelcomeModalOpen(false);
  }, [setClubWelcomeSeen]);

  const handleClubWelcomeSkip = useCallback(() => {
    setClubWelcomeSeen(true);
    setClubWelcomeModalOpen(false);
  }, [setClubWelcomeSeen]);

  const handleSaveTeamName = useCallback(async (name: string) => {
    try {
      await createOrganizationApi(name);
      showToast(t('appToast.clubCreated'));
    } catch {
      showError(t('organizationPanel.errors.createFailed'));
      throw new Error('Failed to create club');
    }
  }, [showToast, showError, t]);

  const folderItems = projectsController.folders.map(f => ({
    id: f.id,
    name: f.name,
    color: f.color,
    icon: f.icon,
    isPinned: f.is_pinned ?? false,
    parentId: f.parent_id ?? null,
    sortOrder: f.position ?? 0,
  }));
  const isWorkspace = !boardEditorOverride && (document.projectType === 'exercise' || document.projectType === 'session');
  // Phones (also lying down, where the strip would leave a sliver of pitch) and
  // the workspaces keep the full library.
  const showLibraryStrip = projectsDrawerOpen && !libraryExpanded && !isWorkspace && breakpoint !== 'sm' && tallEnough;

  useLayer(showLibraryStrip, () => setProjectsDrawerOpen(false));

  // Escape first drops a selection or a drawing tool on the pitch, then closes windows.
  useEffect(() => {
    setEscapeGuard(() => isDialogOpen()
      || Boolean(window.document.querySelector('[data-menu-backdrop], [role="menu"], .player-wheel'))
      || (Boolean(window.document.querySelector('.board-page'))
        && (useBoardStore.getState().selectedIds.length > 0 || useUIStore.getState().activeTool !== null)));
  }, []);

  // A plan is shown whole in the editor, not on a page of its own. A phone lying down keeps the page.
  useEffect(() => {
    if (document.projectType !== 'session' || boardEditorOverride || !tallEnough) return;
    const ui = useUIStore.getState();
    if (ui.focusMode) ui.toggleFocusMode();
    setBoardEditorOverride(true);
    sessionStorage.setItem('tmc-on-pitch', '1');
    ui.setBottomStrip('session');
    ui.setPlanFull(true);
  }, [document.projectType, boardEditorOverride, tallEnough]);

  // Escape closes the strip once nothing else wants the key: a selection, a menu,
  // a dialog or a text field come first.
  useEffect(() => {
    if (!showLibraryStrip) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || useBoardStore.getState().selectedIds.length > 0) return;
      if (window.document.querySelector('[role="dialog"], [role="menu"]')) return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select')) return;
      setProjectsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showLibraryStrip, setProjectsDrawerOpen]);

  return (
    <>
      {(document.projectType ?? 'graphic') === 'exercise' && !boardEditorOverride ? (
        <ExerciseWorkspace
          skipAutoGuide={importedDrill}
          project={activeProject}
          projects={projectItems}
          saveStatus={projectSaveStatus}
          onOpenProjects={handleOpenProjectsDrawer}
          onBackToBoard={() => void handleOpenDrawingBoard()}
          onOpenAccount={() => openSettings()}
          avatarUrl={authUser?.avatar_url}
          onRename={handleRenameProject}
          userInitials={workspaceUserInitials}
          onUpdate={(exerciseDetails, description) => {
            void projectsController.updateCurrentProjectMetadata({ exerciseDetails, description });
          }}
          onAttachGraphic={(projectId) => {
            void projectsController.attachGraphicToExercise(projectId);
          }}
          onEditBoard={() => setBoardEditorOverride(true)}
        />
      ) : document.projectType === 'session' && !boardEditorOverride ? (
        <SessionWorkspace
          project={activeProject}
          projects={projectItems}
          saveStatus={projectSaveStatus}
          onOpenProjects={handleOpenProjectsDrawer}
          onBackToBoard={() => void handleOpenDrawingBoard()}
          onOpenAccount={() => openSettings()}
          avatarUrl={authUser?.avatar_url}
          onRename={handleRenameProject}
          userInitials={workspaceUserInitials}
          onUpdate={(sessionPlanDetails, description) => {
            void projectsController.updateCurrentProjectMetadata({ sessionPlanDetails, description });
          }}
          coachingProfile={coachingProfile}
          squad={coachingProfile.squad?.length ? coachingProfile.squad : (document.squad ?? [])}
        />
      ) : (
      <>
        <BoardPage
        coaching={{
          project: activeProject, projects: projectItems, update: projectsController.updateCurrentProjectMetadata,
          rename: projectsController.renameProject, saveStatus: projectSaveStatus,
          createPlan: () => void handleStripCreate('session'), folders: folderItems, openBoard,
        }}
        onCreateProject={async (type) => {
          await handleStripCreate(type);
          // Leaving a plan for a new board, the plan's own effect may have reopened its sheet meanwhile.
          const ui = useUIStore.getState();
          if (!type && ui.session) ui.closeSession();
        }}
        onOpenProjectsDrawer={handleOpenProjectsDrawer}
        onCloseProjectsDrawer={() => setProjectsDrawerOpen(false)}
        librarySection={librarySection}
        library={showLibraryStrip ? (
          <ProjectLibraryStrip
            section={librarySection}
            onSectionChange={setLibrarySection}
            renderCalendar={(close) => {
              const plans = projectItems.filter((item) => item.projectType === 'session' && item.sessionPlanDetails?.date);
              return <PlanCalendar value={toDateValue(new Date())} today={new Date()}
                planned={new Set(plans.map((item) => item.sessionPlanDetails!.date))}
                onPick={(day) => { close(); openPlanOfDay(day); }} />;
            }}
            renderDays={() => <PlanDays onPick={openPlanOfDay}
              planned={new Set(projectItems.filter((item) => item.projectType === 'session').map((item) => item.sessionPlanDetails?.date ?? ''))} />}
            onDescribeBoard={() => useUIStore.getState().setBottomStrip('exercise')}
            onAddToPlan={document.projectType !== 'session' && hasElements ? (id) => void addGraphicToPlan(id) : undefined}
            projects={projectItems.map((item) => item.id === cloudProjectId ? { ...item, name: shownName(document.name, document) } : item)}
            folders={folderItems}
            currentProjectId={cloudProjectId}
            isAuthenticated={authIsAuthenticated}
            isLoading={projectsController.isLoading}
            onClose={() => setProjectsDrawerOpen(false)}
            onExpand={() => setLibraryExpanded(true)}
            onSelectProject={(id) => void handleStripSelect(id)}
            onOpenProject={(id) => void handleStripOpen(id)}
            onOpenDetails={(id) => void handleOpenDetails(id)}
            onCreateProject={(type, sourceGraphicProjectId) => void handleStripCreate(type, sourceGraphicProjectId)}
            onRenameProject={(id, name) => void handleRenameProjectById(id, name)}
            onDeleteProject={(id) => void handleDeleteProject(id)}
            trash={trashItems}
            onRestoreProject={handleRestoreProject}
            onDeleteForever={handleDeleteForever}
            onDuplicateProject={(id) => void handleDuplicateProject(id)}
            onToggleFavorite={(id) => void handleToggleFavorite(id)}
            onMoveToFolder={(id, folderId) => void handleMoveToFolder(id, folderId)}
            onCreateFolder={() => {
              setCreateFolderParentId(null);
              setCreateFolderModalOpen(true);
            }}
            onSignIn={() => setAuthModalOpen(true)}
          />
        ) : undefined}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        // Not settings or the library: the tour opens those itself.
        tutorialModalOpen={
          authModalOpen || limitReachedModalOpen
          || planWindow !== null || billingController.pricingModalOpen || billingController.upgradeSuccessModalOpen
        }
        startedFromContentImport={startedFromContentImport || importedDrill}
        settingsOpen={settingsModalOpen}
        onOpenSettingsModal={openSettings}
        onCloseSettingsModal={() => setSettingsModalOpen(false)}
        onOpenPricingModal={() => billingController.openPricingModal()}
        onOpenLimitModal={showLimit}
        onRenameProject={handleRenameProject}
        onNewAnimation={() => { newIsAnimation.current = true; void projectsController.createAnimation(); }}
        lineupEdit={lineupEditSession ? {
          name: lineupEditSession.name,
          onSave: () => {
            const saved = useBoardStore.getState().saveLineupPreset(
              lineupEditSession.slot,
              lineupEditSession.team,
              lineupEditSession.name,
            );
            if (saved) {
                            setLineupEditSession(null);
              showToast(t('settings.lineupChangesSaved', { name: lineupEditSession.name }));
              openSettings('squad');
            } else {
              showToast(t('settings.lineupNeedsPlayers'), undefined, 'info');
            }
          },
          onCancel: () => {
            useBoardStore.setState({
              elements: structuredClone(lineupEditSession.originalElements),
              selectedIds: [...lineupEditSession.originalSelectedIds],
              history: [{
                elements: structuredClone(lineupEditSession.originalElements),
                selectedIds: [...lineupEditSession.originalSelectedIds],
              }],
              historyIndex: 0,
              isDirty: lineupEditSession.originalIsDirty,
            });
                        setLineupEditSession(null);
            showToast(t('settings.lineupEditCancelled'), undefined, 'info');
            openSettings('squad');
          },
        } : undefined}

        // Footer (merged into bottom bar) — version from package.json (source of truth, see VERSIONING.md)
        appVersion={appPkg.version}
        onNavigateFooter={(path: string) => navigate(path)}
      />
        {document.projectType === 'exercise' && boardEditorOverride && bottomStrip !== 'exercise' && !sessionOpen && (
          <button
            type="button"
            onClick={() => setBoardEditorOverride(false)}
            className="fixed left-1/2 top-14 z-40 -translate-x-1/2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-semibold text-text shadow-lg hover:border-accent"
          >
            {t('coaching.exercise.backToExercise')}
          </button>
        )}
      </>
      )}

      {/* Global Modals */}
      <LeavePrompt />
      {planDayFor && (
        <NewPlanDay onClose={() => setPlanDayFor(null)} onPick={(day) => { setPlanDayFor(null); planDayFor(day); }} />
      )}
      {restorePlan && (
        <NewPlanDay confirmLabel={t('projects.trash.restore')} onClose={() => setRestorePlan(null)}
          onPick={(day) => { setRestorePlan(null); restorePlan(day); }} />
      )}
      <ClashDialog />
      <ModalOrchestrator
        // Auth Modal
        authModalOpen={authModalOpen}
        premiumDrill={typeof authModal === 'object' ? authModal : undefined}
        onCloseAuthModal={() => {
          if (useAuthStore.getState().isOAuthInProgress) useAuthStore.getState().cancelOAuth(false);
          setAuthModalOpen(false);
          // Closed without signing in: nothing waits for a later visit.
          if (!useAuthStore.getState().isAuthenticated) {
            clearPlanIntent();
            clearNewAfterSignIn();
          }
          clearAuthError();
        }}
        onSignIn={async (email, password) => {
          await signIn(email, password);
          setAuthModalOpen(false);
          showToast(t('appToast.welcomeBack'));
        }}
        onSignUp={signUp}
        onSignInWithGoogle={async () => {
          try {
            await signInWithGoogle();
            // On the web this page is now leaving for Google. Closing the window here steps
            // back in history, and that cancels the way to Google.
            if (!useAuthStore.getState().isAuthenticated) return;
            setAuthModalOpen(false);
            showToast(t('appToast.welcomeBack'));
          } catch (error) {
            showError(t('appToast.googleLoginFailed'));
            throw error;
          }
        }}
        onSignInWithApple={signInWithApple}
        onCancelOAuth={() => useAuthStore.getState().cancelOAuth(true)}
        authOAuthInterrupted={oauthInterrupted}
        onClearAuthError={clearAuthError}
        authOAuthProvider={authFlow.method === 'apple' ? 'apple' : 'google'}
        onSendResetLink={sendResetLink}
        onSendSignInLink={sendSignInLink}
        onResendConfirmation={resendConfirmation}
        // DEV-ONLY: "Test login" buttons in the auth modal. Remove this
        // prop (and useAuthStore.devLogin) once done testing.
        onDevLogin={import.meta.env.DEV ? (tier) => {
          devLogin(tier);
          setAuthModalOpen(false);
          showToast(t('appToast.devLogin', { tier }));
        } : undefined}
        authError={authError}
        authIsLoading={authIsLoading || authOAuthInProgress}
        authOAuthStatus={authFlow.status}

        // Pricing Modal
        pricingModalOpen={billingController.pricingModalOpen}
        onClosePricingModal={() => billingController.closePricingModal()}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onAuthRequiredForPlan={(plan, cycle) => {
          if (plan === 'pro' || plan === 'team') return openPlanWindow(plan, cycle, 'pricing');
          clearPlanIntent();
          setAuthModalOpen(true);
        }}
        authIsPro={authIsPro}
        authIsAuthenticated={authIsAuthenticated}
        authUser={authUser}
        authAccessToken={authAccessToken}
        pricingInitialCycle={billingController.pricingCycle}
        onPlanSelected={(plan, cycle, isAuthenticated) => {
          track(EVENTS.PLAN_SELECTED, { plan, cycle, isAuthenticated });
        }}
        onCheckoutStarted={(plan, cycle) => {
          track(EVENTS.CHECKOUT_STARTED, { plan, cycle });
        }}
        onCheckoutFailed={(plan, cycle) => {
          track(EVENTS.CHECKOUT_FAILED, { plan, cycle });
        }}

        // Limit Reached Modal
        limitReachedModalOpen={limitReachedModalOpen}
        limitReachedType={limitReachedType}
        limitCountCurrent={limitCountCurrent}
        limitCountMax={limitCountMax}
        onCloseLimitReachedModal={() => setLimitReachedModalOpen(false)}
        onReplaceGuestBoard={!authIsAuthenticated && replaceGuest ? () => {
          setLimitReachedModalOpen(false);
          setBlockedImport(null);
          setReplaceGuest(null);
          setBoardEditorOverride(false);
          replaceGuest.run();
        } : undefined}
        onKeepBoth={() => {
          // Waiting content is saved already; a blank new board has to be remembered.
          if (replaceGuest && replaceGuest.animation !== null) saveNewAfterSignIn(replaceGuest.animation);
        }}

        // Plan window
        planWindow={planWindow}
        onClosePlanWindow={() => { clearPlanIntent(); setPlanWindow(null); }}
        onComparePlans={(cycle) => { clearPlanIntent(); setPlanWindow(null); billingController.openPricingModal(cycle); }}
        onPlanGoogle={async (intent) => { savePlanIntent(intent); await signInWithGoogle(); }}
        onPlanSendLink={async (email, intent) => { savePlanIntent(intent); await sendSignInLink(email); }}
        onPlanPassword={(intent) => { savePlanIntent(intent); setAuthModalOpen(true); }}
        onOpenPricingModal={() => billingController.openPricingModal()}

        // Projects Drawer
        projectsDrawerOpen={projectsDrawerOpen && !showLibraryStrip}
        libraryFilter={librarySection}
        onCloseProjectsDrawer={() => setProjectsDrawerOpen(false)}
        projectItems={projectItems}
        libraryHeader={library.header}
        libraryItems={library.items}
        libraryActions={library.actions}
        projectsFolders={folderItems}
        currentProjectId={cloudProjectId}
        projectsIsLoading={projectsController.isLoading}
        onSelectProject={handleSelectProject}
        onOpenDetails={handleOpenDetails}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onDeleteProjects={projectsController.deleteProjects}
        trashItems={trashItems}
        onRestoreProject={handleRestoreProject}
        onDeleteForever={handleDeleteForever}
        onDuplicateProject={handleDuplicateProject}
        onToggleFavorite={handleToggleFavorite}
        onTogglePinProject={handleTogglePinProject}
        onTogglePinFolder={handleTogglePinFolder}
        onMoveToFolder={handleMoveToFolder}
        onUpdateProjectTags={handleUpdateProjectTags}
        onEditFolder={handleEditFolder}
        onDeleteFolder={handleDeleteFolder}
        onRenameProject={handleRenameProjectById}
        onRenameFolder={handleRenameFolderById}
        onMoveFolderToParent={projectsController.moveFolderToParent}
        onRefreshProjects={projectsController.refreshProjects}
        onUpdateCurrentProjectMetadata={projectsController.updateCurrentProjectMetadata}
        onAttachGraphicToExercise={projectsController.attachGraphicToExercise}
        onOpenCreateFolderModal={(parentId?: string | null) => {
          setCreateFolderParentId(parentId ?? null);
          setCreateFolderModalOpen(true);
        }}

        // Create Folder Modal
        createFolderModalOpen={createFolderModalOpen}
        onCloseCreateFolderModal={() => {
          setCreateFolderModalOpen(false);
          setCreateFolderParentId(null);
        }}
        onCreateFolder={(name: string, color: string) => handleCreateFolder(name, color, createFolderParentId)}

        // Folder Options Modal
        folderOptionsModalOpen={folderOptionsModalOpen}
        editingFolder={editingFolder}
        onCloseFolderOptionsModal={() => {
          setFolderOptionsModalOpen(false);
          setEditingFolder(null);
        }}
        onUpdateFolder={handleUpdateFolder}

        // Settings Modal
        settingsModalOpen={settingsModalOpen}
        settingsInitialTab={settingsInitialTab}
        settingsRequestId={settingsRequestId}
        onSettingsSignIn={() => {
          setSettingsModalOpen(false);
          setAuthModalOpen(true);
        }}
        onSettingsLogout={() => {
          setSettingsModalOpen(false);
          void useAuthStore.getState().signOut();
        }}
        onRestartTutorial={() => {
          setSettingsModalOpen(false);
          useUIStore.getState().replayTutorial();
        }}
        onSettingsDevLogin={import.meta.env.DEV ? devLogin : undefined}
        onClearDevData={import.meta.env.DEV ? () => useAuthStore.getState().devClearData() : undefined}
        appVersion={appPkg.version}
        onCloseSettingsModal={() => setSettingsModalOpen(false)}
        onUpdateProfile={settingsController.updateProfile}
        onUploadAvatar={settingsController.uploadAvatar}
        onChangePassword={settingsController.changePassword}
        onDeleteAccount={settingsController.deleteAccount}
        onDownloadData={settingsController.downloadAccountData}
        onManageBilling={billingController.manageBilling}
        onUpgradeFromSettings={() => {
          setSettingsModalOpen(false);
          billingController.openPricingModal();
        }}
        organizationPanelProps={organizationPanelProps}
        theme={theme}
        gridVisible={gridVisible}
        snapEnabled={snapEnabled}
        gridSize={gridSize}
        defaultArrowType={defaultArrowType}
        stepDuration={stepDuration}
        onToggleTheme={useUIStore.getState().toggleTheme}
        themeMode={themeMode}
        onSetThemeMode={setThemeMode}
        onToggleGrid={() => {
          useUIStore.getState().toggleGrid();
          showToast(useUIStore.getState().gridVisible ? t('commands.toast.gridVisible') : t('commands.toast.gridHidden'));
        }}
        onToggleSnap={() => {
          useUIStore.getState().toggleSnap();
          showToast(useUIStore.getState().snapEnabled ? t('commands.toast.snapEnabled') : t('commands.toast.snapDisabled'));
        }}
        onSetGridSize={setGridSize}
        onSetDefaultArrowType={setDefaultArrowType}
        onSetStepDuration={setStepDuration}
        arrowDefaults={arrowDefaults}
        zoneDefaults={zoneDefaults}
        onSetArrowDefaults={setArrowDefaults}
        onSetZoneDefaults={setZoneDefaults}
        onResetElementDefaults={resetElementDefaults}
        shortcutOverrides={shortcutOverrides}
        onSetShortcutOverride={setShortcutOverride}
        onResetShortcutOverrides={resetShortcutOverrides}

        // Squad Bench
        squad={coachingProfile.squad?.length ? coachingProfile.squad : (document.squad ?? [])}
        isPro={authIsPro}
        onAddSquadPlayer={(name, number, team, isGoalkeeper) =>
          editSavedSquad(() => addSquadPlayer(name, number, team, isGoalkeeper))}
        onAddSquadPlayers={(players) => editSavedSquad((board) => board.addSquadPlayers(players))}
        onRemoveSquadPlayer={(id) => editSavedSquad(() => removeSquadPlayer(id))}
        onUpdateSquadPlayer={(id, updates) => editSavedSquad((board) => board.updateSquadPlayer(id, updates))}
        lineupPresets={document.lineupPresets}
        onSaveLineupPreset={(slot, team, name) => {
          const saved = useBoardStore.getState().saveLineupPreset(slot, team, name);
          showToast(saved ? t('settings.lineupSaved', { slot: slot + 1 }) : t('settings.lineupNeedsPlayers'));
          return saved;
        }}
        onApplyLineupPreset={(slot) => {
          const applied = useBoardStore.getState().applyLineupPreset(slot);
          showToast(applied ? t('settings.lineupApplied', { slot: slot + 1 }) : t('settings.lineupEmpty'));
          return applied;
        }}
        onEditLineupPreset={handleEditLineupPreset}
        onRenameLineupPreset={(slot, name) => {
          useBoardStore.getState().renameLineupPreset(slot, name);
        }}
        onRemoveLineupPreset={(slot) => {
          useBoardStore.getState().removeLineupPreset(slot);
        }}
        onSetLineupPresetShortcut={(slot, shortcut) => {
          useBoardStore.getState().setLineupPresetShortcut(slot, shortcut);
        }}
        // Board settings (Teams / Pitch — moved from inspector)
        teamSettings={document.teamSettings ?? DEFAULT_TEAM_SETTINGS}
        onUpdateTeam={updateTeamSettings}
        coachingProfile={coachingProfile}
        onUpdateCoachingProfile={setCoachingProfile}
        pitchSettings={document.pitchSettings ?? DEFAULT_PITCH_SETTINGS}
        onUpdatePitch={updatePitchSettings}
        onSelectBoard={handleSelectBoard}
        onRotatePitch={rotatePitch}
        isPrintMode={isPrintMode}
        onTogglePrintMode={togglePrintMode}
        onExportBoard={exportBoardToFile}
        onImportBoard={importBoardFromFile}
        onManualSave={manualSave}

        // Upgrade Success Modal
        upgradeSuccessModalOpen={billingController.upgradeSuccessModalOpen}
        onCloseUpgradeSuccessModal={() => billingController.closeUpgradeSuccessModal()}
        // A new Team still has to be named, and asked about the coach's own squad.
        onCreateTeam={billingController.upgradedTier === 'team' && !organizationPanelProps.organization ? () => {
          billingController.closeUpgradeSuccessModal();
          openSettings('club');
        } : undefined}
        upgradedTier={billingController.upgradedTier}
        subscriptionActivating={billingController.subscriptionActivating}
      />

      {authOAuthInProgress && !authModalOpen && (
        <GoogleAuthStatus
          title={t('auth.googlePopupTitle')}
          description={t('auth.googlePopupDescription')}
        />
      )}

      {/* Club Premium Welcome Modal (Sprint H3) */}
      <ClubWelcomeModal
        isOpen={clubWelcomeModalOpen}
        onClose={handleClubWelcomeSkip}
        onComplete={handleClubWelcomeComplete}
        onSaveTeamName={handleSaveTeamName}
        onOpenTeamPanel={() => {
          setClubWelcomeModalOpen(false);
          openSettings('club');
        }}
        currentTeamName={document.name}
      />
    </>
  );
}
