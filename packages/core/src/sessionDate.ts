/** From this hour on, a new session is planned for the next day. */
export const AUTO_DATE_SWITCH_HOUR = 15;

/** "Auto" date of a session: today until 15:00, then tomorrow. */
export function autoSessionDate(now: Date = new Date()): Date {
  const date = new Date(now);
  if (now.getHours() >= AUTO_DATE_SWITCH_HOUR) date.setDate(date.getDate() + 1);
  return date;
}
