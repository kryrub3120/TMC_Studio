/**
 * The key a shortcut is about. With Option a Mac types another character
 * (Option+P = π), so for the shortcuts that use it the physical key decides.
 */
const WITH_OPTION: Record<string, string> = { KeyP: 'p', KeyK: 'k', KeyZ: 'z', KeyG: 'g', Digit0: '0' };

export function shortcutKeyName(e: Pick<KeyboardEvent, 'key' | 'code' | 'altKey' | 'ctrlKey' | 'metaKey'>): string {
  // AltGr comes with Ctrl on Windows and types a letter; it is not Option.
  if (!e.altKey || e.ctrlKey || e.metaKey || /^[a-z0-9]$/i.test(e.key)) return e.key;
  return WITH_OPTION[e.code] ?? e.key;
}
