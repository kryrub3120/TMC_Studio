import { describe, expect, it } from 'vitest';
import { inPages } from './pages';

const rows = Array.from({ length: 25 }, (_, i) => i);
const read = async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null });

describe('inPages', () => {
  it('reads every row, portion by portion', async () => {
    expect((await inPages(read, 10)).data).toEqual(rows);
    expect((await inPages(read, 25)).data).toEqual(rows);
  });

  it('answers with nothing when a portion fails, so a half list is never shown as whole', async () => {
    const result = await inPages(async (from, to) => (from ? { data: null, error: 'down' } : read(from, to)), 10);
    expect(result).toEqual({ data: [], error: 'down' });
  });
});
