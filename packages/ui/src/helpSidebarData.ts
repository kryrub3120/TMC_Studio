/** helpSidebarData - tools and tips of the HelpSidebar */

/** Quick tool actions for the "Narzędzia" section */
export interface ToolAction {
  id: string;
  label: string;
  description: string;
  action: string;
}

export const TOOL_ACTIONS: ToolAction[] = [
  { id: 'zoom-fit', label: 'Zoom Fit', description: 'Reset view to fit pitch', action: 'zoomFit' },
  { id: 'focus-mode', label: 'Focus Mode', description: 'Minimal UI for focused work', action: 'toggleFocus' },
  { id: 'print-mode', label: 'Print Mode', description: 'Clean layout for export', action: 'togglePrint' },
  { id: 'export', label: 'Export', description: 'Export as PNG/PDF/GIF', action: 'export' },
];

/** Contextual tips */
export interface HelpTip {
  id: string;
  text: string;
  condition?: string;
}

export const HELP_TIPS: HelpTip[] = [
  { id: 'tip-1', text: 'Select a player and press → to add an arrow with number' },
  { id: 'tip-2', text: 'Double-click a player to quickly edit their number' },
  { id: 'tip-3', text: 'Hold Shift while clicking to multi-select elements' },
  { id: 'tip-4', text: 'Press ? to see the full shortcut cheat sheet' },
  { id: 'tip-5', text: 'Use Ctrl+Scroll to zoom in and out' },
  { id: 'tip-6', text: 'Space + drag to pan the canvas' },
];
