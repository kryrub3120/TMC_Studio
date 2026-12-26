import type { SessionDefaults } from './types.js';

/** From this hour on, a new session is planned for the next day. */
export const AUTO_DATE_SWITCH_HOUR = 15;

/** "Auto" date of a session: today until 15:00, then tomorrow. */
export function autoSessionDate(now: Date = new Date()): Date {
  const date = new Date(now);
  if (now.getHours() >= AUTO_DATE_SWITCH_HOUR) date.setDate(date.getDate() + 1);
  return date;
}

/**
 * Whether new sessions use the "Auto" date. Profiles saved before the choice
 * existed carry the old default of 1 day, which counts as "Auto"; any other
 * number was picked by the coach and stays.
 */
export function isAutoSessionDate(defaults?: SessionDefaults): boolean {
  return defaults?.dateAuto ?? (defaults?.dateOffsetDays ?? 1) === 1;
}

/** Date of a session created now, following the coach's setting. */
export function newSessionDate(defaults?: SessionDefaults, now: Date = new Date()): Date {
  if (isAutoSessionDate(defaults)) return autoSessionDate(now);
  const date = new Date(now);
  date.setDate(date.getDate() + (defaults?.dateOffsetDays ?? 1));
  return date;
}

/** "+ New plan": the first day from tomorrow without a plan (yyyy-mm-dd). */
export function nextFreeDay(taken: ReadonlySet<string>, now: Date = new Date()): string {
  for (let ahead = 1; ; ahead++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead);
    const value = [day.getFullYear(), String(day.getMonth() + 1).padStart(2, '0'), String(day.getDate()).padStart(2, '0')].join('-');
    if (!taken.has(value)) return value;
  }
}

/**
 * A full date typed into a plan's name belongs to the plan, not to the name:
 * "Trening 28.12.2026" becomes "Trening" on 2026-12-28. An impossible date stays as text.
 */
export function takeDateFromName(input: string): { name: string; date?: string } {
  const match = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(input);
  if (!match) return { name: input.trim() };
  const [text, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getDate() !== Number(day) || date.getMonth() !== Number(month) - 1) return { name: input.trim() };
  const name = input.replace(text, ' ').replace(/\s+/g, ' ').replace(/^[\s,·–-]+|[\s,·–-]+$/g, '');
  return { name, date: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}` };
}

const EDGES = /^[\s,·–—-]+|[\s,·–—-]+$/g;
const written = (date: string) => date.split('-').reverse().join('.');

/**
 * The name of a new plan. The date lives in the plan's own field, so `{date}` in a
 * template from Settings goes away together with the dash before it.
 */
export function planNameFromTemplate(template: string | undefined, fallback: string): string {
  return (template ?? '').replace(/[\s,·–—-]*\{date\}/g, '').replace(EDGES, '') || fallback;
}

/**
 * A plan's name as shown: older automatic names end with the date of the plan,
 * which is printed next to the name anyway. Nothing is written back.
 */
export function planDisplayName(name: string, date: string | undefined): string {
  if (!date || !name.endsWith(written(date))) return name;
  return name.slice(0, -written(date).length).replace(EDGES, '') || name;
}

/** "Trening, 28.12.2026": the file of a plan says which day it is for. */
export function planFileName(name: string, date: string | undefined): string {
  const shown = planDisplayName(name, date);
  return date ? `${shown}, ${written(date)}` : shown;
}
