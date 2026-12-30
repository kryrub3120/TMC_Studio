/** A pasted list of team names, one in a line, checked before anything is added. */
export interface SquadListRow {
  name: string;
  /** Only 'new' rows are added; 'invalid' and 'long' ones block adding until corrected. */
  kind: 'new' | 'exists' | 'repeated' | 'invalid' | 'long';
}

export const SQUAD_NAME_MAX = 40;

export function parseSquadList(text: string, existing: string[]): SquadListRow[] {
  const key = (name: string) => name.toLocaleLowerCase();
  const taken = new Set(existing.map(key));
  const seen = new Set<string>();
  return text.split(/\r?\n/).filter((line) => line.trim()).map((line): SquadListRow => {
    // A column pasted from a spreadsheet: the name is the first cell.
    const name = line.split('\t')[0]!.trim();
    if (!name || name.includes('@')) return { name, kind: 'invalid' };
    if (name.length > SQUAD_NAME_MAX) return { name, kind: 'long' };
    const kind = seen.has(key(name)) ? 'repeated' : taken.has(key(name)) ? 'exists' : 'new';
    seen.add(key(name));
    return { name, kind };
  });
}
