/**
 * The project list without downloading every board again. The list comes without
 * documents, in portions; a document is fetched only when its version is new.
 */
import type { BoardDocument } from '@tmc/core';
import { inPages } from './pages';

export const PROJECT_LIST_COLUMNS = 'id,user_id,name,description,thumbnail_url,is_public,is_template,version,created_at,'
  + 'updated_at,folder_id,tags,is_favorite,is_pinned,position,deleted_at,deleted_by,organization_id,squad_id';

type Row = { id: string; version: number };
type Stored = Row & { document: BoardDocument };
type Answer<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

const SIZE = 100;

export function projectList<T extends Row>(
  readRows: (from: number, to: number) => Answer<T>,
  readDocuments: (ids: string[]) => Answer<Stored>,
  known: Map<string, Stored>,
) {
  return async (): Promise<{ data: Array<T & { document: BoardDocument }>; error: unknown }> => {
    const { data: rows, error } = await inPages<T>(readRows, SIZE);
    if (error) return { data: [], error };
    const changed = rows.filter((row) => row.version === undefined || known.get(row.id)?.version !== row.version);
    for (let from = 0; from < changed.length; from += SIZE) {
      const answer = await readDocuments(changed.slice(from, from + SIZE).map((row) => row.id));
      if (answer.error) return { data: [], error: answer.error };
      for (const stored of answer.data ?? []) known.set(stored.id, stored);
    }
    return {
      // A row deleted between the two questions has no document: it is left out.
      data: rows.flatMap((row) => {
        const stored = known.get(row.id);
        return stored ? [{ ...row, version: stored.version, document: stored.document }] : [];
      }),
      error: null,
    };
  };
}
