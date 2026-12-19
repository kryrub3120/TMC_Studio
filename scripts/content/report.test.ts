import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderReport } from './report.ts';

const id = '1c365dcb-82af-4b6f-b891-66967fd97c82';
const cli = fileURLToPath(new URL('./import.ts', import.meta.url));
function run(...args: string[]) {
  return spawnSync(process.execPath, ['--experimental-strip-types', cli, '--report', ...args], {
    encoding: 'utf8', env: { NODE_NO_WARNINGS: '1' },
  });
}

describe('local readiness report', () => {
  it('combines both CSV layouts and private translations without credentials or leaking cells', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'tmc-report-'));
    try {
      const rondo = join(dir, 'r.csv');
      const auty = join(dir, 'a.csv');
      await writeFile(rondo, [
        'ID,Nazwa PL,Status,Opis i zasady (PL),Diagram (plik / link),Dostęp,Punkty coachingowe,Typowe błędy,Progresja – łatwiej,Progresja – trudniej',
        `R-987,Test,Gotowe,"Poufne, test",https://example.org/${id},Inny, ; , ,Test,`,
        'R-987 (przykład),Test,,,,,,,,',
      ].join('\n'));
      await writeFile(auty, [
        'ID,Nazwa PL,Status,Przebieg krok po kroku (PL),Diagram TMC Studio (link / ID),Dostęp,Punkty coachingowe,Typowe błędy,Warianty / decyzje,Strefa,Strona,Rodzaj rozwiązania,Cel główny,Wiek,Poziom,Name EN,Sequence step by step (EN)',
        `A-987,Test,W opracowaniu,1) Test,https://tmcstudio.app/?project=${id},Premium,P,B,W,S,L,R,C,U12,P,Test,1) Test`,
      ].join('\n'));
      const lists = { coaching_points: ['P'], mistakes: ['B'], variants: ['W'] };
      await writeFile(join(dir, 'A-987.en.json'), JSON.stringify({ code: 'A-987', locale: 'en', ...lists }));
      await writeFile(join(dir, 'A-987.es.json'), JSON.stringify({
        code: 'A-987', locale: 'es', title: 'Test', description: 'Test', ...lists,
      }));
      const result = run('--file', rondo, '--file', auty, '--translations', dir);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/^# Braki/);
      expect(result.stdout).toContain('## Moje ronda');
      expect(result.stdout).toContain('## Moje auty');
      expect(result.stdout).toContain('| 2 | A-987 | OK | OK | steps |');
      expect(result.stdout).toContain('| 2 | R-987 | Dostęp');
      expect(result.stdout).toContain('Link lub UUID diagramu TMC, Punkty coachingowe, Typowe błędy, Progresja – trudniej | title, description, easier | title, description, easier |');
      expect(result.stdout).toContain('niepoprawne ID');
      expect(result.stdout + result.stderr).not.toMatch(/Poufne|example.org|przykład/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('checks blank drafts and accepts raw diagram IDs', () => {
    const report = renderReport([{ library: 'throwin', rows: [
      { ID: 'A-999', 'Diagram TMC Studio (link / ID)': id, Dostęp: 'Darmowe' },
    ] }], new Map());
    expect(report).toContain('Warianty / decyzje | title, description | title, description |');
    expect(report).not.toMatch(/diagramu|Dostęp/);
  });

  it.each(['--apply', '--dry-run', '--reslug'])('rejects %s before reading any files', (flag) => {
    const result = run('--file', 'missing.csv', flag);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('pnpm content:import --report');
    expect(result.stdout).toBe('');
  });
});
