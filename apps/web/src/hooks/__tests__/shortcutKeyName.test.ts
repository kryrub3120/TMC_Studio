import { describe, expect, it } from 'vitest';
import { shortcutKeyName } from '../shortcutKeyName';

const press = (key: string, code: string, mods: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey', boolean>> = { altKey: true }) =>
  shortcutKeyName({ key, code, altKey: false, ctrlKey: false, metaKey: false, ...mods });

describe('shortcutKeyName', () => {
  it('reads the physical key for Option shortcuts of a Mac', () => {
    expect(press('π', 'KeyP')).toBe('p');
    expect(press('∏', 'KeyP')).toBe('p');
    expect(press('˚', 'KeyK')).toBe('k');
    expect(press('Ω', 'KeyZ')).toBe('z');
    expect(press('©', 'KeyG')).toBe('g');
    expect(press('º', 'Digit0')).toBe('0');
  });

  it('leaves other keys and AltGr letters as typed', () => {
    expect(press('√', 'KeyV')).toBe('√');
    expect(press('ż', 'KeyZ', { altKey: true, ctrlKey: true })).toBe('ż');
    expect(press('p', 'KeyR', { altKey: false })).toBe('p');
  });
});
