/** Turns a key string from the shortcut map ("Shift+⌘Z", "Alt+↓") into key caps. */
const MAC: Record<string, string> = { '⌘': '⌘', Cmd: '⌘', Shift: '⇧', Alt: '⌥', Del: '⌫' };
const OTHER: Record<string, string> = { '⌘': 'Ctrl', Cmd: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Del: 'Delete' };

export function keyCaps(shortcut: string, apple: boolean): string[] {
  const names = apple ? MAC : OTHER;
  // "⌘Z" has no plus sign; a lone "+" is the key itself.
  const parts = shortcut.replace(/⌘(?=.)(?!\+)/g, '⌘+').split(/\+(?=.)/);
  return parts.map((part) => names[part] ?? part);
}
