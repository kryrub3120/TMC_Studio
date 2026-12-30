import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { renderBoardOgPng } from '@tmc/board-svg/node';
import { createDocument, validateBoardDocument } from '@tmc/core';
import { parseDrillRow, type Database, type SheetRow } from '@tmc/content';
import { describe, expect, it } from 'vitest';
import { applyRow, hasChanges, planRow, verifySlugs } from './database.ts';
import { boardFilePath, projectId, readBoardFile, readSheet, readTranslations } from './input.ts';
import { sampleBoards } from './sample-boards.ts';

const id = '1c365dcb-82af-4b6f-b891-66967fd97c82';
const input = {
  ID: 'R-001', 'Nazwa PL': 'Próba 4v2', 'Name EN': 'From sheet', Status: 'Gotowe',
  'Opis i zasady (PL)': 'Pełny opis ćwiczenia', 'Description and rules (EN)': 'Full directions',
  'Cel główny': 'Podania', Wiek: 'U12–U13', Poziom: 'Średni', Dostęp: 'Premium',
  'Diagram (plik / link)': id, Format: '4v2', 'Rodzaj ronda': 'Klasyczne', 'Liczba graczy': '6',
} satisfies SheetRow;

describe('content import', () => {
  it('reads quoted CSV cells, UUID links and translation directories in order', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'tmc-import-'));
    try {
      const first = join(directory, 'content');
      const second = join(directory, 'private');
      const last = join(directory, 'override');
      await Promise.all([mkdir(first), mkdir(second), mkdir(last)]);
      const csv = join(directory, 'rondo.csv');
      await writeFile(csv, '\ufeffID,Nazwa PL,Status,Opis i zasady (PL)\r\nR-001,Rondo,Gotowe,"Jedna, dwa\r\ntrzy"\r\n');
      expect(await readSheet(csv)).toEqual({
        library: 'rondo',
        rows: [{ ID: 'R-001', 'Nazwa PL': 'Rondo', Status: 'Gotowe', 'Opis i zasady (PL)': 'Jedna, dwa\r\ntrzy' }],
      });
      const name = 'R-001.en.json';
      await writeFile(join(first, name), JSON.stringify({ code: 'R-001', locale: 'en', title: 'Base', summary: 'Preview' }));
      await writeFile(join(second, name), JSON.stringify({ code: 'R-001', locale: 'en', description: 'Private' }));
      await writeFile(join(last, name), JSON.stringify({ code: 'R-001', locale: 'en', title: 'Final' }));
      expect((await readTranslations(first, [second, last])).get('R-001.en')).toEqual({
        code: 'R-001', locale: 'en', title: 'Final', summary: 'Preview', description: 'Private',
      });
      expect(projectId(`https://tmcstudio.app/board?project=${id}`)).toBe(id);
      expect(() => projectId(`https://invalid.example/${id}`)).toThrow();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('plans without writes and leaves an identical second import unchanged', async () => {
    const parsed = parseDrillRow(input, 'rondo', (list) => list, 2);
    if (parsed.kind !== 'parsed') throw new Error(JSON.stringify(parsed));
    const board = createDocument('Source board');
    board.steps[0].elements.push({
      id: 'secret-pass', type: 'arrow', arrowType: 'pass', startPoint: { x: 30, y: 30 }, endPoint: { x: 60, y: 60 },
    });
    const data = new Map<string, Record<string, unknown>[]>();
    const storage: string[] = [];
    let writes = 0;
    const db = createClient<Database>('https://unused.example', 'test-key', {
      auth: { persistSession: false },
      global: {
        fetch: async (target, options) => {
          const url = new URL(String(target));
          const method = options?.method ?? 'GET';
          const table = url.pathname.split('/')[3];
          if (url.pathname.startsWith('/storage/')) {
            storage.push(url.pathname);
            return Response.json({ Id: 'image', Key: url.pathname });
          }
          if (table === 'projects') return Response.json([{ document: board }]);
          const old = data.get(table) ?? [];
          const payload = JSON.parse(String(options?.body ?? 'null')) as Record<string, unknown> | null;
          if (method === 'POST' && payload) {
            writes++;
            const saved = table === 'drills' ? { ...payload, id, published_at: null } : payload;
            data.set(table, [...old.filter((row) => row.locale !== saved.locale), saved]);
            return Response.json(saved);
          }
          if (method === 'PATCH' && payload) {
            writes++;
            data.set(table, old.map((row) => ({ ...row, ...payload, published_at: '2026-12-10T00:00:00Z' })));
            return Response.json([]);
          }
          if (table === 'drills') {
            return Response.json(old.map((row) => ({
              ...row,
              rondo_details: data.get('rondo_details')?.[0],
              throwin_details: null,
              drill_assets: data.get('drill_assets')?.[0],
              drill_editorial: data.get('drill_editorial')?.[0],
              drill_translations: data.get('drill_translations') ?? [],
            })));
          }
          const locale = url.searchParams.get('locale')?.slice(3);
          return Response.json(locale ? old.filter((row) => row.locale === locale) : old);
        },
      },
    });
    const directory = new URL('../../content/translations/', import.meta.url);
    // Inspect the repository file through the same loader used by the CLI.
    const files = await readTranslations(fileURLToPath(directory), []);
    expect(await readFile(new URL('R-001.en.json', directory), 'utf8')).toContain('Classic 4v2');
    const pending = await planRow(db, parsed.row, input, 2, files, false);
    await verifySlugs(db, [pending]);
    expect(writes).toBe(0);
    expect(pending.svg).not.toContain('stroke-dasharray');
    expect(pending.localized[0].publicText.summary).toBe('Próba 4v2');
    expect(pending.localized[0].content.description).toBe('Pełny opis ćwiczenia');
    expect(pending.localized[1].publicText.is_complete).toBe(true);
    await applyRow(db, pending, renderBoardOgPng);
    expect(storage).toHaveLength(2);
    const previousWrites = writes;
    const repeated = await planRow(db, parsed.row, input, 2, files, false);
    expect(hasChanges(repeated)).toBe(false);
    await applyRow(db, repeated, renderBoardOgPng);
    expect(writes).toBe(previousWrites);
    expect(storage).toHaveLength(2);
  });

  it('gives every sample step an English and Spanish name', () => {
    const boards = sampleBoards();
    for (const [code, document] of Object.entries(boards)) {
      for (const step of document.steps) {
        expect(step.names?.en?.trim(), `${code}: ${step.name} EN`).toBeTruthy();
        expect(step.names?.es?.trim(), `${code}: ${step.name} ES`).toBeTruthy();
      }
    }
  });

  it('reads sample drill boards from the repository and keeps them in sync with the generator', async () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    expect(boardFilePath('content/samples/boards/R-901.json', root)).toBe(join(root, 'content/samples/boards/R-901.json'));
    expect(boardFilePath('content/../package.json', root)).toBeNull();
    expect(boardFilePath('scripts/content/package.json', root)).toBeNull();
    expect(boardFilePath(id, root)).toBeNull();
    const boards = sampleBoards();
    for (const [code, document] of Object.entries(boards)) {
      const file = await readBoardFile(join(root, `content/samples/boards/${code}.json`));
      expect(file, `${code}: run scripts/content/sample-boards.ts`).toEqual(JSON.parse(JSON.stringify(document)));
      expect(validateBoardDocument(file).ok).toBe(true);
    }
    for (const name of ['rondopedia-przyklady.csv', 'throwinpedia-przyklady.csv', 'defensopedia-przyklady.csv']) {
      const { rows } = await readSheet(join(root, 'content/samples', name));
      expect(rows.map((row) => row.ID)).toEqual(expect.arrayContaining([expect.stringMatching(/^[RAD]-9\d\d$/)]));
      for (const row of rows) {
        if (row.ID?.startsWith('D-')) {
          const players = boards[row.ID].steps[0].elements.filter(element => element.type === 'player');
          expect(players, row.ID).toHaveLength(Number(row['Liczba graczy']));
          const sides = String(row.Format).split('v').map(side =>
            side.split('+').reduce((total, count) => total + Number(count), 0));
          expect(sides, row.ID).toEqual(['home', 'away'].map(team =>
            players.filter(player => player.type === 'player' && player.team === team).length));
        }
        expect(row['Nazwa PL']).toMatch(/^Przykład: /);
        expect(boardFilePath(Object.entries(row).find(([key]) => key.startsWith('Diagram'))?.[1] ?? '', root)).not.toBeNull();
      }
    }
  });
});
