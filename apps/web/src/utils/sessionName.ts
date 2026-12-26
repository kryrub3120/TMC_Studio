/** The automatic name of a training plan carries its date and follows it. */

const dayLabel = (date: string) => date.split('-').reverse().join('.');

/**
 * The name after the date of a plan changed from `from` to `to` (both YYYY-MM-DD).
 * A name the coach wrote stays as it is.
 */
export function sessionNameForDate(name: string, template: string, from: string, to: string): string {
  if (!from || !to || name !== template.replaceAll('{date}', dayLabel(from))) return name;
  return template.replaceAll('{date}', dayLabel(to));
}
