/**
 * Account and settings panel, docked on the right so the pitch stays visible.
 * Sections: Account, Club and staff, Editor, Training, Help; plus shortcuts to
 * the squad with kits and to the pitch until those get their own places.
 */

import { useLayer } from './backStack.js';
import { useState, useRef, useEffect, useCallback, type ReactNode } from 'react';
import { Toggle, SettingRow, SegmentedControl, Slider, ColorSwatchRow } from './primitives.js';
import { Avatar } from './Avatar.js';
import { TeamsPanel } from './TeamsPanel.js';
import { useTranslation, LANGUAGES } from './i18n.js';
import { PitchPanel } from './PitchPanel.js';
import type { ArrowType, ArrowDefaults, ZoneDefaults, ArrowHead, TeamSettings, TeamSetting, PitchSettings, Team, SquadPlayer, PitchBoardPreset, LineupPreset, CoachingProfile } from '@tmc/core';
import { DEFAULT_TEAM_SETTINGS, isAutoSessionDate, newSessionDate, FREE_SQUAD_LIMIT, PREMIUM_SQUAD_PER_TEAM_LIMIT, PREMIUM_SQUAD_TOTAL_LIMIT, planNameFromTemplate } from '@tmc/core';
import { OrganizationPanel, type OrganizationPanelProps } from './OrganizationPanel.js';
import { HelpPanel } from './HelpPanel.js';
import { CloseButton } from './CloseButton.js';
import type { HelpCta } from './helpContent.js';
import type { Plan } from './tutorialSteps.js';
import { parseSquadRoster } from './squadRoster.js';
import { SHARED_COLORS } from './colors.js';
import { readClubLogo, type LogoProblem } from './readClubLogo.js';
import { formatOptionShortcut, formatOptionShortcutRange, isApplePlatform } from './keyboardPlatform.js';

export type SettingsTab = 'home' | 'trening' | 'profile' | 'security' | 'billing' | 'preferences' | 'squad' | 'teams' | 'pitch' | 'club' | 'language' | 'shortcuts' | 'faq' | 'about' | 'data' | 'links';

interface User {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  subscription_tier: 'free' | 'pro' | 'team';
  subscription_expires_at?: string;
}

export type { SquadPlayer } from '@tmc/core';

/** Screens of the side panel. `SettingsTab` values from the rest of the app map onto them. */
type View = 'home' | 'konto' | 'links' | 'klub' | 'edytor' | 'trening' | 'pomoc' | 'squad' | 'pitch';

const TAB_VIEW: Record<SettingsTab, View> = { links: 'links',
  home: 'home', language: 'home',
  profile: 'konto', security: 'konto', billing: 'konto', data: 'konto',
  club: 'klub',
  preferences: 'edytor', shortcuts: 'edytor',
  trening: 'trening',
  faq: 'pomoc', about: 'pomoc',
  squad: 'squad', teams: 'squad',
  pitch: 'pitch',
};

/** Views that need an account. */
const ACCOUNT_VIEWS: View[] = ['konto', 'links', 'klub', 'trening'];

/**
 * Room the page leaves on the right while the panel is open, so the pitch stays
 * fully visible beside it. Below 1024 px (phones, upright tablets) the panel
 * lies over the page instead.
 */
export const SETTINGS_PANEL_SPACE = 'lg:pr-[396px] lg:[@media(pointer:coarse)]:pr-[412px] print:!pr-0';

const SECTION_ICONS: Record<'konto' | 'links' | 'klub' | 'edytor' | 'trening' | 'pomoc', string> = {
  konto: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21q1-7 8-7t8 7',
  links: 'M9 15l6-6M8 11l-2 2a4 4 0 0 0 5 5l2-2M16 13l2-2a4 4 0 0 0-5-5l-2 2',
  klub: 'M12 3l8 3v6q0 6-8 9q-8-3-8-9V6z',
  edytor: 'M4 7h9m4 0h3M4 17h3m4 0h9M13 4.5h4v5h-4zM7 14.5h4v5H7z',
  trening: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 15h4',
  pomoc: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4q-1.1.6-1.1 1.9M12 17v.1',
};

const ARROW_KINDS = ['pass', 'run', 'shoot', 'dribble'] as const;
const HEADS: ArrowHead[] = ['arrow', 'bar', 'dot', 'none'];

const primaryButton = 'min-h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-[#062016] transition-colors hover:bg-accent-hover disabled:opacity-40';
const quietButton = 'min-h-11 rounded-xl border border-border bg-surface2 px-4 text-sm font-medium text-text transition-colors hover:border-accent';
const textInput = 'h-11 w-full rounded-xl border border-border bg-surface2 px-3 text-sm text-text placeholder-muted outline-none focus:border-accent';
const card = 'rounded-2xl border border-border p-3';

function Row({ label, value, open, onClick, testId }: { label: string; value?: string; open: boolean; onClick: () => void; testId?: string }) {
  return (
    <button type="button" aria-expanded={open} onClick={onClick} data-testid={testId}
      className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-surface2 px-4 text-left text-sm font-semibold text-text">
      <span className="flex-1">{label}</span>
      {value && <span className="text-muted">{value}</span>}
      <span aria-hidden="true" className="text-muted">{open ? '−' : '+'}</span>
    </button>
  );
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Screen to show when the panel opens (defaults to the list of sections). */
  initialTab?: SettingsTab;
  /** Bumped on every request to open, so an already open panel jumps there again. */
  requestId?: number;
  onSignIn?: () => void;
  onLogout?: () => void;
  onRestartTutorial?: () => void;
  onOpenShortcuts?: () => void;
  onLeaveFocus?: () => void;
  /** DEV-ONLY: see useAuthStore.devLogin / devClearData. */
  onDevLogin?: (tier: 'guest' | 'free' | 'pro' | 'team') => void;
  onClearDevData?: () => void;
  appVersion?: string;
  user: User | null;
  onUpdateProfile: (updates: { full_name?: string; avatar_url?: string }) => Promise<void>;
  onUploadAvatar?: (file: File) => Promise<string | null>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onDeleteAccount: () => Promise<void>;
  /** Downloads a JSON file with the signed-in user's account data. */
  onDownloadData?: () => Promise<void>;
  onManageBilling: () => void;
  onUpgrade: () => void;
  isLoading?: boolean;
  // Preferences
  theme?: 'light' | 'dark';
  gridVisible?: boolean;
  snapEnabled?: boolean;
  gridSize?: number;
  defaultArrowType?: ArrowType;
  stepDuration?: number;
  onToggleTheme?: () => void;
  onToggleGrid?: () => void;
  onToggleSnap?: () => void;
  onSetGridSize?: (size: number) => void;
  onSetDefaultArrowType?: (type: ArrowType) => void;
  onSetStepDuration?: (duration: number) => void;
  // Element style defaults (arrows / zones)
  arrowDefaults?: ArrowDefaults;
  zoneDefaults?: ZoneDefaults;
  onSetArrowDefaults?: (patch: Partial<ArrowDefaults>) => void;
  onSetZoneDefaults?: (patch: Partial<ZoneDefaults>) => void;
  onResetElementDefaults?: () => void;
  themeMode?: 'light' | 'dark' | 'system';
  onSetThemeMode?: (mode: 'light' | 'dark' | 'system') => void;
  shortcutOverrides?: Record<string, string>;
  onSetShortcutOverride?: (id: string, shortcut: string) => void;
  onResetShortcutOverrides?: () => void;
  // Squad bench (Pro feature)
  squad?: SquadPlayer[];
  isPro?: boolean;
  onAddSquadPlayer?: (name: string, number: number, team: Team, isGoalkeeper?: boolean) => void;
  onAddSquadPlayers?: (players: Array<Omit<SquadPlayer, 'id'>>) => void;
  onRemoveSquadPlayer?: (id: string) => void;
  /** For future use: inline editing of squad players */
  onUpdateSquadPlayer?: (id: string, updates: Partial<Omit<SquadPlayer, 'id'>>) => void;
  lineupPresets?: Array<LineupPreset | null> | null;
  onSaveLineupPreset?: (slot: number, team: Team, name?: string) => boolean;
  onApplyLineupPreset?: (slot: number) => boolean;
  onEditLineupPreset?: (slot: number) => boolean;
  onRenameLineupPreset?: (slot: number, name: string) => void;
  onRemoveLineupPreset?: (slot: number) => void;
  onSetLineupPresetShortcut?: (slot: number, shortcut: number | null) => void;
  // Board document settings (moved here from the inspector)
  teamSettings?: TeamSettings;
  onUpdateTeam?: (team: Team, settings: Partial<TeamSetting>) => void;
  coachingProfile?: CoachingProfile;
  /** A Club squad may hold more than two squads; two of them are on the pitch. */
  lineups?: { names: string[]; shown: [number, number]; onShow: (pair: [number, number]) => void; onAdd: () => void; onRemove: (lineup: number) => void };
  onUpdateCoachingProfile?: (profile: CoachingProfile) => void;
  pitchSettings?: PitchSettings;
  onUpdatePitch?: (settings: Partial<PitchSettings>) => void;
  onSelectBoard?: (board: PitchBoardPreset) => void;
  onRotatePitch?: () => void;
  isPrintMode?: boolean;
  onTogglePrintMode?: () => void;
  /** Data & privacy */
  onExportBoard?: () => void;
  onImportBoard?: (file: File) => Promise<boolean>;
  onManualSave?: () => Promise<boolean>;
  /** Club / organization management (Team plan). When provided, adds a 'Club' settings tab. */
  organizationPanelProps?: OrganizationPanelProps;
  /** The owner's public links: their number for the row, and the screen itself. */
  sharedLinks?: { count: () => Promise<number>; panel: ReactNode };
}

export function SettingsModal({
  isOpen,
  onClose,
  initialTab,
  requestId = 0,
  onSignIn,
  onLogout,
  onRestartTutorial,
  onOpenShortcuts,
  onLeaveFocus,
  onDevLogin,
  onClearDevData,
  appVersion,
  user,
  onUpdateProfile,
  onUploadAvatar,
  onChangePassword,
  onDeleteAccount,
  onDownloadData,
  onManageBilling,
  onUpgrade,
  isLoading: _isLoading = false,
  theme = 'dark',
  gridVisible = false,
  snapEnabled = true,
  gridSize = 10,
  defaultArrowType = 'pass',
  stepDuration = 0.8,
  onToggleGrid,
  onToggleSnap,
  onSetGridSize,
  onSetDefaultArrowType,
  onSetStepDuration,
  arrowDefaults,
  zoneDefaults,
  onSetArrowDefaults,
  onSetZoneDefaults,
  onResetElementDefaults,
  themeMode,
  onSetThemeMode,
  shortcutOverrides = {},
  onSetShortcutOverride,
  onResetShortcutOverrides,
  squad = [],
  isPro = false,
  onAddSquadPlayer,
  onAddSquadPlayers,
  onRemoveSquadPlayer,
  onUpdateSquadPlayer,
  lineupPresets = [],
  onSaveLineupPreset,
  onApplyLineupPreset,
  onEditLineupPreset,
  onRenameLineupPreset,
  onRemoveLineupPreset,
  onSetLineupPresetShortcut,
  teamSettings,
  onUpdateTeam,
  coachingProfile,
  onUpdateCoachingProfile,
  pitchSettings,
  onUpdatePitch,
  onSelectBoard,
  onRotatePitch,
  isPrintMode,
  onTogglePrintMode,
  onExportBoard,
  onImportBoard,
  onManualSave,
  organizationPanelProps,
  lineups,
  sharedLinks,
}: SettingsModalProps) {
  const { t, language, setLanguage } = useTranslation();
  const requestedView = (): View => {
    const view = TAB_VIEW[initialTab ?? 'home'];
    return !user && ACCOUNT_VIEWS.includes(view) ? 'home' : view;
  };
  const [view, setView] = useState<View>(requestedView);
  const [accordion, setAccordion] = useState<'arrows' | 'zones' | 'grid' | 'animation' | 'shortcuts' | null>('arrows');
  const [arrowKind, setArrowKind] = useState<(typeof ARROW_KINDS)[number]>('pass');
  const [showPassword, setShowPassword] = useState(false);
  const coarsePointer = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches;
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Profile form
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Delete account form
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isDownloadingData, setIsDownloadingData] = useState(false);
  const [downloadDataError, setDownloadDataError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editingShortcutId, setEditingShortcutId] = useState<string | null>(null);
  const [squadName, setSquadName] = useState('');
  const [squadNumber, setSquadNumber] = useState('');
  const [squadTeam, setSquadTeam] = useState<Team>('home');
  const [squadGoalkeeper, setSquadGoalkeeper] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [positionGroupName, setPositionGroupName] = useState('');
  const [showBulkSquad, setShowBulkSquad] = useState(false);
  const [bulkSquad, setBulkSquad] = useState('');
  const [bulkSquadError, setBulkSquadError] = useState<string | null>(null);
  const [lineupName, setLineupName] = useState('');
  const [lineupTeam, setLineupTeam] = useState<Team>('home');
  const [editingLineupSlot, setEditingLineupSlot] = useState<number | null>(null);
  const [editingLineupName, setEditingLineupName] = useState('');

  // Jump to the requested screen on every open. Done while rendering, so a
  // reopened panel never shows the previous screen for a frame.
  const openKey = isOpen ? `${initialTab ?? ''}:${requestId}` : null;
  const [shownKey, setShownKey] = useState(openKey);
  const [viaHome, setViaHome] = useState(false);
  const [helpBack, setHelpBack] = useState<(() => void) | null>(null);
  const onHelpDepth = useCallback((back: (() => void) | null) => setHelpBack(() => back), []);
  if (openKey !== shownKey) {
    setShownKey(openKey);
    if (openKey !== null) {
      setView(requestedView());
      setError(null);
      setSuccess(null);
      setDownloadDataError(null);
      setViaHome(false);
    }
  }
  // A section opened straight from the board is one step, not a step inside the account.
  if (isOpen && view === 'home' && !viaHome) setViaHome(true);

  const [linkCount, setLinkCount] = useState<number | null>(null);
  const countLinks = sharedLinks?.count;
  const counting = isOpen && view === 'home' && Boolean(user);
  const countRef = useRef(countLinks);
  countRef.current = countLinks;
  useEffect(() => {
    if (!counting) return;
    let alive = true;
    void countRef.current?.().then((count) => { if (alive) setLinkCount(count); }).catch(() => { if (alive) setLinkCount(null); });
    return () => { alive = false; };
  }, [counting, user?.id]);

  // Back leads from a section to the account first, then closes the panel.
  useLayer(isOpen, onClose);
  useLayer(isOpen && view !== 'home' && viaHome, () => setView('home'));
  useLayer(isOpen && view === 'links', () => setView('konto'));

  // The panel is not modal (the pitch stays usable), but Escape still closes it.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // The list of links is a page under "Account": Escape goes back there first.
      if (view === 'links') setView('konto');
      else onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, view]);

  useEffect(() => {
    if (isOpen) setFullName(user?.full_name || '');
  }, [isOpen, user?.full_name]);

  const [logoProblem, setLogoProblem] = useState<LogoProblem>();
  if (!isOpen) return null;

  const squadLimit = isPro ? PREMIUM_SQUAD_TOTAL_LIMIT : FREE_SQUAD_LIMIT;
  const selectedTeamCount = squad.filter((player) => player.team === squadTeam).length;
  const selectedTeamLimit = isPro ? PREMIUM_SQUAD_PER_TEAM_LIMIT : FREE_SQUAD_LIMIT;
  const canAddToSelectedTeam = squad.length < squadLimit && selectedTeamCount < selectedTeamLimit;
  const lineupList = lineupPresets ?? [];
  const savedLineups = lineupList
    .map((preset, slot) => ({ preset, slot }))
    .filter((entry): entry is { preset: LineupPreset; slot: number } => entry.preset != null);

  const saveNewLineup = () => {
    const name = lineupName.trim();
    if (!name || savedLineups.length >= 50) return;
    const emptySlot = lineupList.findIndex((preset) => preset === null);
    const slot = emptySlot >= 0 ? emptySlot : lineupList.length;
    if (onSaveLineupPreset?.(slot, lineupTeam, name)) setLineupName('');
  };

  const addSingleSquadPlayer = () => {
    const name = squadName.trim();
    const number = Number.parseInt(squadNumber, 10);
    if (!name || !Number.isInteger(number) || number < 1 || number > 99 || !onAddSquadPlayer || !canAddToSelectedTeam) return;
    onAddSquadPlayer(name, number, squadTeam, squadGoalkeeper || number === 1);
    setSquadName('');
    setSquadNumber('');
    setSquadGoalkeeper(false);
  };

  const addBulkSquadPlayers = () => {
    const parsed = parseSquadRoster(bulkSquad, squadTeam, squad);
    const remaining = Math.max(0, Math.min(
      squadLimit - squad.length,
      selectedTeamLimit - selectedTeamCount,
    ));
    const accepted = parsed.players.slice(0, remaining);
    if (accepted.length === 0) {
      setBulkSquadError(t('settings.bulkNoValidPlayers'));
      return;
    }
    if (onAddSquadPlayers) onAddSquadPlayers(accepted);
    else accepted.forEach((player) => onAddSquadPlayer?.(player.name, player.number, player.team, player.isGoalkeeper));
    setBulkSquad('');
    setBulkSquadError(
      parsed.invalidLines.length > 0
        ? t('settings.bulkSkippedLines', { lines: parsed.invalidLines.join(', ') })
        : null,
    );
  };

  const updateCoachingProfile = (patch: Partial<CoachingProfile>) => {
    if (!coachingProfile || !onUpdateCoachingProfile) return;
    onUpdateCoachingProfile({ ...coachingProfile, ...patch });
  };

  const addStaffPreset = () => {
    const name = staffName.trim();
    if (!name || !coachingProfile) return;
    updateCoachingProfile({
      staff: [...coachingProfile.staff, {
        id: globalThis.crypto?.randomUUID?.() ?? `staff-${Date.now()}`,
        name,
        role: staffRole.trim(),
      }],
    });
    setStaffName('');
    setStaffRole('');
  };

  const updateSessionDefaults = (patch: Partial<NonNullable<CoachingProfile['sessionDefaults']>>) => {
    if (!coachingProfile) return;
    updateCoachingProfile({
      sessionDefaults: {
        dateOffsetDays: 1,
        nameTemplate: '',
        venue: '',
        startTime: '',
        microcycleDay: '',
        ...coachingProfile.sessionDefaults,
        ...patch,
      },
    });
  };

  const addPositionGroup = () => {
    const label = positionGroupName.trim();
    if (!label || !coachingProfile) return;
    updateCoachingProfile({
      positionGroups: [...(coachingProfile.positionGroups ?? []), {
        id: globalThis.crypto?.randomUUID?.() ?? `group-${Date.now()}`,
        label,
        playerIds: [],
      }],
    });
    setPositionGroupName('');
  };

  const loadClubLogo = async (file?: File) => {
    if (!file) return;
    const read = await readClubLogo(file);
    setLogoProblem('problem' in read ? read.problem : undefined);
    if ('data' in read) updateCoachingProfile({ logoDataUrl: read.data });
  };

  const currentPlan: Plan = !user
    ? 'guest'
    : user.subscription_tier === 'team'
      ? 'team'
      : isPro
        ? 'pro'
        : 'free';
  const formatShortcutEvent = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const parts: string[] = [];
    if (event.metaKey || event.ctrlKey) parts.push('Cmd');
    if (event.altKey) parts.push(isApplePlatform() ? '⌥' : 'Alt');
    if (event.shiftKey) parts.push('Shift');
    const rawKey = event.key === ' ' ? 'Space' : event.key;
    if (['Control', 'Meta', 'Alt', 'Shift'].includes(rawKey)) return null;
    const key = rawKey.length === 1 ? rawKey.toUpperCase() : rawKey;
    parts.push(key);
    return parts.join('+');
  };
  const shortcutGroups: Array<{
    title: string;
    items: Array<{ id: string; key: string; label: string; customizable?: boolean }>;
  }> = [
    {
      title: t('settings.shortcutGroups.create'),
      items: [
        { id: 'add-home-player', key: 'P', label: t('settings.shortcutItems.playersHome') },
        { id: 'add-away-player', key: 'Shift+P', label: t('settings.shortcutItems.playersAway') },
        { id: 'add-ball', key: 'B', label: t('settings.shortcutItems.ball') },
        { id: 'add-pass-arrow', key: 'A', label: t('settings.shortcutItems.passArrow') },
        { id: 'add-run-arrow', key: 'R', label: t('settings.shortcutItems.runArrow') },
        { id: 'add-shoot-arrow', key: 'S', label: t('settings.shortcutItems.shootArrow') },
        { id: 'add-dribble-arrow', key: 'D', label: t('settings.shortcutItems.dribbleArrow') },
        { id: 'add-zone', key: 'Z', label: t('settings.shortcutItems.zoneRect') },
        { id: 'add-ellipse-zone', key: 'Shift+Z', label: t('settings.shortcutItems.zoneEllipse') },
        { id: 'add-text', key: 'T', label: t('settings.shortcutItems.text') },
        { id: 'add-cone', key: 'K', label: t('settings.shortcutItems.cone') },
        { id: 'add-hoop', key: 'Q', label: t('settings.shortcutItems.hoop') },
      ],
    },
    {
      title: t('settings.shortcutGroups.players'),
      items: [
        { id: 'goalkeeper', key: 'Shift+G', label: t('settings.shortcutItems.goalkeeper') },
        { id: 'toggle-vision', key: 'V', label: t('settings.shortcutItems.vision') },
        { id: 'orientation-handles', key: 'Shift+V', label: t('settings.shortcutItems.orientationHandles') },
        { id: 'reset-orientation', key: 'Alt+0', label: t('settings.shortcutItems.resetOrientation') },
      ],
    },
    {
      title: t('settings.shortcutGroups.selection'),
      items: [
        { id: 'resize-selected-up', key: '+ / Option+=', label: t('settings.shortcutItems.resizeUp'), customizable: false },
        { id: 'resize-selected-down', key: '- / Option+-', label: t('settings.shortcutItems.resizeDown'), customizable: false },
      ],
    },
    {
      title: t('settings.shortcutGroups.workflow'),
      items: [
        { id: 'focus-mode', key: 'F', label: t('settings.shortcutItems.focus') },
        { id: 'toggle-shortcuts', key: '?', label: t('settings.shortcutItems.fullShortcuts') },
      ],
    },
  ];
  const allShortcutItems = shortcutGroups.flatMap((group) => group.items);
  const getEffectiveShortcut = (id: string, fallback: string) => shortcutOverrides[id] ?? fallback;
  const handleShortcutCapture = (id: string, fallback: string, event: React.KeyboardEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isPro || !onSetShortcutOverride) return;
    if (event.key === 'Escape') {
      setEditingShortcutId(null);
      return;
    }
    const nextShortcut = formatShortcutEvent(event);
    if (!nextShortcut) return;
    const duplicate = allShortcutItems.find((item) =>
      item.id !== id && getEffectiveShortcut(item.id, item.key) === nextShortcut
    );
    if (duplicate) {
      setError(t('settings.shortcutDuplicate', { shortcut: nextShortcut, action: duplicate.label }));
      return;
    }
    setError(null);
    onSetShortcutOverride(id, nextShortcut === fallback ? fallback : nextShortcut);
    setEditingShortcutId(null);
    setSuccess(t('settings.shortcutSaved', { shortcut: nextShortcut }));
  };
  const handleResetShortcuts = () => {
    setError(null);
    onResetShortcutOverrides?.();
    setSuccess(t('settings.shortcutResetSuccess'));
  };
  const handleFaqCta = (cta: HelpCta) => {
    switch (cta) {
      case 'pricing':
      case 'signup':
        onUpgrade();
        break;
      case 'teamPanel':
        if (organizationPanelProps && user) setView('klub');
        break;
      case 'billing':
        setView(user ? 'konto' : 'home');
        break;
      case 'save':
        if (onManualSave) {
          setError(null);
          setSuccess(null);
          void onManualSave().then((saved) => {
            if (saved) setSuccess(t('settings.manualSaveSuccess'));
            else setError(t('settings.manualSaveError'));
          });
        }
        break;
      default:
        break;
    }
  };

  const getPlanName = (tier: string) => {
    switch (tier) {
      case 'team': return 'Team';
      case 'pro': return 'Pro';
      default: return 'Free';
    }
  };

  const handleSaveProfile = async () => {
    setError(null);
    setSuccess(null);

    if (!fullName.trim()) {
      setError(t('settings.errors.nameRequired'));
      return;
    }

    setIsSavingProfile(true);
    try {
      await onUpdateProfile({ full_name: fullName.trim() });
      setSuccess(t('settings.success.profile'));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.errors.profileFailed'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    setError(null);
    setSuccess(null);

    if (!currentPassword || !newPassword) {
      setError(t('settings.errors.passwordFields'));
      return;
    }

    if (newPassword.length < 8) {
      setError(t('settings.errors.passwordLength'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t('settings.errors.passwordsMismatch'));
      return;
    }

    setIsSavingPassword(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setSuccess(t('settings.success.password'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.errors.passwordFailed'));
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDownloadData = async () => {
    if (!onDownloadData || isDownloadingData) return;
    setIsDownloadingData(true);
    setDownloadDataError(null);
    try {
      await onDownloadData();
    } catch {
      setDownloadDataError(t('settings.errors.downloadDataFailed'));
    } finally {
      setIsDownloadingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    setError(null);

    if (deleteConfirmText !== 'DELETE') {
      setError(t('settings.errors.typeDelete'));
      return;
    }

    setIsDeletingAccount(true);
    try {
      await onDeleteAccount();
      // Modal will close automatically after account deletion
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.errors.deleteFailed'));
      setIsDeletingAccount(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadAvatar) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError(t('settings.errors.imageFile'));
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError(t('settings.errors.imageSize'));
      return;
    }

    setIsUploadingAvatar(true);
    setError(null);
    try {
      const avatarUrl = await onUploadAvatar(file);
      if (avatarUrl) {
        const versioned = avatarUrl.startsWith('data:') ? avatarUrl : `${avatarUrl.split('?')[0]}?v=${Date.now()}`;
        await onUpdateProfile({ avatar_url: versioned });
        setSuccess(t('settings.success.avatar'));
      } else {
        setError(t('settings.errors.avatarFailed'));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.errors.avatarFailed'));
    } finally {
      setIsUploadingAvatar(false);
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const go = (next: View) => {
    setView(next);
    setError(null);
    setSuccess(null);
  };
  const initials = user?.full_name?.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    || user?.email[0]?.toUpperCase() || '?';
  const planName = getPlanName(user?.subscription_tier || 'free');
  const sections = ([
    ['konto', t('settingsPanel.account'), t('settingsPanel.accountSub')],
    ['links', t('sharedLinks.title'), t('sharedLinks.sub')],
    ['klub', t('settingsPanel.club'), t('settingsPanel.clubSub')],
    ['edytor', t('settingsPanel.editor'), t('settingsPanel.editorSub')],
    ['trening', t('settingsPanel.training'), t('settingsPanel.trainingSub')],
    ['pomoc', t('settingsPanel.help'), t('settingsPanel.helpSub')],
  ] as const).filter(([id]) => (user || !ACCOUNT_VIEWS.includes(id)) && (id !== 'links' || sharedLinks));
  const title = view === 'home'
    ? t('settingsPanel.title')
    : view === 'squad'
      ? t('settingsPanel.squadAndKits')
      : view === 'pitch'
        ? t('settings.pitch')
        : sections.find(([id]) => id === view)?.[1] ?? t('settingsPanel.title');

  const boardBackup = (onExportBoard || onImportBoard) && (
    <div className={card}>
      <p className="mb-2 text-sm font-semibold text-text">{t('settingsPanel.boardBackup')}</p>
      <div className="grid grid-cols-2 gap-2">
        {onExportBoard && (
          <button type="button" onClick={() => onExportBoard()} className={quietButton}>{t('settings.exportBoard')}</button>
        )}
        {onImportBoard && (
          <label className={`${quietButton} flex cursor-pointer items-center justify-center text-center`}>
            {t('settings.importBoard')}
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const input = e.currentTarget;
                if (!file) return;
                setError(null);
                setSuccess(null);
                const ok = await onImportBoard(file);
                if (ok) setSuccess(t('settings.importSuccess'));
                else setError(t('settings.importInvalid'));
                input.value = '';
              }}
            />
          </label>
        )}
      </div>
      <p className="mt-2 text-xs text-muted">{t('settings.importWarning')}</p>
    </div>
  );

  const toggleAccordion = (next: NonNullable<typeof accordion>) => setAccordion((open) => (open === next ? null : next));
  const arrowLabel = (kind: string) => t(`settings.arrow${kind[0].toUpperCase()}${kind.slice(1)}`);
  const headOptions = HEADS.map((head) => ({
    value: head,
    label: t(`inspector.arrow.head${head[0].toUpperCase()}${head.slice(1)}`),
  }));

  const sessionDefaults = coachingProfile?.sessionDefaults;
  const dateOffset = sessionDefaults?.dateOffsetDays ?? 1;
  const autoDate = isAutoSessionDate(sessionDefaults);
  const nextSessionDate = newSessionDate(sessionDefaults);
  const nextSessionName = planNameFromTemplate(sessionDefaults?.nameTemplate, t('projects.defaultSessionNameWithDate'));
  // Values saved before the chips existed (0–30 days) stay selectable.
  const dayChoices = [0, 1, 2, ...(dateOffset > 2 ? [dateOffset] : [])];
  const dayLabel = (days: number) => days === 0
    ? t('settingsPanel.today')
    : days === 1
      ? t('settingsPanel.tomorrow')
      : days === 2
        ? t('settingsPanel.dayAfter')
        : t('settingsPanel.inDays', { count: days });

  return (
    <div
      data-tour="settings-modal"
      role="dialog"
      aria-labelledby="settings-modal-title"
      className="fixed inset-x-0 bottom-0 top-12 z-[45] flex flex-col overflow-hidden border border-border bg-surface shadow-2xl print:hidden md:inset-x-auto md:bottom-3 md:right-3 md:top-[56px] md:w-[384px] md:rounded-2xl md:[@media(pointer:coarse)]:w-[400px]"
    >
      <div className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border px-3">
        <h2 id="settings-modal-title" className="min-w-0 flex-1 truncate pl-1 text-lg font-extrabold uppercase italic text-text">{title}</h2>
        {view === 'home'
          ? <CloseButton onClick={onClose} aria-label={t('settings.close')} />
          : view === 'pomoc' && helpBack ? <CloseButton back={t('topbar.help')} onClick={helpBack} data-testid="help-back" />
          : <CloseButton back={t(view === 'links' ? 'settingsPanel.account' : 'common.account')} onClick={() => go(view === 'links' ? 'konto' : 'home')} data-testid="settings-back" />}
      </div>

      <div key={view} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4" data-testid={`settings-view-${view}`}>
        {error && <div role="alert" className="rounded-xl border border-red-500/50 bg-red-500/20 p-3 text-sm text-red-400">{error}</div>}
        {success && <div role="status" className="rounded-xl border border-green-500/50 bg-green-500/20 p-3 text-sm text-green-500">{success}</div>}

        {view === 'home' && (
          <>
            {user ? (
              <button type="button" onClick={() => go('konto')} data-testid="settings-account-card"
                className="flex w-full items-center gap-3 rounded-2xl bg-surface2 p-3 text-left">
                <Avatar url={user.avatar_url} initials={initials} className="h-12 w-12 bg-accent/20 text-accent" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold text-text">{user.full_name || user.email}</span>
                  <span className="block truncate text-xs text-muted">{user.email}</span>
                </span>
                <span className="rounded-lg bg-accent/15 px-2 py-1 text-xs font-semibold text-accent">{planName}</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-2xl bg-surface2 p-4">
                <p className="text-base font-semibold text-text">{t('settingsPanel.guestTitle')}</p>
                <p className="text-sm text-muted">{t('settingsPanel.guestText')}</p>
                {onSignIn && <button type="button" onClick={onSignIn} className={`${primaryButton} w-full`}>{t('settingsPanel.guestCta')}</button>}
              </div>
            )}

            <div className={`${card} space-y-2`}>
              <p className="text-xs text-muted">{t('settings.theme')}</p>
              <SegmentedControl
                ariaLabel={t('settings.theme')}
                value={themeMode ?? (theme === 'dark' ? 'dark' : 'light')}
                onChange={(mode) => onSetThemeMode?.(mode)}
                options={[
                  { value: 'light', label: t('settings.light') },
                  { value: 'dark', label: t('settings.dark') },
                  { value: 'system', label: t('settings.system') },
                ]}
              />
              <p className="pt-1 text-xs text-muted">{t('common.language')}</p>
              <SegmentedControl
                ariaLabel={t('common.language')}
                value={language}
                onChange={(next) => setLanguage(next)}
                options={LANGUAGES.map((code) => ({ value: code, label: t(`languages.${code}`) }))}
              />
            </div>

            <nav aria-label={t('settingsPanel.title')} className="space-y-1.5">
              {sections.map(([id, label, sub]) => (
                <button key={id} type="button" onClick={() => go(id)} data-testid={`settings-section-${id}`}
                  className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface2 px-4 py-2 text-left">
                  <svg className="h-6 w-6 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SECTION_ICONS[id]} /></svg>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-text">{label}</span>
                    <span className="block text-xs text-muted">{sub}</span>
                  </span>
                  {id === 'links' && Boolean(linkCount) && <span className="text-sm font-semibold text-muted" data-testid="settings-links-count">{linkCount}</span>}
                  <span aria-hidden="true" className="text-muted">›</span>
                </button>
              ))}
            </nav>

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => go('squad')} data-testid="settings-section-squad" className={quietButton}>{t('settingsPanel.squadAndKits')}</button>
              <button type="button" onClick={() => go('pitch')} data-testid="settings-section-pitch" className={quietButton}>{t('settings.pitch')}</button>
            </div>

            {!user && boardBackup}

            {onDevLogin && (
              <div className={card}>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-yellow-500">{t('topbar.devTestLogin')}</p>
                <div className="flex gap-1.5">
                  {([
                    ['guest', t('topbar.devGuest')], ['free', t('topbar.devFree')],
                    ['pro', t('topbar.devSolo')], ['team', t('topbar.devTeam')],
                  ] as const).map(([tier, label]) => (
                    <button key={tier} type="button" onClick={() => onDevLogin(tier)}
                      className="min-h-11 flex-1 rounded-lg border border-border px-1 text-[11px] text-muted hover:text-text">{label}</button>
                  ))}
                </div>
                {onClearDevData && (
                  <button type="button" onClick={onClearDevData}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-dashed border-red-500/50 text-[11px] text-red-400">{t('topbar.clearDevData')}</button>
                )}
              </div>
            )}

            {user && onLogout && (
              <button type="button" onClick={onLogout} className="min-h-11 w-full text-sm font-medium text-muted hover:text-text">{t('topbar.logOut')}</button>
            )}
          </>
        )}

        {view === 'links' && user && sharedLinks?.panel}

        {view === 'konto' && user && (
          <>
            <div className="flex items-center gap-4">
              <Avatar url={user.avatar_url} initials={initials} className="h-20 w-20 bg-accent/20 text-2xl text-accent" />
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" data-testid="settings-avatar-input" />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploadingAvatar || !onUploadAvatar}
                className={`${quietButton} disabled:opacity-50`}>
                {isUploadingAvatar ? t('settings.uploading') : t('settings.uploadPhoto')}
              </button>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">{t('settings.fullName')}</span>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder={t('settings.yourName')} className={textInput} />
            </label>
            {fullName !== (user.full_name || '') && (
              <button type="button" onClick={handleSaveProfile} disabled={isSavingProfile} className={`${primaryButton} w-full`}>
                {isSavingProfile ? t('settings.saving') : t('settings.saveChanges')}
              </button>
            )}
            <div>
              <p className="text-xs text-muted">{t('auth.email')}</p>
              <p className="break-all text-sm text-text">{user.email}</p>
              <p className="text-xs text-muted">{t('settings.emailReadonly')}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface2 p-4">
              <div className="min-w-[150px] flex-1">
                <p className="text-base font-semibold text-text">{t('settings.plan')} {planName}</p>
                <p className="text-xs text-muted">
                  {user.subscription_expires_at
                    ? t('settings.renewsOn', { date: new Date(user.subscription_expires_at).toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' }) })
                    : user.subscription_tier === 'free' ? t('settingsPanel.planFreeText') : t('settings.billingPortalHint')}
                </p>
              </div>
              {user.subscription_tier === 'free'
                ? <button type="button" onClick={onUpgrade} className={primaryButton}>{t('topbar.upgradePro')}</button>
                : <button type="button" onClick={onManageBilling} className={quietButton}>{t('settings.openBillingPortal')}</button>}
            </div>

            <Row label={t('settings.changePassword')} open={showPassword} onClick={() => setShowPassword((open) => !open)} testId="settings-password-toggle" />
            {showPassword && (
              <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void handleChangePassword(); }}>
                <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder={t('settings.currentPassword')} aria-label={t('settings.currentPassword')} className={textInput} />
                <input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t('settings.newPasswordPlaceholder')} aria-label={t('settings.newPassword')} className={textInput} />
                <input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={t('settings.confirmNewPassword')} aria-label={t('settings.confirmNewPassword')} className={textInput} />
                <button type="submit" disabled={isSavingPassword || !currentPassword || !newPassword || !confirmPassword} className={`${primaryButton} w-full`}>
                  {isSavingPassword ? t('settings.changing') : t('settings.changePassword')}
                </button>
              </form>
            )}

            {boardBackup}

            {onDownloadData && (
              <div className={card} data-testid="settings-download-data">
                <button
                  type="button"
                  onClick={() => { void handleDownloadData(); }}
                  disabled={isDownloadingData}
                  className={`${quietButton} w-full disabled:opacity-50`}
                  data-testid="settings-download-data-button"
                >
                  {isDownloadingData ? t('settings.downloadingData') : t('settings.downloadData')}
                </button>
                <p className="mt-2 text-xs text-muted">{t('settings.downloadDataHint')}</p>
                {downloadDataError && <p role="alert" className="mt-2 text-xs text-red-400">{downloadDataError}</p>}
              </div>
            )}

            <div className="flex justify-between gap-2">
              {onLogout && <button type="button" onClick={onLogout} className="min-h-11 text-sm font-medium text-text">{t('topbar.logOut')}</button>}
              <button type="button" onClick={() => setShowDeleteConfirm((open) => !open)} aria-expanded={showDeleteConfirm}
                className="ml-auto min-h-11 text-sm font-medium text-red-400">{t('settings.deleteAccount')}</button>
            </div>
            {showDeleteConfirm && (
              <div className="space-y-3 rounded-2xl border border-red-500/50 p-3">
                <p className="text-sm text-red-400">{t('settings.deleteWarning')}</p>
                <input type="text" value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} placeholder="DELETE" aria-label={t('settings.typeDelete')} className={textInput} />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleDeleteAccount} disabled={isDeletingAccount || deleteConfirmText !== 'DELETE'}
                    className="min-h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-40">
                    {isDeletingAccount ? t('settings.deleting') : t('settings.deleteMyAccount')}
                  </button>
                  <button type="button" onClick={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); setError(null); }} className={quietButton}>{t('confirm.cancel')}</button>
                </div>
              </div>
            )}
          </>
        )}

        {view === 'klub' && user && (
          <>
            {coachingProfile && onUpdateCoachingProfile && (
              <div className="space-y-4">
                  <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3">
                    <div>
                      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-md border border-border bg-surface2">
                        {coachingProfile.logoDataUrl ? (
                          <img src={coachingProfile.logoDataUrl} alt="" data-testid="coaching-club-logo-preview" className="h-full w-full object-contain p-2" />
                        ) : (
                          <span className="text-xs text-muted">{t('settings.clubLogo')}</span>
                        )}
                      </div>
                      {isPro && (
                        <>
                          <label className="mt-2 block cursor-pointer text-center text-xs font-medium text-accent hover:underline">
                            {t(coachingProfile.logoDataUrl ? 'settings.changeLogo' : 'settings.addLogo')}
                            <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-testid="coaching-club-logo-input" className="sr-only"
                              onChange={(event) => { void loadClubLogo(event.target.files?.[0]); event.target.value = ''; }} />
                          </label>
                          {coachingProfile.logoDataUrl && (
                            <button type="button" data-testid="coaching-club-logo-remove" className="mt-2 block w-full text-center text-xs font-medium text-muted hover:text-red-400"
                              onClick={() => updateCoachingProfile({ logoDataUrl: undefined })}>
                              {t('settings.removeLogo')}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    <label className="block self-center">
                      <span className="mb-1.5 block text-xs font-medium text-muted">{t('settings.clubName')}</span>
                      <input
                        data-testid="coaching-club-name"
                        value={coachingProfile.clubName}
                        onChange={(event) => updateCoachingProfile({ clubName: event.target.value })}
                        placeholder={t('settings.clubNamePlaceholder')}
                        className="h-11 w-full rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent"
                      />
                      <p className="mt-2 text-xs text-muted">{t(isPro ? 'settings.logoHint' : 'settings.logoPro')}</p>
                      {logoProblem && <p role="alert" className="mt-1 text-xs text-red-400">{t(`settings.logoProblem.${logoProblem}`)}</p>}
                    </label>
                  </div>

                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-text">{t('settings.staffPresets')}</h4>
                        <p className="mt-0.5 text-xs text-muted">{t('settings.staffPresetsHint')}</p>
                      </div>
                      <span className="text-xs text-muted">{coachingProfile.staff.length}</span>
                    </div>
                    <div className="space-y-2">
                      {coachingProfile.staff.map((member) => (
                        <div key={member.id} className="flex items-center gap-3 border-b border-border/70 py-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                            {member.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-text">{member.name}</p>
                            <p className="truncate text-xs text-muted">{member.role || t('settings.staffRoleFallback')}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateCoachingProfile({ staff: coachingProfile.staff.filter((item) => item.id !== member.id) })}
                            className="h-8 w-8 text-lg text-muted hover:text-red-400"
                            aria-label={t('settings.removeStaff', { name: member.name })}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <input data-testid="coaching-staff-name" value={staffName} onChange={(event) => setStaffName(event.target.value)} placeholder={t('settings.staffName')} className="h-11 min-w-[130px] flex-1 rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent" />
                      <input data-testid="coaching-staff-role" value={staffRole} onChange={(event) => setStaffRole(event.target.value)} placeholder={t('settings.staffRole')} className="h-11 min-w-[130px] flex-1 rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent" />
                      <button type="button" data-testid="coaching-staff-add" onClick={addStaffPreset} disabled={!staffName.trim()} className="h-10 rounded-md bg-accent px-4 text-sm font-semibold text-bg disabled:opacity-40">{t('settings.addStaff')}</button>
                    </div>
                  </div>
              </div>
            )}
            {organizationPanelProps && (
              <div className="border-t border-border pt-4">
                <h3 className="mb-2 text-sm font-semibold text-text">{t('settingsPanel.coachAccess')}</h3>
                <OrganizationPanel {...organizationPanelProps} />
              </div>
            )}
          </>
        )}

        {view === 'edytor' && (
          <>
            {arrowDefaults && onSetArrowDefaults && (
              <>
                <Row label={t('settings.arrowDefaults')} open={accordion === 'arrows'} onClick={() => toggleAccordion('arrows')} testId="settings-acc-arrows" />
                {accordion === 'arrows' && (
                  <div className="space-y-3 px-1">
                    <SegmentedControl
                      ariaLabel={t('settings.arrowDefaults')}
                      value={arrowKind}
                      onChange={setArrowKind}
                      options={ARROW_KINDS.map((kind) => ({ value: kind, label: arrowLabel(kind) }))}
                    />
                    <div data-testid="arrow-default-color-palette">
                      <ColorSwatchRow
                        colors={[...SHARED_COLORS]}
                        value={arrowDefaults.color?.[arrowKind] ?? '#1a1a1a'}
                        onChange={(color) => onSetArrowDefaults({ color: { ...(arrowDefaults.color ?? {}), [arrowKind]: color } })}
                        size={32}
                      />
                    </div>
                    <label className="flex items-center gap-3 text-sm text-text">
                      <span className="w-20 shrink-0">{t('inspector.zone.borderWidth')}</span>
                      <input type="range" min={1} max={12} value={arrowDefaults.strokeWidth[arrowKind]}
                        onChange={(event) => onSetArrowDefaults({ strokeWidth: { ...arrowDefaults.strokeWidth, [arrowKind]: Number(event.target.value) } })}
                        className="h-11 min-w-0 flex-1 accent-accent" data-testid="arrow-default-width" />
                      <span className="w-10 text-right tabular-nums text-muted">{arrowDefaults.strokeWidth[arrowKind]}px</span>
                    </label>
                    <div>
                      <p className="mb-1 text-xs text-muted">{t('inspector.arrow.startHead')}</p>
                      <SegmentedControl ariaLabel={t('inspector.arrow.startHead')} value={arrowDefaults.startHead}
                        onChange={(head) => onSetArrowDefaults({ startHead: head })} options={headOptions} />
                    </div>
                    <div>
                      <p className="mb-1 text-xs text-muted">{t('inspector.arrow.endHead')}</p>
                      <SegmentedControl ariaLabel={t('inspector.arrow.endHead')} value={arrowDefaults.endHead}
                        onChange={(head) => onSetArrowDefaults({ endHead: head })} options={headOptions} />
                    </div>
                    <SettingRow
                      label={t('settingsPanel.defaultOnClick')}
                      description={t('settings.defaultArrowHint')}
                      control={<Toggle checked={defaultArrowType === arrowKind} onChange={() => onSetDefaultArrowType?.(arrowKind)} ariaLabel={t('settingsPanel.defaultOnClick')} />}
                    />
                  </div>
                )}
              </>
            )}

            {zoneDefaults && onSetZoneDefaults && (
              <>
                <Row label={t('settings.zoneDefaults')} open={accordion === 'zones'} onClick={() => toggleAccordion('zones')} testId="settings-acc-zones" />
                {accordion === 'zones' && (
                  <div className="space-y-3 px-1">
                    <div data-testid="zone-default-color-palette">
                      <ColorSwatchRow
                        colors={[...SHARED_COLORS]}
                        value={zoneDefaults.fillColor}
                        onChange={(color) => onSetZoneDefaults({ fillColor: color, borderColor: color })}
                        size={32}
                      />
                    </div>
                    <SegmentedControl
                      ariaLabel={t('inspector.zone.borderStyle')}
                      value={zoneDefaults.borderStyle}
                      onChange={(borderStyle) => onSetZoneDefaults({ borderStyle })}
                      options={[
                        { value: 'solid', label: t('inspector.zone.solid') },
                        { value: 'dashed', label: t('inspector.zone.dashed') },
                        { value: 'none', label: t('inspector.zone.none') },
                      ]}
                    />
                    <Slider label={t('settings.zoneOpacity')} value={Math.round(zoneDefaults.opacity * 100)} min={10} max={100}
                      format={(v) => `${v}%`} onChange={(v) => onSetZoneDefaults({ opacity: v / 100 })} />
                    <Slider label={t('inspector.zone.borderWidth')} value={zoneDefaults.borderWidth} min={1} max={8}
                      disabled={zoneDefaults.borderStyle === 'none'} format={(v) => `${v}px`} onChange={(v) => onSetZoneDefaults({ borderWidth: v })} />
                    <SettingRow
                      label={t('inspector.zone.corners')}
                      control={<Toggle checked={zoneDefaults.showCorners} onChange={() => onSetZoneDefaults({ showCorners: !zoneDefaults.showCorners })} ariaLabel={t('inspector.zone.corners')} />}
                    />
                  </div>
                )}
              </>
            )}

            <Row label={t('settingsPanel.grid')} open={accordion === 'grid'} onClick={() => toggleAccordion('grid')} testId="settings-acc-grid" />
            {accordion === 'grid' && (
              <div className="space-y-2 px-1">
                <SettingRow label={t('settings.showGrid')} control={<Toggle checked={gridVisible} onChange={() => onToggleGrid?.()} ariaLabel={t('settings.showGrid')} />} />
                <SettingRow label={t('settings.snapGrid')} control={<Toggle checked={snapEnabled} onChange={() => onToggleSnap?.()} ariaLabel={t('settings.snapGrid')} />} />
                <Slider label={t('settings.gridDensity')} value={gridSize} min={5} max={40} step={5}
                  format={(value) => t('settings.pixelsValue', { value })} onChange={(value) => onSetGridSize?.(value)} />
              </div>
            )}

            <Row label={t('settingsPanel.animation')} open={accordion === 'animation'} onClick={() => toggleAccordion('animation')} testId="settings-acc-animation" />
            {accordion === 'animation' && (
              <div className="px-1">
                <Slider label={t('settings.defaultStepDuration')} value={stepDuration} min={0.2} max={4} step={0.1}
                  format={(value) => t('settings.secondsValue', { value: value.toFixed(1) })} onChange={(value) => onSetStepDuration?.(value)} />
              </div>
            )}

            {!coarsePointer && (
              <>
                <Row label={t('settings.keyboardShortcuts')} open={accordion === 'shortcuts'} onClick={() => toggleAccordion('shortcuts')} testId="settings-acc-shortcuts" />
                {accordion === 'shortcuts' && (
                  <div className="px-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs text-muted mt-1">{t('settings.shortcutCustomizationHint')}</p>
                </div>
                <button
                  type="button"
                  onClick={handleResetShortcuts}
                  disabled={!isPro || !onResetShortcutOverrides}
                  className="px-3 py-1.5 rounded-md bg-surface2 border border-border text-sm text-text hover:border-accent hover:text-accent transition-colors"
                >
                  {t('settings.resetShortcuts')}
                </button>
              </div>

              <div className="space-y-5">
                {shortcutGroups.map((group) => (
                  <section key={group.title}>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">{group.title}</h4>
                    <div className="rounded-lg border border-border overflow-hidden">
                      {group.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-4 px-3 py-2 border-b border-border last:border-b-0">
                          <span className="text-sm text-text">{item.label}</span>
                          {item.customizable === false ? (
                            <kbd className="px-1.5 py-0.5 rounded border border-border bg-surface2 text-xs font-mono whitespace-nowrap text-muted">
                              {item.key}
                            </kbd>
                          ) : <button
                            type="button"
                            onClick={() => {
                              if (!isPro || !onSetShortcutOverride) {
                                setError(t('settings.shortcutProOnly'));
                                return;
                              }
                              setError(null);
                              setEditingShortcutId(item.id);
                            }}
                            onKeyDown={(event) => editingShortcutId === item.id && handleShortcutCapture(item.id, item.key, event)}
                            className={`px-1.5 py-0.5 rounded border text-xs font-mono whitespace-nowrap transition-colors ${
                              editingShortcutId === item.id
                                ? 'bg-accent/10 border-accent text-accent'
                                : 'bg-surface2 border-border text-muted hover:border-accent hover:text-accent'
                            }`}
                            aria-label={t('settings.editShortcutAria', { action: item.label })}
                          >
                            {editingShortcutId === item.id ? t('settings.shortcutPressKeys') : getEffectiveShortcut(item.id, item.key)}
                          </button>}
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
                  </div>
                )}
              </>
            )}

            {onResetElementDefaults && (
              <button type="button" onClick={onResetElementDefaults} className="min-h-11 w-full text-sm font-medium text-muted hover:text-accent">
                {t('settings.resetDefaults')}
              </button>
            )}
          </>
        )}

        {view === 'trening' && user && coachingProfile && onUpdateCoachingProfile && (
          <>
            <p className="text-sm text-muted">{t('settingsPanel.sessionHint')}</p>
            <div>
              <p className="mb-1.5 text-xs text-muted">{t('settingsPanel.sessionDate')}</p>
              <SegmentedControl
                ariaLabel={t('settingsPanel.sessionDate')}
                value={autoDate ? 'auto' : String(dateOffset)}
                onChange={(days) => updateSessionDefaults(days === 'auto'
                  ? { dateAuto: true, dateOffsetDays: 1 }
                  : { dateAuto: false, dateOffsetDays: Number(days) })}
                options={[
                  { value: 'auto', label: t('settingsPanel.auto') },
                  ...dayChoices.map((days) => ({ value: String(days), label: dayLabel(days) })),
                ]}
              />
            </div>
            <div className="grid grid-cols-[130px_minmax(0,1fr)] gap-2">
              <label className="block">
                <span className="mb-1.5 block text-xs text-muted">{t('settings.sessionStartTime')}</span>
                <input type="time" data-testid="session-default-time" value={sessionDefaults?.startTime ?? ''} onChange={(event) => updateSessionDefaults({ startTime: event.target.value })} className={textInput} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs text-muted">{t('settings.sessionVenue')}</span>
                <input data-testid="session-default-venue" value={sessionDefaults?.venue ?? ''} onChange={(event) => updateSessionDefaults({ venue: event.target.value })} className={textInput} />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">{t('settings.sessionNameTemplate')}</span>
              <input value={sessionDefaults?.nameTemplate ?? ''} onChange={(event) => updateSessionDefaults({ nameTemplate: event.target.value })} placeholder={t('settings.sessionNameTemplatePlaceholder')} className={textInput} />
            </label>
            <div className="rounded-2xl bg-accent/10 p-4" data-testid="session-default-preview">
              <p className="text-xs text-muted">{t('settingsPanel.nextSession')}</p>
              <p className="text-base font-semibold text-text">{nextSessionName}</p>
              <p className="text-sm text-text">
                {[nextSessionDate.toLocaleDateString(language, { weekday: 'long' }), sessionDefaults?.startTime, sessionDefaults?.venue].filter(Boolean).join(', ')}
              </p>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-xs text-muted">{t('settings.sessionMicrocycleDay')}</span>
              <input value={sessionDefaults?.microcycleDay ?? ''} onChange={(event) => updateSessionDefaults({ microcycleDay: event.target.value })} placeholder="MD +2" className={textInput} />
            </label>
                  <div className="border-t border-border pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <div><h4 className="text-sm font-semibold text-text">{t('settings.positionGroups')}</h4><p className="mt-1 text-xs text-muted">{t('settings.positionGroupsHint')}</p></div>
                      <span className="text-xs text-muted">{coachingProfile.positionGroups?.length ?? 0}</span>
                    </div>
                    <div className="mt-3 space-y-3">
                      {(coachingProfile.positionGroups ?? []).map((group) => (
                        <div key={group.id} className="rounded-md border border-border bg-surface2 p-3">
                          <div className="flex items-center gap-2">
                            <input value={group.label} onChange={(event) => updateCoachingProfile({ positionGroups: (coachingProfile.positionGroups ?? []).map((item) => item.id === group.id ? { ...item, label: event.target.value } : item) })} className="h-9 min-w-0 flex-1 bg-transparent text-sm font-semibold text-text outline-none" />
                            <button type="button" onClick={() => updateCoachingProfile({ positionGroups: (coachingProfile.positionGroups ?? []).filter((item) => item.id !== group.id) })} className="h-8 w-8 text-lg text-muted hover:text-red-400" aria-label={t('settings.removePositionGroup', { name: group.label })}>×</button>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {squad.map((player) => {
                              const selected = group.playerIds.includes(player.id);
                              return <button key={player.id} type="button" aria-pressed={selected} onClick={() => updateCoachingProfile({ positionGroups: (coachingProfile.positionGroups ?? []).map((item) => item.id === group.id ? { ...item, playerIds: selected ? item.playerIds.filter((id) => id !== player.id) : [...item.playerIds, player.id] } : item) })} className={`rounded-full border px-2.5 py-1 text-xs ${selected ? 'border-accent bg-accent/15 text-accent' : 'border-border text-muted hover:border-accent hover:text-text'}`}>{player.number}. {player.name}</button>;
                            })}
                            {squad.length === 0 && <span className="text-xs text-muted">{t('settingsPanel.groupsEmptySquad')}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input value={positionGroupName} onChange={(event) => setPositionGroupName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') addPositionGroup(); }} placeholder={t('settings.positionGroupPlaceholder')} className="h-10 min-w-0 flex-1 rounded-md border border-border bg-surface2 px-3 text-sm text-text outline-none focus:border-accent" />
                      <button type="button" onClick={addPositionGroup} disabled={!positionGroupName.trim()} className="h-10 rounded-md bg-accent px-4 text-sm font-semibold text-bg disabled:opacity-40">{t('settings.addPositionGroup')}</button>
                    </div>
                  </div>
          </>
        )}

        {view === 'squad' && (
          <>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-text">{t('settings.squadRoster')}</h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted/60">{t('settings.playersCount', { count: squad.length, max: squadLimit })}</span>
                </div>
              </div>

              {coachingProfile && onUpdateCoachingProfile && (
                <div className="p-4 bg-surface2 border border-border rounded-lg space-y-3" data-testid="my-team">
                  <label className="block text-xs font-medium text-muted">
                    {t('myTeam.name')}
                    <input data-testid="my-team-name" maxLength={40} value={coachingProfile.teamName ?? ''} placeholder={t('myTeam.defaultName')}
                      onChange={(event) => updateCoachingProfile({ teamName: event.target.value })} className={textInput} />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[0, 1].map((i) => (
                      <label key={i} className="block text-xs font-medium text-muted">
                        {t(i ? 'myTeam.squad2' : 'myTeam.squad1')}
                        <input data-testid={`my-team-lineup-${i + 1}`} maxLength={40} value={coachingProfile.lineupNames?.[i] ?? ''}
                          placeholder={t(i ? 'myTeam.lineup2' : 'myTeam.lineup1')} disabled={i === 1 && !isPro}
                          onChange={(event) => {
                            const lineupNames: [string, string] = [coachingProfile.lineupNames?.[0] ?? '', coachingProfile.lineupNames?.[1] ?? ''];
                            lineupNames[i] = event.target.value;
                            updateCoachingProfile({ lineupNames });
                          }} className={textInput} />
                      </label>
                    ))}
                  </div>
                  {lineups && (
                    <div className="flex flex-wrap items-center gap-2" data-testid="club-lineups">
                      {lineups.names.length > 2 && ([0, 1] as const).map((side) => (
                        <label key={side} className="flex items-center gap-1.5 text-xs font-medium text-muted">
                          {t(side ? 'club.awaySide' : 'club.homeSide')}
                          <select className={textInput} value={lineups.shown[side]} onChange={(event) => {
                            const pair: [number, number] = [...lineups.shown];
                            pair[side] = Number(event.target.value);
                            // Picking the other side's squad swaps them.
                            if (pair[0] === pair[1]) pair[1 - side] = lineups.shown[side];
                            lineups.onShow(pair);
                          }}>
                            {lineups.names.map((name, index) => <option key={index} value={index + 1}>{name}</option>)}
                          </select>
                        </label>
                      ))}
                      <button type="button" className="h-9 rounded-lg border border-border px-3 text-sm font-semibold text-text" onClick={lineups.onAdd}>
                        {t('club.addLineup')}
                      </button>
                      {lineups.names.length > 2 && (
                        <select className={textInput} value="" aria-label={t('club.removeLineup')}
                          onChange={(event) => lineups.onRemove(Number(event.target.value))}>
                          <option value="" disabled>{t('club.removeLineup')}</option>
                          {lineups.names.map((name, index) => <option key={index} value={index + 1}>{name}</option>)}
                        </select>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-muted">{t('myTeam.hint')}</p>
                </div>
              )}

              {!isPro && (
                <div className="p-4 bg-accent/10 border border-accent/20 rounded-lg">
                  <p className="text-sm font-medium text-accent mb-1">⭐ {t('settings.proFeature')}</p>
                  <p className="text-xs text-muted">
                    {t('settings.squadFreeHint')}
                  </p>
                  <button
                    onClick={onUpgrade}
                    className="mt-3 px-3 py-1.5 bg-accent hover:bg-accent-hover text-[#062016] text-xs font-medium rounded-md transition-colors"
                  >
                    {t('settings.upgradeProArrow')}
                  </button>
                </div>
              )}

              {!canAddToSelectedTeam && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <p className="text-sm text-yellow-600 dark:text-yellow-400">
                    ⭐ {t(isPro ? 'settings.squadFull' : 'settings.squadFullFree')}
                  </p>
                </div>
              )}
              <div className="space-y-3 rounded-md border border-border p-3" data-testid="lineup-library">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-text">{t('settings.savedLineups')}</h4>
                    <p className="text-xs text-muted">{t('settings.savedLineupsHint', { shortcuts: formatOptionShortcutRange(1, 9) })}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{savedLineups.length}/50</span>
                </div>

                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    saveNewLineup();
                  }}
                >
                  <input
                    value={lineupName}
                    onChange={(event) => setLineupName(event.target.value)}
                    placeholder={t('settings.lineupNamePlaceholder')}
                    className="min-w-[160px] flex-1 rounded-md border border-border bg-surface2 px-3 py-2 text-sm text-text placeholder-muted focus:outline-none focus:ring-2 focus:ring-accent"
                    data-testid="lineup-name-input"
                  />
                  <select
                    value={lineupTeam}
                    onChange={(event) => setLineupTeam(event.target.value as Team)}
                    className="rounded-md border border-border bg-surface2 px-2 py-2 text-sm text-text"
                    aria-label={t('settings.lineupTeam')}
                  >
                    {(['home', 'away', 'team3', 'team4'] as Team[]).map((team) => (
                      <option key={team} value={team}>
                        {teamSettings?.[team]?.name || t(`teamsPanel.${team === 'home' ? 'team1' : team === 'away' ? 'team2' : team}`)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!lineupName.trim() || savedLineups.length >= 50}
                    className="rounded-md bg-accent px-3 py-2 text-sm font-semibold text-[#062016] disabled:opacity-40"
                    data-testid="lineup-save-new"
                  >
                    {t('settings.saveCurrentLineup')}
                  </button>
                </form>

                {savedLineups.length === 0 ? (
                  <p className="rounded-md bg-surface2 px-3 py-4 text-center text-xs text-muted">{t('settings.noSavedLineups')}</p>
                ) : (
                  <div className="max-h-64 space-y-2 overflow-y-auto">
                    {savedLineups.map(({ preset, slot }) => {
                      const teamName = teamSettings?.[preset.team]?.name || t(`teamsPanel.${preset.team === 'home' ? 'team1' : preset.team === 'away' ? 'team2' : preset.team}`);
                      const shortcut = preset.shortcut === undefined && slot < 9 ? slot + 1 : preset.shortcut;
                      return (
                        <div key={`${preset.updatedAt}-${slot}`} className="rounded-md border border-border bg-surface2 p-2" data-testid={`lineup-preset-${slot}`}>
                          <div className="flex flex-wrap items-center gap-2">
                            {editingLineupSlot === slot ? (
                              <form
                                className="flex min-w-[220px] flex-1 gap-1"
                                onSubmit={(event) => {
                                  event.preventDefault();
                                  if (editingLineupName.trim()) onRenameLineupPreset?.(slot, editingLineupName);
                                  setEditingLineupSlot(null);
                                }}
                              >
                                <input autoFocus value={editingLineupName} onChange={(event) => setEditingLineupName(event.target.value)} className="min-w-0 flex-1 rounded border border-accent bg-surface px-2 py-1 text-sm text-text" />
                                <button type="submit" className="rounded bg-accent px-2 text-xs font-semibold text-[#062016]">{t('settings.saveName')}</button>
                              </form>
                            ) : (
                              <div className="min-w-[180px] flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="truncate text-sm font-semibold text-text">{preset.name}</span>
                                  {shortcut && <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 text-[10px] text-muted">{formatOptionShortcut(shortcut)}</kbd>}
                                </div>
                                <p className="text-[11px] text-muted">{teamName} · {t('settings.lineupPlayersCount', { count: preset.players.length })}</p>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1">
                              <select
                                value={shortcut ?? ''}
                                onChange={(event) => onSetLineupPresetShortcut?.(slot, event.target.value ? Number(event.target.value) : null)}
                                className="rounded border border-border bg-surface px-2 py-1.5 text-xs text-text"
                                aria-label={t('settings.lineupShortcut', { name: preset.name })}
                              >
                                <option value="">{t('settings.noLineupShortcut')}</option>
                                {Array.from({ length: 9 }, (_, index) => <option key={index + 1} value={index + 1}>{formatOptionShortcut(index + 1)}</option>)}
                              </select>
                              <button type="button" onClick={() => onApplyLineupPreset?.(slot)} className="rounded bg-accent px-2.5 py-1.5 text-xs font-semibold text-[#062016]">{t('settings.applyLineup')}</button>
                              <button type="button" onClick={() => { if (onEditLineupPreset?.(slot)) onClose(); }} className="rounded border border-border px-2.5 py-1.5 text-xs text-text hover:border-accent">{t('settings.editOnBoard')}</button>
                              <button type="button" onClick={() => onSaveLineupPreset?.(slot, preset.team, preset.name)} className="rounded border border-border px-2.5 py-1.5 text-xs text-text hover:border-accent">{t('settings.overwriteLineup')}</button>
                              <button type="button" onClick={() => { setEditingLineupSlot(slot); setEditingLineupName(preset.name); }} className="rounded border border-border px-2.5 py-1.5 text-xs text-text hover:border-accent">{t('settings.renameLineup')}</button>
                              <button type="button" onClick={() => onRemoveLineupPreset?.(slot)} className="rounded border border-red-500/30 px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10">{t('settings.removeLineup')}</button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <>
                {squad.length < squadLimit && (
                  <>
                  {/* Add player form */}
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      addSingleSquadPlayer();
                    }}
                  >
                    <div className="min-w-[140px] flex-1">
                      <label className="block text-xs font-medium text-muted mb-1">{t('settings.name')}</label>
                      <input
                        type="text"
                        placeholder={t('settings.playerName')}
                        value={squadName}
                        onChange={(event) => setSquadName(event.target.value)}
                        className="w-full px-3 py-2 bg-surface2 border border-border rounded-lg text-text text-sm placeholder-muted focus:outline-none focus:ring-2 focus:ring-accent"
                        id="squad-name-input"
                        data-testid="squad-name-input"
                      />
                    </div>
                    <div className="w-16">
                      <label className="block text-xs font-medium text-muted mb-1">{t('settings.numberShort')}</label>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        placeholder={t('settings.numberPlaceholder')}
                        value={squadNumber}
                        onChange={(event) => setSquadNumber(event.target.value)}
                        className="w-full px-2 py-2 bg-surface2 border border-border rounded-lg text-text text-sm placeholder-muted focus:outline-none focus:ring-2 focus:ring-accent"
                        id="squad-number-input"
                        data-testid="squad-number-input"
                      />
                    </div>
                    <div className="w-24">
                      <label className="block text-xs font-medium text-muted mb-1">{t('settings.team')}</label>
                      <select
                        className="w-full px-2 py-2 bg-surface2 border border-border rounded-lg text-text text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                        id="squad-team-select"
                        value={squadTeam}
                        onChange={(event) => setSquadTeam(event.target.value as Team)}
                      >
                        {(['home', 'away', 'team3', 'team4'] as Team[]).map((team) => {
                          const settings = teamSettings?.[team] ?? DEFAULT_TEAM_SETTINGS[team] ?? DEFAULT_TEAM_SETTINGS.home;
                          return (
                            <option key={team} value={team}>
                              {settings.name || t(`teamsPanel.${team === 'home' ? 'team1' : team === 'away' ? 'team2' : team}`)}
                              {team === 'home' ? ` · ${coachingProfile?.lineupNames?.[0] || t('myTeam.lineup1')}`
                                : team === 'away' && isPro ? ` · ${coachingProfile?.lineupNames?.[1] || t('myTeam.lineup2')}` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface2 text-sm text-text cursor-pointer shrink-0">
                      <input
                        id="squad-gk-input"
                        type="checkbox"
                        className="accent-current"
                        checked={squadGoalkeeper}
                        onChange={(event) => setSquadGoalkeeper(event.target.checked)}
                      />
                      GK
                    </label>
                    <button
                      type="submit"
                      disabled={!canAddToSelectedTeam || !squadName.trim() || !squadNumber || Number(squadNumber) < 1 || Number(squadNumber) > 99}
                      className="px-3 py-2 bg-accent hover:bg-accent-hover text-[#062016] text-sm font-medium rounded-lg transition-colors shrink-0"
                      data-testid="squad-add-player"
                    >
                      {t('settings.add')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowBulkSquad((visible) => !visible);
                        setBulkSquadError(null);
                      }}
                      className="px-3 py-2 bg-surface2 border border-border text-text text-sm font-medium rounded-lg hover:border-accent transition-colors"
                      aria-expanded={showBulkSquad}
                    >
                      {t('settings.addMany')}
                    </button>
                  </form>

                  {showBulkSquad && (
                    <div className="space-y-2 p-3 border border-border rounded-lg bg-surface2/50">
                      <label className="block text-xs font-medium text-muted" htmlFor="squad-bulk-input">
                        {t('settings.bulkPlayersLabel')}
                      </label>
                      <textarea
                        id="squad-bulk-input"
                        value={bulkSquad}
                        onChange={(event) => {
                          setBulkSquad(event.target.value);
                          setBulkSquadError(null);
                        }}
                        rows={6}
                        placeholder={t('settings.bulkPlayersPlaceholder')}
                        className="w-full resize-y px-3 py-2 bg-surface border border-border rounded-lg text-text text-sm placeholder-muted focus:outline-none focus:ring-2 focus:ring-accent"
                        data-testid="squad-bulk-input"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-muted">{t('settings.bulkPlayersHint')}</p>
                        <button
                          type="button"
                          onClick={addBulkSquadPlayers}
                          disabled={!canAddToSelectedTeam || !bulkSquad.trim()}
                          className="px-3 py-2 bg-accent hover:bg-accent-hover disabled:opacity-50 text-[#062016] text-sm font-medium rounded-lg shrink-0"
                          data-testid="squad-bulk-add"
                        >
                          {t('settings.addPlayers')}
                        </button>
                      </div>
                      {bulkSquadError && <p className="text-xs text-yellow-500" role="status">{bulkSquadError}</p>}
                    </div>
                  )}
                  </>
                )}

                  {/* Player list */}
                  <div className="space-y-1 max-h-60 overflow-y-auto border border-border rounded-lg p-2">
                    {squad.length === 0 ? (
                      <p className="text-sm text-muted text-center py-4">
                        {t('settings.noPlayers')}
                      </p>
                    ) : (
                      squad.map((player) => {
                        const settings = teamSettings?.[player.team] ?? DEFAULT_TEAM_SETTINGS[player.team] ?? DEFAULT_TEAM_SETTINGS.home;
                        const teamLabel = settings.name || t(`teamsPanel.${player.team === 'home' ? 'team1' : player.team === 'away' ? 'team2' : player.team}`);
                        const isGoalkeeper = player.isGoalkeeper ?? player.number === 1;
                        const playerColor = isGoalkeeper
                          ? settings.goalkeeperColor ?? DEFAULT_TEAM_SETTINGS[player.team]?.goalkeeperColor ?? settings.primaryColor
                          : settings.primaryColor;
                        return (
                          <div
                            key={player.id}
                            className="flex flex-wrap items-center gap-2 px-2 py-1.5 rounded-md bg-surface2 hover:bg-border transition-colors group"
                          >
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 text-white" style={{ backgroundColor: playerColor }}>
                              {player.number}
                            </span>
                            {onUpdateSquadPlayer ? (
                              <>
                                <input
                                  type="text"
                                  value={player.name}
                                  onChange={(event) => onUpdateSquadPlayer(player.id, { name: event.target.value })}
                                  className="min-w-[180px] flex-1 px-2 py-1 bg-surface border border-border rounded text-sm text-text"
                                  aria-label={t('settings.editPlayerName', { name: player.name })}
                                />
                                <input
                                  type="number"
                                  min={1}
                                  max={99}
                                  value={player.number}
                                  onChange={(event) => {
                                    const number = Number(event.target.value);
                                    if (number >= 1 && number <= 99) onUpdateSquadPlayer(player.id, { number });
                                  }}
                                  className="w-14 px-2 py-1 bg-surface border border-border rounded text-sm text-text"
                                  aria-label={t('settings.editPlayerNumber', { name: player.name })}
                                />
                                <select
                                  value={player.team}
                                  onChange={(event) => {
                                    const nextTeam = event.target.value as Team;
                                    const nextTeamCount = squad.filter((candidate) => candidate.team === nextTeam).length;
                                    if (nextTeam === player.team || !isPro || nextTeamCount < PREMIUM_SQUAD_PER_TEAM_LIMIT) {
                                      onUpdateSquadPlayer(player.id, { team: nextTeam });
                                    }
                                  }}
                                  className="w-24 px-1 py-1 bg-surface border border-border rounded text-xs text-text"
                                  aria-label={t('settings.editPlayerTeam', { name: player.name })}
                                >
                                  {(['home', 'away', 'team3', 'team4'] as Team[]).map((team) => (
                                    <option
                                      key={team}
                                      value={team}
                                      disabled={isPro && team !== player.team && squad.filter((candidate) => candidate.team === team).length >= PREMIUM_SQUAD_PER_TEAM_LIMIT}
                                    >
                                      {teamSettings?.[team]?.name || team}
                                    </option>
                                  ))}
                                </select>
                                <label className="flex items-center gap-1 text-[10px] font-semibold text-accent">
                                  <input
                                    type="checkbox"
                                    checked={isGoalkeeper}
                                    onChange={(event) => onUpdateSquadPlayer(player.id, { isGoalkeeper: event.target.checked })}
                                  />
                                  GK
                                </label>
                              </>
                            ) : (
                              <>
                                <span className="text-sm text-text flex-1 truncate">{player.name}</span>
                                {isGoalkeeper && <span className="text-[10px] font-semibold text-accent">GK</span>}
                                <span className="text-[10px] text-muted uppercase">{teamLabel}</span>
                              </>
                            )}
                          {/* Delete */}
                          {onRemoveSquadPlayer && (
                            <button
                              onClick={() => onRemoveSquadPlayer(player.id)}
                              className="p-1 rounded text-muted hover:text-red-400 hover:bg-red-400/10 opacity-0 group-hover:opacity-100 [@media(pointer:coarse)]:opacity-100 transition-all"
                              aria-label={t('settings.removePlayer', { name: player.name })}
                            >
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                              </svg>
                            </button>
                          )}
                        </div>
                        );
                      })
                    )}
                  </div>

                  <p className="text-xs text-muted">
                    {t('settings.squadTip')}
                  </p>
              </>
            </div>
            {teamSettings && onUpdateTeam && (
              <div className="border-t border-border pt-4">
                <h3 className="mb-3 text-sm font-semibold text-text">{t('settings.teamColors')}</h3>
                <TeamsPanel
                  teamSettings={teamSettings}
                  onUpdateTeam={onUpdateTeam}
                  myKit={coachingProfile?.myKit}
                  onSaveMyKit={coachingProfile && onUpdateCoachingProfile
                    ? (myKit) => onUpdateCoachingProfile({ ...coachingProfile, myKit })
                    : undefined}
                />
              </div>
            )}
          </>
        )}

        {view === 'pitch' && pitchSettings && onUpdatePitch && (
          <PitchPanel pitchSettings={pitchSettings} onUpdatePitch={onUpdatePitch} onSelectBoard={onSelectBoard} onRotatePitch={onRotatePitch} isPrintMode={isPrintMode} onTogglePrintMode={onTogglePrintMode} />
        )}

        {view === 'pomoc' && (
          <>
            <HelpPanel plan={currentPlan} onCta={handleFaqCta} shortcutOverrides={shortcutOverrides}
              onRestartTutorial={onRestartTutorial} onOpenShortcuts={onOpenShortcuts} onLeaveFocus={onLeaveFocus}
              onDepth={onHelpDepth} />
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: t('settings.sendFeedback'), href: 'mailto:support@tacticsmadeclear.store?subject=TMC%20Studio%20feedback' },
                { label: 'X: Krystian Rubajczyk', href: 'https://x.com/K_Rubajczyk' },
                { label: 'Instagram', href: 'https://www.instagram.com/tacticsmadeclear' },
                { label: 'X', href: 'https://x.com/TMCstudio' },
                { label: 'TikTok', href: 'https://www.tiktok.com/@tacticsmadeclear' },
                { label: 'LinkedIn', href: 'https://www.linkedin.com/company/tactics-made-clear' },
              ].map((link) => (
                <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer"
                  className={`${quietButton} flex items-center justify-center text-center`}>{link.label}</a>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {[
                { label: t('settings.legalPrivacy'), href: '/privacy' },
                { label: t('settings.legalTerms'), href: '/terms' },
                { label: t('settings.legalCookies'), href: '/cookies' },
                { label: t('settings.legalInfo'), href: '/legal' },
              ].map((link) => (
                <a key={link.href} href={link.href} className="flex min-h-11 items-center text-muted hover:text-accent">{link.label}</a>
              ))}
            </div>
            <p className="text-xs text-muted">{t('settings.aboutVersion', { version: appVersion ?? 'dev' })}</p>
            <p className="text-xs text-muted">© {new Date().getFullYear()} TMC Studio. {t('settings.rights')}</p>
          </>
        )}
      </div>
    </div>
  );
}
