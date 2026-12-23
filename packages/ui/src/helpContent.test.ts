import { describe, expect, it } from 'vitest';
import { en } from './locales/en';
import { es } from './locales/es';
import { pl } from './locales/pl';
import { HELP_QUESTIONS, questionsForPlan, searchHelp } from './helpContent';

const translate = (locale: unknown) => (key: string) => {
  const value = key.split('.').reduce<any>((node, part) => node?.[part], locale);
  if (typeof value !== 'string') throw new Error(`missing ${key}`);
  return value;
};

describe('help content', () => {
  it.each([['en', en], ['pl', pl], ['es', es]])('has every question and step in %s', (_, locale) => {
    const t = translate(locale);
    for (const item of HELP_QUESTIONS) {
      t(`helpPanel.q.${item.id}.q`);
      for (let step = 1; step <= item.steps; step += 1) t(`helpPanel.q.${item.id}.s${step}`);
      for (const [id] of item.keys ?? []) t(`shortcutNames.${id}`);
      if (item.cta) t(`helpPanel.cta.${item.cta}`);
    }
  });

  it('keeps sign-up for guests and the club for club members', () => {
    const ids = (plan: 'guest' | 'free' | 'team') => questionsForPlan(plan).map((item) => item.id);
    expect(ids('guest')).toContain('register');
    expect(ids('free')).not.toContain('register');
    expect(ids('free')).not.toContain('club');
    expect(ids('team')).toContain('club');
  });

  it('searches without Polish letters, hits in the question first', () => {
    const found = searchHelp(HELP_QUESTIONS, 'strzalke', translate(pl));
    expect(found[0].id).toBe('arrow');
    expect(searchHelp(HELP_QUESTIONS, 'qqqq', translate(pl))).toEqual([]);
  });
});
