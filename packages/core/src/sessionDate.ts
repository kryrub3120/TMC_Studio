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
