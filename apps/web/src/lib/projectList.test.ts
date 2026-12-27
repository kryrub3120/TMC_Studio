import { describe, expect, it, vi } from 'vitest';
import type { BoardDocument } from '@tmc/core';
import { projectList } from './projectList';

const doc = (name: string) => ({ name }) as BoardDocument;

describe('projectList', () => {
  it('fetches a document once, and again only when its version changed', async () => {
    let rows = [{ id: 'a', version: 1 }, { id: 'b', version: 1 }];
    const documents = vi.fn(async (ids: string[]) => ({
      data: rows.filter((r) => ids.includes(r.id)).map((r) => ({ ...r, document: doc(`${r.id}${r.version}`) })),
      error: null,
    }));
    const read = projectList(async () => ({ data: rows, error: null }), documents, new Map());

    expect((await read()).data.map((p) => p.document.name)).toEqual(['a1', 'b1']);
    await read();
    expect(documents).toHaveBeenCalledTimes(1);

    rows = [{ id: 'a', version: 2 }, { id: 'b', version: 1 }];
    expect((await read()).data.map((p) => p.document.name)).toEqual(['a2', 'b1']);
    expect(documents).toHaveBeenLastCalledWith(['a']);
  });

  it('answers with nothing when the documents cannot be read', async () => {
    const read = projectList(
      async () => ({ data: [{ id: 'a', version: 1 }], error: null }),
      async () => ({ data: null, error: 'down' }),
      new Map(),
    );
    expect(await read()).toEqual({ data: [], error: 'down' });
  });
});
