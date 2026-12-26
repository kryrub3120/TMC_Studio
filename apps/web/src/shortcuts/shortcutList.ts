/** What the shortcuts strip and the tooltips show, all taken from SHORTCUT_MAP. */
import type { ShortcutStripGroup } from '@tmc/ui';
import { findShortcut } from './shortcutMap';

type Translate = (key: string) => string;
type Overrides = Record<string, string>;

/** Tabs of the strip. A pair or a row of numbers is one card. */
export const SHORTCUT_GROUPS: { id: string; cards: string[][] }[] = [
  { id: 'add', cards: [
    'add-home-player', 'add-away-player', 'add-team3-player', 'add-team4-player', 'add-ball', 'add-ball-cluster',
    'add-pass-arrow', 'add-run-arrow', 'add-shoot-arrow', 'add-dribble-arrow', 'add-pass-arrow-auto-num',
    'add-run-arrow-auto-num', 'add-zone', 'add-ellipse-zone', 'add-polygon-zone', 'add-text', 'freehand-draw',
    'highlighter', 'add-goal', 'add-mini-goal', 'add-mannequin', 'add-flat-mannequin', 'add-cone', 'add-flat-cone',
    'add-pole', 'add-ladder', 'add-hoop', 'add-hurdle',
  ].map((id) => [id]) },
  { id: 'selection', cards: [
    'duplicate', 'copy', 'paste', 'delete', 'select-all', 'clear-selection', 'resize-selected-up',
    'resize-selected-down', 'rotate-ccw', 'rotate-cw', 'rotate-ccw-90', 'rotate-cw-90', 'cycle-color',
    'cycle-color-up', 'stroke-width-inc', 'stroke-width-dec', 'cycle-player-shape', 'cycle-zone-shape',
    'toggle-vision', 'reset-orientation', 'goalkeeper', 'lock-selection', 'group-selected', 'ungroup-selected',
    'toggle-arrow-number', 'text-bold', 'text-italic',
  ].map((id) => [id]) },
  { id: 'view', cards: [
    'focus-mode', 'zoom-in', 'zoom-out', 'zoom-fit', 'toggle-orientation', 'print-mode', 'toggle-grid',
    'orientation-mode', 'orientation-handles', 'toggle-auto-numbering', 'toggle-inspector', 'open-projects',
    'command-palette', 'toggle-shortcuts',
  ].map((id) => [id]) },
  { id: 'steps', cards: [
    ['prev-step'], ['next-step'], ['add-step'], ['delete-step'], ['toggle-loop'],
    ['formation-1', 'formation-6'], ['formation-away-1', 'formation-away-6'], ['lineup-1', 'lineup-3'],
  ] },
  { id: 'plan', cards: [
    'plan-toggle', 'plan-date', 'plan-add', 'plan-more', 'plan-full', 'plan-order', 'plan-minutes', 'plan-remove',
  ].map((id) => [id]) },
  { id: 'file', cards: [
    'undo', 'redo', 'save', 'export-png', 'export-all-steps', 'export-pdf', 'export-gif', 'clear-drawings',
    'clear-all-elements',
  ].map((id) => [id]) },
];

export function shortcutKey(id: string, overrides: Overrides = {}): string | null {
  return overrides[id] ?? findShortcut(id)?.key ?? null;
}

/** Only what works today. `mod` is ⌘ on a Mac and Ctrl elsewhere. */
function mouseItems(t: Translate) {
  const item = (id: string, keys: string[] = [], before = '') => ({
    id,
    keys,
    label: t(`shortcutStrip.mouse.${id}.name`),
    gesture: before + t(`shortcutStrip.mouse.${id}.gesture`),
  });
  return [
    item('menu'),
    item('addSelection', ['Shift', '⌘']),
    item('zoom'),
    item('pan', [], `${t('shortcutStrip.mouse.space')} + `),
    item('turn', ['Alt']),
    item('edit'),
  ];
}

export function shortcutStripGroups(t: Translate, overrides: Overrides, animation: boolean): ShortcutStripGroup[] {
  const groups = SHORTCUT_GROUPS.map(({ id, cards }) => ({
    id,
    items: cards
      .filter((ids) => animation || findShortcut(ids[0])?.featureFlag !== 'ANIMATION_ENABLED')
      .map(([first, last]) => ({
        id: first,
        // "Home formation 1" … "6" becomes one card without the number.
        label: last ? t(`shortcutNames.${first}`).replace(/ \d+$/, '') : t(`shortcutNames.${first}`),
        keys: last
          ? [`${shortcutKey(first, overrides)}–${shortcutKey(last, overrides)!.slice(-1)}`]
          : [shortcutKey(first, overrides)!],
      })),
  }));
  groups.splice(groups.length - 1, 0, { id: 'mouse', items: mouseItems(t) });
  return groups;
}
