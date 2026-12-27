/**
 * Reads a long list in portions. The API answers with at most 1000 rows, and one
 * answer with every whole document grows too big for a club.
 */
export async function inPages<T>(
  read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>, size = 100,
): Promise<{ data: T[]; error: unknown }> {
  const all: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await read(from, from + size - 1);
    if (error) return { data: [], error };
    all.push(...(data ?? []));
    if ((data?.length ?? 0) < size) return { data: all, error: null };
  }
}
