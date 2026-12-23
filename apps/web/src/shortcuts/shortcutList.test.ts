import { describe, expect, it } from 'vitest';
import { en } from '../../../../packages/ui/src/locales/en';
import { es } from '../../../../packages/ui/src/locales/es';
import { pl } from '../../../../packages/ui/src/locales/pl';
import { SHORTCUT_MAP } from './shortcutMap';
import { SHORTCUT_GROUPS, shortcutKey, shortcutStripGroups } from './shortcutList';

const listed = SHORTCUT_GROUPS.flatMap((group) => group.cards.flat());

/** Formations are a row from the first to the last number. */
const inRange = (id: string) => /^(formation-(away-)?[2-5]|lineup-2)$/.test(id);

describe('shortcut list', () => {
  it('shows only shortcuts of the map, and all of them', () => {
    const ids = SHORTCUT_MAP.map((entry) => entry.id);
    expect(listed.filter((id) => !ids.includes(id))).toEqual([]);
    expect(ids.filter((id) => !listed.includes(id) && !inRange(id))).toEqual([]);
  });

  it.each([['en', en], ['pl', pl], ['es', es]])('has every text in %s', (_, locale) => {
    const t = (key: string) => {
      const value = key.split('.').reduce<any>((node, part) => node?.[part], locale);
      if (typeof value !== 'string') throw new Error(`missing ${key}`);
      return value;
    };
    for (const entry of SHORTCUT_MAP) t(`shortcutNames.${entry.id}`);
    for (const group of shortcutStripGroups(t, {}, true)) t(`shortcutStrip.tabs.${group.id}`);
  });

  it('names V as the field of view and O as turning the pitch', () => {
    expect(pl.shortcutNames['toggle-vision']).toBe('Pole widzenia zaznaczonych');
    expect(pl.shortcutNames['toggle-orientation']).toBe('Obróć boisko');
    expect(shortcutKey('toggle-vision')).toBe('V');
    expect(shortcutKey('toggle-orientation')).toBe('O');
  });

  it('shows the key the user chose', () => {
    expect(shortcutKey('add-cone', { 'add-cone': 'Shift+X' })).toBe('Shift+X');
    const add = shortcutStripGroups((key) => key, { 'add-cone': 'Shift+X' }, true)[0];
    expect(add.items.find((item) => item.id === 'add-cone')?.keys).toEqual(['Shift+X']);
  });
});
