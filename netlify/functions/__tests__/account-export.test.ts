import { describe, expect, it } from 'vitest';
import {
  buildAccountExport,
  serializeAccountExport,
  SUBSCRIBER_EXPORT_COLUMNS,
  type ExportQuery,
  type ExportReader,
} from '../_accountExport';

const USER = 'user-1';
const NOW = new Date('2026-12-11T15:00:00Z');

function fakeReader(rows: Record<string, unknown[]> = {}, appMetadata: Record<string, unknown> = {}) {
  const queries: ExportQuery[] = [];
  const reader: ExportReader = {
    async readAll(query) {
      queries.push(query);
      return rows[query.table] ?? [];
    },
    async profile(id) {
      return { id, full_name: 'Coach' };
    },
    async appMetadata() {
      return { provider: 'email', ...appMetadata };
    },
  };
  return { reader, queries };
}

describe('account export', () => {
  it('reads every table of the account, filtered by the caller only', async () => {
    const { reader, queries } = fakeReader({ projects: [{ id: 'p1', name: 'Rondo 4v2', document: { steps: [] } }] });
    const data = await buildAccountExport(reader, { id: USER, email: ' Coach@Example.com ' }, { now: NOW });

    expect(Object.keys(data)).toEqual([
      'exported_at', 'profile', 'terms_consent', 'projects', 'project_folders', 'project_tags', 'organization_memberships',
      'saved_drills', 'training_plans', 'training_plan_items', 'entitlements', 'shared_animations', 'shared_sessions', 'squads', 'squad_players', 'subscribers',
    ]);
    expect(data.exported_at).toBe('2026-12-11T15:00:00.000Z');
    expect(data.projects).toEqual([{ id: 'p1', name: 'Rondo 4v2', document: { steps: [] } }]);
    expect(data.projects_without_documents).toBeUndefined();

    for (const query of queries) {
      if (query.table === 'subscribers') {
        expect(query.eq).toEqual(['email', 'coach@example.com']);
        expect(query.select).toBe(SUBSCRIBER_EXPORT_COLUMNS);
        expect(query.select).not.toContain('token');
      } else if (query.table === 'training_plan_items') {
        expect(query.eq).toEqual(['training_plans.user_id', USER]);
      } else if (query.table === 'squads') {
        expect(query.eq).toEqual(['owner_id', USER]);
      } else if (query.table === 'squad_players') {
        expect(query.eq).toEqual(['squads.owner_id', USER]);
      } else {
        expect(query.eq).toEqual(['user_id', USER]);
      }
    }
    expect(queries.map((q) => q.table).sort()).toEqual([
      'entitlements', 'organization_members', 'project_folders', 'project_tags', 'projects',
      'saved_drills', 'shared_animations', 'shared_sessions', 'squad_players', 'squads', 'subscribers', 'training_plan_items',
      'training_plans',
    ]);
  });

  it('includes the terms accepted when the account was made, and nothing else of app_metadata', async () => {
    const { reader } = fakeReader({}, {
      terms_version: '2026-12-27', terms_accepted_at: '2026-12-28T10:00:00Z', welcomed_at: '2026-12-28T10:01:00Z',
    });
    const data = await buildAccountExport(reader, { id: USER }, { now: NOW });
    expect(data.terms_consent).toEqual({ terms_version: '2026-12-27', accepted_at: '2026-12-28T10:00:00Z' });
  });

  it('says there is no recorded consent for an older account', async () => {
    const data = await buildAccountExport(fakeReader().reader, { id: USER }, { now: NOW });
    expect(data.terms_consent).toBeNull();
  });

  it('skips mailing lists when the account has no e-mail', async () => {
    const { reader, queries } = fakeReader();
    const data = await buildAccountExport(reader, { id: USER, email: '' }, { now: NOW });
    expect(data.subscribers).toEqual([]);
    expect(queries.some((q) => q.table === 'subscribers')).toBe(false);
  });

  it('leaves out board documents when the file would be too large, and says so', async () => {
    const big = { steps: [{ elements: 'x'.repeat(5_000) }] };
    const { reader } = fakeReader({
      projects: [
        { id: 'p1', name: 'A', document: big, updated_at: '2026-12-01' },
        { id: 'p2', name: 'B', document: big, updated_at: '2026-12-02' },
      ],
    });
    const data = await buildAccountExport(reader, { id: USER }, { now: NOW, maxBytes: 4_000 });
    expect(data.projects_without_documents).toBe(true);
    expect(data.projects).toEqual([
      { id: 'p1', name: 'A', updated_at: '2026-12-01' },
      { id: 'p2', name: 'B', updated_at: '2026-12-02' },
    ]);
    expect(serializeAccountExport(data).length).toBeLessThan(4_000);
  });

  it('fails as a whole when a table cannot be read', async () => {
    const { reader } = fakeReader();
    reader.readAll = async (query) => {
      if (query.table === 'entitlements') throw new Error('Could not read entitlements');
      return [];
    };
    await expect(buildAccountExport(reader, { id: USER })).rejects.toThrow('Could not read entitlements');
  });
});
