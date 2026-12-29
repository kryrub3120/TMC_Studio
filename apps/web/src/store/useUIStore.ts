/**
 * UI State Store - manages theme, focus mode, command palette, and UI visibility
 */

import { useEffect } from 'react';
import { logger } from '../lib/logger';
import { trackSaveStatus } from '../lib/saveMonitoring';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { translate as t, type ProjectItem } from '@tmc/ui';
import type { ArrowType, ArrowDefaults, ZoneDefaults, BallDefaults, TextDefaults, EquipmentDefaults, EquipmentType, CoachingProfile, Team } from '@tmc/core';
import { DEFAULT_ARROW_DEFAULTS, DEFAULT_ZONE_DEFAULTS, DEFAULT_BALL_DEFAULTS, DEFAULT_TEXT_DEFAULTS, DEFAULT_EQUIPMENT_DEFAULTS, DEFAULT_COACHING_PROFILE } from '@tmc/core';
import { updatePreferences, isSupabaseEnabled } from '../lib/supabase';

/** Active tool types */
export type ActiveTool =
  | 'select'
  | 'player-home'
  | 'player-away'
  | 'ball'
  | 'arrow-pass'
  | 'arrow-run'
  | 'arrow-shoot'
  | 'arrow-dribble'
  | 'zone'
  | 'zone-ellipse'
  | 'zone-polygon'
  | 'text'
  | 'drawing'
  | 'highlighter'
  | null;

/** Theme type (resolved, applied to <html>) */
export type Theme = 'light' | 'dark';

/** Theme preference — 'system' follows the OS color scheme. */
export type ThemeMode = 'light' | 'dark' | 'system';

/** Toast message with optional duration */
export type ToastKind = 'done' | 'info' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  /** `done` is confirmed with a tick; an `error` stays until it is closed. */
  kind: ToastKind;
  /** One thing to do about it, such as Undo. */
  action?: { label: string; run: () => void };
}

export type ShortcutOverrides = Record<string, string>;

/** Confirm modal configuration */
export interface ConfirmModalConfig {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

/** Layer visibility types */
export type LayerType = 'homePlayers' | 'awayPlayers' | 'ball' | 'arrows' | 'zones' | 'labels' | 'equipment' | 'drawings';

/** Layer visibility state */
export interface LayerVisibility {
  homePlayers: boolean;
  awayPlayers: boolean;
  ball: boolean;
  arrows: boolean;
  zones: boolean;
  labels: boolean;
  equipment: boolean;
  drawings: boolean;
}

/** Zoom constants */
/** 1 is the whole pitch fitted to its window; there is nothing to see by zooming out further. */
export const ZOOM_MIN = 1;
/** Except where the controls lie over the pitch (a phone's Focus): a smaller pitch comes out from under them. */
export const ZOOM_MIN_UNDER_CONTROLS = 0.25;
export const ZOOM_MAX = 2;
export const ZOOM_STEP = 0.25;

/** SmartBottomBar resizable height constraints (px) */
export const DEFAULT_BOTTOM_BAR_HEIGHT = 56; // matches old fixed h-14
export const BOTTOM_BAR_MIN_HEIGHT = 48;
export const BOTTOM_BAR_MAX_HEIGHT = 240;
export const BOTTOM_BAR_COLLAPSED_HEIGHT = 8;

/** RightInspector resizable width constraints (px) */
export const DEFAULT_INSPECTOR_WIDTH = 340;
export const INSPECTOR_MIN_WIDTH = 220;
export const INSPECTOR_MAX_WIDTH = 480;

/** Viewport breakpoint type */
/** Strips that share the bottom of the editor. One is open at a time. */
export type BottomStrip = 'library' | 'squad' | 'forms' | 'exercise' | 'session' | 'view' | 'shortcuts';

const closeShortcuts = (strip: BottomStrip | null) => (strip === 'shortcuts' ? null : strip);

export type Breakpoint = 'sm' | 'md' | 'lg' | 'xl';

/** Get breakpoint from viewport width */
export function getBreakpoint(width: number): Breakpoint {
  if (width >= 1280) return 'xl';
  if (width >= 1024) return 'lg';
  if (width >= 768) return 'md';
  return 'sm';
}

/** Save status for current project */
export type ProjectSaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

/** UI Store state */
interface UIState {
  // Theme
  theme: Theme;
  themeMode: ThemeMode;
  
  // Modes
  focusMode: boolean;
  isPrintMode: boolean; // Print-friendly mode (UI-only, not persisted)
  /** How the board is painted while pages of a PDF are taken; null otherwise. */
  exportLook: 'color' | 'print' | 'bw' | null;
  
  // Visibility toggles
  inspectorOpen: boolean;
  /** A8: controlled tab for the inspector — can be switched externally (e.g. double-click element) */
  commandPaletteOpen: boolean;
  gridVisible: boolean;
  snapEnabled: boolean;
  gridSize: number;
  defaultArrowType: ArrowType;
  /** User-level default style for new arrows (persisted). */
  arrowDefaults: ArrowDefaults;
  /** User-level default style for new zones (persisted). */
  zoneDefaults: ZoneDefaults;
  ballDefaults: BallDefaults;
  textDefaults: TextDefaults;
  equipmentDefaults: EquipmentDefaults;
  footerVisible: boolean;
  hasSeenShortcutsHint: boolean;

  // Bottom bar (SmartBottomBar) resizable height + collapsed state
  bottomBarHeight: number;
  bottomBarCollapsed: boolean;
  inspectorWidth: number;
  
  // Layer visibility (for the Widok strip)
  layerVisibility: LayerVisibility;
  
  // Active tool (null = select mode)
  activeTool: ActiveTool;
  
  // Toast notifications
  activeToast: ToastMessage | null;
  
  // Confirm modal
  confirmModal: ConfirmModalConfig | null;
  
  // Zoom
  zoom: number;
  /** The smallest zoom of the board as it is shown now. */
  minZoom: number;
  
  // Viewport lock (PR-UX-3 ETAP 4)
  viewportLocked: boolean;
  
  // Playback state
  isPlaying: boolean;
  isLooping: boolean;
  stepDuration: number;
  
  // Online/offline state (PR-L5-MINI)
  isOnline: boolean;
  lastSaveFailureAt: number | null;
  
  // Save status (Sprint G)
  projectSaveStatus: ProjectSaveStatus;
  
  // Help sidebar (Sprint E)
  
  // Tutorial (Sprint F)
  tutorialCompleted: boolean;
  showTutorial: boolean;
  tutorialForceVisible: boolean;
  
  // Club Premium Welcome (Sprint H3)
  clubWelcomeSeen: boolean;

  // User-customized keyboard shortcuts (stable shortcut id -> combo label).
  shortcutOverrides: ShortcutOverrides;
  
  // Squad Bench visibility (persisted user preference, not document state)

  // The one strip that takes the bottom bar's place (not persisted)
  bottomStrip: BottomStrip | null;
  /** The open training session, beside the pitch: its plan id and the chosen entry. Kept for a reload of the tab. */
  session: OpenSession | null;
  setSession: (patch: Partial<OpenSession>) => void;
  closeSession: () => void;
  /** The whole plan is shown in place of the pitch. Not persisted. */
  planFull: boolean;
  setPlanFull: (full: boolean) => void;
  /** What the command palette or the phone menu asked of the plan bar; 'board' adds the open board. */
  planAsk: 'date' | 'add' | 'more' | 'board' | 'return' | 'graphic' | null;
  /** The graphic to put into the plan that is being opened (planAsk 'graphic'). */
  planSource: ProjectItem | null;
  /** A board drawn for the plan: the phone shows the way back to it. */
  planReturn: boolean;
  squadStripTeam: Team;

  // Club identity and reusable staff, available to every signed-in coach.
  coachingProfile: CoachingProfile;

  // Actions - Theme
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setThemeMode: (mode: ThemeMode) => void;
  
  // Actions - Focus Mode
  toggleFocusMode: () => void;
  setFocusMode: (enabled: boolean) => void;
  
  // Actions - Print Mode
  togglePrintMode: () => void;
  
  // Actions - Visibility
  toggleInspector: () => void;
  setInspectorOpen: (open: boolean) => void;
  toggleCheatSheet: () => void;
  setCheatSheetVisible: (visible: boolean) => void;
  setHasSeenShortcutsHint: (seen: boolean) => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
  setGridSize: (size: number) => void;
  setDefaultArrowType: (type: ArrowType) => void;
  /** Patch arrow defaults (e.g. set per-type stroke or heads). */
  setArrowDefaults: (patch: Partial<ArrowDefaults>) => void;
  /** Patch zone defaults. */
  setZoneDefaults: (patch: Partial<ZoneDefaults>) => void;
  setBallDefaults: (patch: Partial<BallDefaults>) => void;
  setTextDefaults: (patch: Partial<TextDefaults>) => void;
  setEquipmentDefaults: (type: EquipmentType, patch: NonNullable<EquipmentDefaults[EquipmentType]>) => void;
  /** Reset element defaults to built-in values. */
  resetElementDefaults: () => void;
  setShortcutOverride: (id: string, shortcut: string) => void;
  resetShortcutOverrides: () => void;
  toggleFooter: () => void;
  setFooterVisible: (visible: boolean) => void;

  // Actions - Bottom bar
  setBottomBarHeight: (height: number) => void;
  setInspectorWidth: (width: number) => void;
  toggleBottomBarCollapsed: () => void;
  setBottomBarCollapsed: (collapsed: boolean) => void;
  
  // Actions - Tools
  setActiveTool: (tool: ActiveTool) => void;
  clearActiveTool: () => void;
  
  // Actions - Layers
  toggleLayerVisibility: (layer: LayerType) => void;
  setLayerVisibility: (layer: LayerType, visible: boolean) => void;
  
  // Actions - Toast
  showToast: (message: string, duration?: number, kind?: Exclude<ToastKind, 'error'>, action?: ToastMessage['action']) => void;
  showError: (message: string) => void;
  clearToast: () => void;
  
  // Actions - Confirm Modal
  showConfirmModal: (config: ConfirmModalConfig) => void;
  closeConfirmModal: () => void;
  
  // Actions - Zoom
  zoomIn: () => void;
  zoomOut: () => void;
  zoomFit: () => void;
  setZoom: (zoom: number) => void;
  setMinZoom: (minZoom: number) => void;
  
  // Actions - Viewport Lock (PR-UX-3 ETAP 4)
  toggleViewportLock: () => void;
  setViewportLock: (locked: boolean) => void;
  
  // Actions - Playback
  play: () => void;
  pause: () => void;
  toggleLoop: () => void;
  setStepDuration: (duration: number) => void;
  
  // Actions - Online/offline (PR-L5-MINI)
  setOnline: (online: boolean) => void;
  showSaveFailureToast: () => void;
  
  // Actions - Save status (Sprint G)
  setProjectSaveStatus: (status: ProjectSaveStatus) => void;
  
  // Actions - Help sidebar (Sprint E)
  
  // Actions - Tutorial (Sprint F)
  setTutorialCompleted: (completed: boolean) => void;
  setShowTutorial: (show: boolean) => void;
  /** Replay the 5-step tutorial — resets completed flag and forces show */
  replayTutorial: () => void;
  
  // Actions - Club Welcome (Sprint H3)
  setClubWelcomeSeen: (seen: boolean) => void;
  
  // Actions - Squad Bench visibility
  setCoachingProfile: (profile: CoachingProfile) => void;
  setBottomStrip: (strip: BottomStrip | null) => void;
  setSquadStripTeam: (team: Team) => void;
  
  // Breakpoint
  breakpoint: Breakpoint;
  setBreakpoint: (bp: Breakpoint) => void;
}

/** Get initial inspector state based on screen size */
/** Generate unique ID for toasts */
let toastIdCounter = 0;
const generateToastId = () => `toast-${++toastIdCounter}`;

/** Apply theme to document */
const applyThemeToDocument = (theme: Theme) => {
  if (typeof document !== 'undefined') {
    const html = document.documentElement;
    // Print view stays light, also when the account's theme arrives late.
    html.classList.toggle('dark', theme === 'dark');
  }
};

/** Resolve a theme preference to an actual theme (handles 'system'). */
const resolveThemeMode = (mode: ThemeMode): Theme => {
  if (mode === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  }
  return mode;
};

let systemThemeMql: MediaQueryList | null = null;
let systemThemeHandler: ((e: MediaQueryListEvent) => void) | null = null;
/** Attach the OS color-scheme listener only while mode === 'system'; detach otherwise. */
const updateSystemThemeListener = (mode: ThemeMode, onChange: (t: Theme) => void) => {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  if (systemThemeMql && systemThemeHandler) {
    systemThemeMql.removeEventListener('change', systemThemeHandler);
    systemThemeMql = null;
    systemThemeHandler = null;
  }
  if (mode === 'system') {
    systemThemeMql = window.matchMedia('(prefers-color-scheme: dark)');
    systemThemeHandler = (e) => onChange(e.matches ? 'dark' : 'light');
    systemThemeMql.addEventListener('change', systemThemeHandler);
  }
};

/** Debounced sync to cloud — accumulates writes, fires 600ms after last change */
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPrefs: Record<string, any> = {};

/** Club team data stays out of the account settings copy; squadSync sets the filter. */
let cloudProfileFilter: (profile: CoachingProfile) => CoachingProfile = (profile) => profile;
export const setCloudProfileFilter = (filter: (profile: CoachingProfile) => CoachingProfile) => {
  cloudProfileFilter = filter;
};
export const cloudCoachingProfile = (profile: CoachingProfile) => cloudProfileFilter(profile);

const debouncedSyncPreferences = () => {
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    const batch = { ...pendingPrefs };
    pendingPrefs = {};
    try {
      if (isSupabaseEnabled()) {
        await updatePreferences(batch);
      }
    } catch (error) {
      logger.error('Failed to sync preferences to cloud:', error);
    }
  }, 600);
};

const queueSync = (patch: Record<string, any>) => {
  Object.assign(pendingPrefs, patch);
  debouncedSyncPreferences();
};

/** Unsent preferences must not reach the next account. */
export const clearPendingPreferences = () => {
  if (syncTimer) clearTimeout(syncTimer);
  pendingPrefs = {};
};

/** B1.3: flush pending preferences on tab close — uses RPC merge_preferences for atomic JSONB-merge */
if (typeof window !== 'undefined') {
  const SB_URL = import.meta.env.VITE_SUPABASE_URL as string;
  const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
  window.addEventListener('beforeunload', () => {
    if (syncTimer) clearTimeout(syncTimer);
    if (Object.keys(pendingPrefs).length === 0) return;
    const batch = { ...pendingPrefs };
    pendingPrefs = {};
    if (!SB_URL || !SB_KEY) return;
    try {
      const raw = localStorage.getItem('tmc-auth-token');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const token = parsed?.access_token;
      if (!token) return;
      // Atomicky merge przez RPC — nie niszczy innych kluczy JSONB
      fetch(`${SB_URL}/rest/v1/rpc/merge_preferences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'apikey': SB_KEY,
        },
        body: JSON.stringify({ p_preferences: batch }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // best-effort
    }
  });
}

export interface OpenSession {
  /** The session project; null until the plan of the day has one. */
  id: string | null;
  /** The chosen entry of the plan. */
  item: string | null;
  /** Opened from a list: the first exercise goes on the pitch. */
  show?: boolean;
  /** A phone has the drawing of the chosen exercise on the pitch. */
  editing?: boolean;
}

const keptSession = (): OpenSession | null => {
  try {
    return JSON.parse(sessionStorage.getItem('tmc-session') ?? 'null');
  } catch {
    return null;
  }
};
const keepSession = (session: OpenSession | null) => {
  if (typeof sessionStorage !== 'undefined') {
    if (session) sessionStorage.setItem('tmc-session', JSON.stringify(session));
    else sessionStorage.removeItem('tmc-session');
  }
  return session;
};

/** Create the UI store with persistence for theme */
/** A reload returns to the whole plan if that was on the screen. */
const keptPlanFull = () => typeof sessionStorage !== 'undefined' && sessionStorage.getItem('tmc-plan-full') === '1';
const keepPlanFull = (full: boolean) => {
  if (typeof sessionStorage !== 'undefined') sessionStorage.setItem('tmc-plan-full', full ? '1' : '0');
  return full;
};

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      // Initial state
      theme: 'dark',
      themeMode: 'dark',
      // Start tablets on the pitch. A saved preference overrides this first visit default.
      focusMode: typeof window !== 'undefined' && !!window.matchMedia?.(
        '(pointer: coarse) and (min-width: 700px) and (min-height: 550px)'
      ).matches,
      isPrintMode: false, // Print mode is UI-only, not persisted
      exportLook: null,
      // Closed until its handle opens it: a panel that opens on a click moves the pitch away.
      inspectorOpen: false,
      commandPaletteOpen: false,
      gridVisible: false,
      snapEnabled: true,
      gridSize: 10,
      defaultArrowType: 'pass',
      arrowDefaults: DEFAULT_ARROW_DEFAULTS,
      zoneDefaults: DEFAULT_ZONE_DEFAULTS,
      ballDefaults: DEFAULT_BALL_DEFAULTS,
      textDefaults: DEFAULT_TEXT_DEFAULTS,
      equipmentDefaults: DEFAULT_EQUIPMENT_DEFAULTS,
      footerVisible: true,
      hasSeenShortcutsHint: false, // One-time hint tracking
      bottomBarHeight: DEFAULT_BOTTOM_BAR_HEIGHT,
      bottomBarCollapsed: false,
      inspectorWidth: DEFAULT_INSPECTOR_WIDTH,
      layerVisibility: {
        homePlayers: true,
        awayPlayers: true,
        ball: true,
        arrows: true,
        zones: true,
        labels: true,
        equipment: true,
        drawings: true,
      },
      activeTool: null,
      activeToast: null,
      confirmModal: null,
      zoom: 1,
      minZoom: ZOOM_MIN,
      viewportLocked: false,
      isPlaying: false,
      isLooping: false,
      stepDuration: 0.8,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      lastSaveFailureAt: null,
      projectSaveStatus: 'saved',
      tutorialCompleted: false,
      showTutorial: false,
      tutorialForceVisible: false,
      clubWelcomeSeen: false,
      shortcutOverrides: {},
      bottomStrip: null,
      planFull: keptPlanFull(),
      session: keptSession(),
      setPlanFull: (planFull) => set({ planFull: keepPlanFull(planFull) }),
      planAsk: null,
      planSource: null,
      planReturn: false,
      squadStripTeam: 'home',
      coachingProfile: DEFAULT_COACHING_PROFILE,
      breakpoint: typeof window !== 'undefined' ? getBreakpoint(window.innerWidth) : 'xl',

      // Theme actions
      toggleTheme: () => {
        const newTheme = get().theme === 'light' ? 'dark' : 'light';
        applyThemeToDocument(newTheme);
        updateSystemThemeListener(newTheme, () => {});
        set({ theme: newTheme, themeMode: newTheme });
        // Sync to cloud
        queueSync({ theme: newTheme, themeMode: newTheme });
      },
      
      setTheme: (theme) => {
        applyThemeToDocument(theme);
        updateSystemThemeListener(theme, () => {});
        set({ theme, themeMode: theme });
        // Sync to cloud
        queueSync({ theme, themeMode: theme });
      },

      setThemeMode: (mode) => {
        const resolved = resolveThemeMode(mode);
        applyThemeToDocument(resolved);
        updateSystemThemeListener(mode, (t) => {
          applyThemeToDocument(t);
          set({ theme: t });
        });
        set({ themeMode: mode, theme: resolved });
        // Sync to cloud
        queueSync({ theme: resolved, themeMode: mode });
      },

      // Focus mode actions
      toggleFocusMode: () => {
        const newFocusMode = !get().focusMode;
        // When entering focus mode, hide cheat sheet
        if (newFocusMode) {
          set({ focusMode: true, bottomStrip: closeShortcuts(get().bottomStrip) });
        } else {
          set({ focusMode: false });
        }
      },
      
      setFocusMode: (enabled) => {
        if (enabled) {
          set({ focusMode: true, bottomStrip: closeShortcuts(get().bottomStrip) });
        } else {
          set({ focusMode: false });
        }
      },
      
      // Print mode actions (UI-only, does NOT mutate document)
      togglePrintMode: () => {
        set((s) => ({ isPrintMode: !s.isPrintMode }));
      },

      // Visibility actions
      toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),
      setInspectorOpen: (open) => set({ inspectorOpen: open }),
      
      // The shortcut list is one of the bottom strips, so opening it closes the others.
      toggleCheatSheet: () => set((s) => ({ bottomStrip: s.bottomStrip === 'shortcuts' ? null : 'shortcuts' })),
      setCheatSheetVisible: (visible) => set((s) => ({ bottomStrip: visible ? 'shortcuts' : closeShortcuts(s.bottomStrip) })),
      setHasSeenShortcutsHint: (seen) => set({ hasSeenShortcutsHint: seen }),
      
      openCommandPalette: () => set({ commandPaletteOpen: true }),
      closeCommandPalette: () => set({ commandPaletteOpen: false }),
      
      toggleGrid: () => {
        const newValue = !get().gridVisible;
        set({ gridVisible: newValue });
        // Sync to cloud
        queueSync({ gridVisible: newValue });
      },
      toggleSnap: () => {
        const newValue = !get().snapEnabled;
        set({ snapEnabled: newValue });
        // Sync to cloud
        queueSync({ snapEnabled: newValue });
      },
      setGridSize: (size) => {
        const next = Math.max(5, Math.min(40, Math.round(size)));
        set({ gridSize: next });
        queueSync({ gridSize: next });
      },
      setDefaultArrowType: (type) => {
        set({ defaultArrowType: type });
        queueSync({ defaultArrowType: type });
      },
      setArrowDefaults: (patch) => {
        const current = get().arrowDefaults;
        const next = {
          ...current,
          ...patch,
          strokeWidth: { ...current.strokeWidth, ...(patch.strokeWidth ?? {}) },
          color: { ...(current.color ?? {}), ...(patch.color ?? {}) },
        };
        set({ arrowDefaults: next });
        queueSync({ arrowDefaults: next });
      },
      setZoneDefaults: (patch) => {
        const next = { ...get().zoneDefaults, ...patch };
        set({ zoneDefaults: next });
        queueSync({ zoneDefaults: next });
      },
      setBallDefaults: (patch) => {
        const next = { ...get().ballDefaults, ...patch };
        set({ ballDefaults: next });
        queueSync({ ballDefaults: next });
      },
      setTextDefaults: (patch) => {
        const next = { ...get().textDefaults, ...patch };
        set({ textDefaults: next });
        queueSync({ textDefaults: next });
      },
      setEquipmentDefaults: (type, patch) => {
        const next = { ...get().equipmentDefaults, [type]: { ...(get().equipmentDefaults[type] ?? {}), ...patch } };
        set({ equipmentDefaults: next });
        queueSync({ equipmentDefaults: next });
      },
      resetElementDefaults: () => {
        set({
          arrowDefaults: DEFAULT_ARROW_DEFAULTS,
          zoneDefaults: DEFAULT_ZONE_DEFAULTS,
          ballDefaults: DEFAULT_BALL_DEFAULTS,
          textDefaults: DEFAULT_TEXT_DEFAULTS,
          equipmentDefaults: DEFAULT_EQUIPMENT_DEFAULTS,
        });
        queueSync({
          arrowDefaults: DEFAULT_ARROW_DEFAULTS,
          zoneDefaults: DEFAULT_ZONE_DEFAULTS,
          ballDefaults: DEFAULT_BALL_DEFAULTS,
          textDefaults: DEFAULT_TEXT_DEFAULTS,
          equipmentDefaults: DEFAULT_EQUIPMENT_DEFAULTS,
        });
      },
      setShortcutOverride: (id, shortcut) => {
        const next = { ...get().shortcutOverrides, [id]: shortcut };
        set({ shortcutOverrides: next });
        queueSync({ shortcutOverrides: next });
      },
      resetShortcutOverrides: () => {
        set({ shortcutOverrides: {} });
        queueSync({ shortcutOverrides: {} });
      },
      
      toggleFooter: () => set((s) => ({ footerVisible: !s.footerVisible })),
      setFooterVisible: (visible) => set({ footerVisible: visible }),

      // Bottom bar actions (drag-resizable SmartBottomBar)
      setBottomBarHeight: (height) => {
        const clamped = Math.max(
          BOTTOM_BAR_MIN_HEIGHT,
          Math.min(BOTTOM_BAR_MAX_HEIGHT, Math.round(height))
        );
        set({ bottomBarHeight: clamped });
        queueSync({ bottomBar: { height: clamped, collapsed: get().bottomBarCollapsed } });
      },
      setInspectorWidth: (width) => {
        const clamped = Math.max(
          INSPECTOR_MIN_WIDTH,
          Math.min(INSPECTOR_MAX_WIDTH, Math.round(width))
        );
        set({ inspectorWidth: clamped });
        queueSync({ inspector: { width: clamped } });
      },
      toggleBottomBarCollapsed: () => {
        const collapsed = !get().bottomBarCollapsed;
        set({ bottomBarCollapsed: collapsed });
        queueSync({ bottomBar: { height: get().bottomBarHeight, collapsed } });
      },
      setBottomBarCollapsed: (collapsed) => {
        set({ bottomBarCollapsed: collapsed });
        queueSync({ bottomBar: { height: get().bottomBarHeight, collapsed } });
      },

      // Tool actions
      setActiveTool: (tool) => {
        set({ activeTool: tool });
        
        // Show toast hint when tool is activated
        if (tool && tool !== 'select') {
          const toolNames: Record<string, string> = {
            'player-home': t('storeToast.tools.player-home'),
            'player-away': t('storeToast.tools.player-away'),
            'ball': t('storeToast.tools.ball'),
            'arrow-pass': t('storeToast.tools.arrow-pass'),
            'arrow-run': t('storeToast.tools.arrow-run'),
            'arrow-shoot': t('storeToast.tools.arrow-shoot'),
            'arrow-dribble': t('storeToast.tools.arrow-dribble'),
            'zone': t('storeToast.tools.zone'),
            'zone-ellipse': t('storeToast.tools.zone-ellipse'),
            'zone-polygon': t('storeToast.tools.zone-polygon'),
            'text': t('storeToast.tools.text'),
          };
          const toolName = toolNames[tool] || tool;
          get().showToast(t('storeToast.toolActive', { tool: toolName }));
        }
      },
      
      clearActiveTool: () => set({ activeTool: null }),

      // Layer visibility actions
      toggleLayerVisibility: (layer) => {
        set((s) => ({
          layerVisibility: {
            ...s.layerVisibility,
            [layer]: !s.layerVisibility[layer],
          },
        }));
      },
      
      setLayerVisibility: (layer, visible) => {
        set((s) => ({
          layerVisibility: {
            ...s.layerVisibility,
            [layer]: visible,
          },
        }));
      },

      // Toast actions
      showToast: (message, duration = 4000, kind = 'done', action) => {
        // A hint about the view must not wipe an error nobody has closed yet.
        if (kind === 'info' && get().activeToast?.kind === 'error') return;
        const toast: ToastMessage = { id: generateToastId(), message, kind, action };
        set({ activeToast: toast });
        setTimeout(() => {
          if (get().activeToast?.id === toast.id) set({ activeToast: null });
        }, duration);
      },

      showError: (message) => set({ activeToast: { id: generateToastId(), message, kind: 'error' } }),
      
      clearToast: () => set({ activeToast: null }),
      
      // Confirm modal actions
      showConfirmModal: (config) => set({ confirmModal: config }),
      closeConfirmModal: () => set({ confirmModal: null }),
      
      // Zoom actions
      zoomIn: () => {
        const newZoom = Math.min(ZOOM_MAX, get().zoom + ZOOM_STEP);
        set({ zoom: newZoom });
        get().showToast(t('storeToast.zoom', { percent: Math.round(newZoom * 100) }), 800, 'info');
      },
      
      zoomOut: () => {
        const newZoom = Math.max(get().minZoom, get().zoom - ZOOM_STEP);
        set({ zoom: newZoom });
        get().showToast(t('storeToast.zoom', { percent: Math.round(newZoom * 100) }), 800, 'info');
      },
      
      zoomFit: () => {
        set({ zoom: 1 });
        // UX-C: BoardCanvasSection's zoom-fit pan effect will auto-center
        get().showToast(t('storeToast.zoomFit'), 800, 'info');
      },
      
      setZoom: (zoom) => {
        const clampedZoom = Math.max(get().minZoom, Math.min(ZOOM_MAX, zoom));
        set({ zoom: clampedZoom });
      },

      setMinZoom: (minZoom) => set({ minZoom, zoom: Math.max(minZoom, get().zoom) }),
      
      // Viewport Lock actions (PR-UX-3 ETAP 4)
      toggleViewportLock: () => set((s) => ({ viewportLocked: !s.viewportLocked })),
      setViewportLock: (locked) => set({ viewportLocked: locked }),
      
      // Playback actions
      play: () => set({ isPlaying: true }),
      pause: () => set({ isPlaying: false }),
      toggleLoop: () => set((s) => ({ isLooping: !s.isLooping })),
      setStepDuration: (duration) => {
        set({ stepDuration: Math.max(0.1, Math.min(4, duration)) });
        queueSync({ stepDuration: Math.max(0.1, Math.min(4, duration)) });
      },
      
      // Online/offline actions (PR-L5-MINI)
      setOnline: (online) => {
        set({ isOnline: online });
        if (online) {
          get().showToast(t('storeToast.backOnline'), 1500);
        } else {
          get().showToast(t('storeToast.offline'), 1500, 'info');
        }
      },
      
      // Squad Bench visibility actions
      // The whole plan belongs to the plan bar and leaves with it.
      // The session stands beside the pitch, not in the bottom bar: the other strips leave it open.
      // The bar of one exercise is the other coaching view and takes its place.
      setBottomStrip: (bottomStrip) => set(bottomStrip === 'session'
        ? { bottomStrip: null, session: keepSession(get().session ?? { id: null, item: null }) }
        : { bottomStrip, planFull: keepPlanFull(false), ...(bottomStrip === 'exercise' ? { session: keepSession(null) } : {}) }),
      setSession: (patch) => set({ session: keepSession({ id: null, item: null, ...get().session, ...patch }) }),
      closeSession: () => set({ session: keepSession(null), planFull: keepPlanFull(false) }),
      setSquadStripTeam: (squadStripTeam) => set({ squadStripTeam }),
      setCoachingProfile: (profile) => {
        set({ coachingProfile: profile });
        queueSync({ coachingProfile: cloudProfileFilter(profile) });
      },
      
      setBreakpoint: (bp) => set({ breakpoint: bp }),
      
      showSaveFailureToast: () => {
        const now = Date.now();
        const lastFailure = get().lastSaveFailureAt;
        
        // Rate limit: only show toast if last failure was >5 seconds ago
        if (!lastFailure || now - lastFailure > 5000) {
          get().showError(t('storeToast.saveFailedRetry'));
          set({ lastSaveFailureAt: now });
        }
      },
      
      // Save status actions (Sprint G)
      setProjectSaveStatus: (status) => {
        trackSaveStatus(status);
        set({ projectSaveStatus: status });
      },
      
      // Help sidebar actions (Sprint E)
      
      // Tutorial actions (Sprint F)
      setTutorialCompleted: (completed) => set({ tutorialCompleted: completed }),
      setShowTutorial: (show) => set({ showTutorial: show, tutorialForceVisible: show ? get().tutorialForceVisible : false }),
      replayTutorial: () => set({ tutorialCompleted: false, showTutorial: true, tutorialForceVisible: true }),
      setClubWelcomeSeen: (seen) => set({ clubWelcomeSeen: seen }),
    }),
    {
      name: 'tmc-ui-settings',
      version: 1,
      // Before version 1 the panel was saved as open without anyone opening it.
      migrate: (stored) => {
        const { inspectorOpen: _unchosen, ...rest } = stored as Record<string, unknown>;
        return rest;
      },
      partialize: (state) => ({
        // Only persist these settings
        theme: state.theme,
        themeMode: state.themeMode,
        focusMode: state.focusMode,
        // bottomStrip: NOT persisted, so no strip ever opens by itself (Hard Rule A)
        hasSeenShortcutsHint: state.hasSeenShortcutsHint,
        gridVisible: state.gridVisible,
        snapEnabled: state.snapEnabled,
        gridSize: state.gridSize,
        defaultArrowType: state.defaultArrowType,
        arrowDefaults: state.arrowDefaults,
        zoneDefaults: state.zoneDefaults,
        ballDefaults: state.ballDefaults,
        textDefaults: state.textDefaults,
        equipmentDefaults: state.equipmentDefaults,
        stepDuration: state.stepDuration,
        footerVisible: state.footerVisible,
        inspectorOpen: state.inspectorOpen,
        viewportLocked: state.viewportLocked, // PR-UX-3 ETAP 4
        tutorialCompleted: state.tutorialCompleted, // Sprint F
        clubWelcomeSeen: state.clubWelcomeSeen, // Sprint H3
        coachingProfile: state.coachingProfile,
        shortcutOverrides: state.shortcutOverrides,
        bottomBarHeight: state.bottomBarHeight,
        bottomBarCollapsed: state.bottomBarCollapsed,
        inspectorWidth: state.inspectorWidth,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.coachingProfile) {
          state.coachingProfile = {
            ...DEFAULT_COACHING_PROFILE,
            ...state.coachingProfile,
            staff: state.coachingProfile.staff ?? [],
            squad: state.coachingProfile.squad ?? [],
            positionGroups: state.coachingProfile.positionGroups ?? [],
            sessionDefaults: {
              ...DEFAULT_COACHING_PROFILE.sessionDefaults!,
              ...state.coachingProfile.sessionDefaults,
            },
          };
        }
        // Apply theme on rehydration
        if (state?.theme) {
          applyThemeToDocument(state.theme);
        }
      },
    }
  )
);

/** Hook to initialize theme on app start */
export const useInitializeTheme = () => {
  const theme = useUIStore((s) => s.theme);

  // On mount: if the persisted preference is 'system', resolve against the OS
  // and attach a listener so the app follows live OS theme changes.
  useEffect(() => {
    const mode = useUIStore.getState().themeMode;
    if (mode === 'system') {
      const resolved = resolveThemeMode('system');
      applyThemeToDocument(resolved);
      updateSystemThemeListener('system', (t) => {
        applyThemeToDocument(t);
        useUIStore.setState({ theme: t });
      });
      useUIStore.setState({ theme: resolved });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply theme on mount
  if (typeof document !== 'undefined') {
    applyThemeToDocument(theme);
  }
};
