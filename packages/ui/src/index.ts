/**
 * @tmc/ui - UI Components for TMC Studio
 */

// i18n (zero-dep, react-i18next-compatible API)
export { LanguageProvider, useTranslation, translate, LANGUAGES } from './i18n.js';
export type { Language, TFunction } from './i18n.js';
export { LanguageSwitcher } from './LanguageSwitcher.js';

// Core components
export { Button } from './Button.js';
export type { ButtonProps } from './Button.js';

// Shared form primitives (Toggle, Section, SettingRow, Slider, Field, ColorSwatchRow, SegmentedControl)
export {
  Toggle,
  SettingRow,
  Section,
  Field,
  inputClass,
  Slider,
  ColorSwatchRow,
  SegmentedControl,
} from './primitives.js';
export type {
  ToggleProps,
  SettingRowProps,
  SectionProps,
  FieldProps,
  SliderProps,
  ColorSwatchRowProps,
  SegmentedOption,
  SegmentedControlProps,
} from './primitives.js';

// Legacy components (kept for backwards compatibility)
export { Toolbar } from './Toolbar.js';
export type { ToolbarProps } from './Toolbar.js';

export { RightPanel } from './RightPanel.js';
export type { RightPanelProps } from './RightPanel.js';

// New UI components (v2)
export { BoardTools, TopBar, EQUIPMENT_ITEMS, MiniEquipmentGlyph } from './TopBar.js';
export type { TopBarProps, ExportFormat } from './TopBar.js';

export { RightInspector } from './RightInspector.js';
export type { RightInspectorProps, InspectorElement } from './RightInspector.js';

export { BottomStepsBar } from './BottomStepsBar.js';
export type { BottomStepsBarProps, StepInfo, Duration } from './BottomStepsBar.js';

export { BoardFooterLinks } from './BoardFooterLinks.js';
export { SmartBottomBar } from './SmartBottomBar.js';
export type { SmartBottomBarProps } from './SmartBottomBar.js';

export { CommandPaletteModal } from './CommandPaletteModal.js';
export type { CommandPaletteModalProps, CommandAction, CommandCategory } from './CommandPaletteModal.js';

export { Tooltips } from './Tooltips.js';
export type { TooltipsProps, TipShortcut } from './Tooltips.js';
export { ShortcutsStrip } from './ShortcutsStrip.js';
export type { ShortcutsStripProps, ShortcutStripGroup, ShortcutStripItem } from './ShortcutsStrip.js';
export { isApplePlatform } from './keyboardPlatform.js';
export { ShortcutsHint } from './ShortcutsHint.js';
export type { ShortcutsHintProps } from './ShortcutsHint.js';
export { EmptyStateOverlay } from './EmptyStateOverlay.js';
export type { EmptyStateOverlayProps } from './EmptyStateOverlay.js';

export { ToastHint } from './ToastHint.js';
export type { ToastHintProps } from './ToastHint.js';

export { SelectionToolbar } from './SelectionToolbar.js';
export type { SelectionToolbarProps } from './SelectionToolbar.js';

export { ZoomWidget } from './ZoomWidget.js';
export type { ZoomWidgetProps } from './ZoomWidget.js';

export { TeamsPanel } from './TeamsPanel.js';
export type { TeamsPanelProps } from './TeamsPanel.js';

export { PitchPanel, BoardThumb } from './PitchPanel.js';
export type { PitchPanelProps } from './PitchPanel.js';

export { OrganizationPanel } from './OrganizationPanel.js';
export type { OrganizationPanelProps, OrganizationMemberView, InvitationView, OrgRole, InvitationRole } from './OrganizationPanel.js';

export { QuickEditOverlay } from './QuickEditOverlay.js';
export type { QuickEditOverlayProps } from './QuickEditOverlay.js';

// Auth components
export { AuthModal } from './AuthModal.js';
export { AccountTerms } from './AccountTerms.js';
export { welcomeNewAccount } from './welcome-account.js';
export { UserMenu } from './UserMenu.js';
export { PricingModal } from './PricingModal.js';
export { PlanModal, type PlanModalProps } from './PlanModal.js';

// Pricing config (shared source of truth)
export {
  STRIPE_PRICES,
  LEGACY_STRIPE_PRICES,
  DISPLAY_PRICES,
  DISPLAY_PRICES_PLN,
  SAVE_PERCENT,
  ANNUAL_SAVINGS,
  getDisplayPrices,
  getSavingsText,
} from './pricingConfig.js';
export type { Cycle } from './pricingConfig.js';

// Squad Bench
export type { SquadPlayer } from '@tmc/core';
export { ProjectsDrawer, ProjectPreview } from './ProjectsDrawer.js';
export type { ProjectItem, FolderItem } from './ProjectsDrawer.js';
export { TrashView, trashDaysLeft, TRASH_DAYS } from './TrashView.js';
export { ProjectLibraryStrip } from './ProjectLibraryStrip.js';
export type { ProjectLibraryStripProps } from './ProjectLibraryStrip.js';
export { ContextMenu } from './ContextMenu.js';
export type { ContextMenuItem } from './ContextMenu.js';
export { FolderColorPicker } from './FolderColorPicker.js';

// Club Premium Onboarding (Sprint H3)
export { FolderOptionsModal } from './FolderOptionsModal.js';
export { CreateFolderModal } from './CreateFolderModal.js';
export { SettingsModal, SETTINGS_PANEL_SPACE } from './SettingsModal.js';
export { Avatar } from './Avatar.js';
export type { SettingsTab } from './SettingsModal.js';
export { UpgradeSuccessModal } from './UpgradeSuccessModal.js';
export { LimitReachedModal } from './LimitReachedModal.js';
export { isDialogOpen, useDialog } from './useDialog.js';
export { useLayer, setEscapeGuard, setExitPrompt, setExitPromptOpen, askToLeave, hasPageBehind, openPage } from './backStack.js';
export { CloseButton } from './CloseButton.js';
export { Dialog, Question, type DialogProps, type QuestionProps } from './Dialog.js';
export { DANGER, INPUT, LABEL, LINK, PRIMARY, QUIET } from './dialogStyles.js';
export { ConfirmModal } from './ConfirmModal.js';
export type { ConfirmModalProps } from './ConfirmModal.js';
export { Footer } from './Footer.js';
export { BottomSheet } from './BottomSheet.js';
export type { BottomSheetProps } from './BottomSheet.js';

export { OfflineBanner } from './OfflineBanner.js';
export type { OfflineBannerProps } from './OfflineBanner.js';

// Help sidebar (Sprint E)

// FAQ (Sprint H2)

// Tutorial (Sprint F + H1)
export { TutorialOverlay } from './TutorialOverlay.js';
export type { TutorialOverlayProps } from './TutorialOverlay.js';
export { getStepsForPlan, getStepForPlan, TUTORIAL_STEPS } from './tutorialSteps.js';
export type { TutorialStep, Plan, TutorialStepContent } from './tutorialSteps.js';

// Color utilities
export { SHARED_COLORS, getColorsForMode, sanitizeColorForPrint, TEAM_KIT_PRESETS } from './colors.js';
export { createCheckoutUrl } from './checkout.js';
export { parseSquadRoster } from './squadRoster.js';
export { scrollHorizontalStrip } from './horizontalWheel.js';
export { StepDuration, StepDurationFields } from './StepDuration.js';
export { PhoneTopBar, type PhoneTopBarProps, type PhoneMenuItem } from './PhoneTopBar.js';
export { readClubLogo } from './readClubLogo.js';
export type { LogoProblem } from './readClubLogo.js';
