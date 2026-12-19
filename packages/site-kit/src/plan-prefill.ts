export function drillIdsFromSearch(search: string): string[] {
  const params = new URLSearchParams(search);
  const values = params.get('drills')?.split(',') ?? [params.get('drill') ?? ''];
  const ids = new Set<string>();
  for (const value of values) {
    const id = value.trim();
    if (id) ids.add(id);
    if (ids.size === 30) break;
  }
  return [...ids];
}
