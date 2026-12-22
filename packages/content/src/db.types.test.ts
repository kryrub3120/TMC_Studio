import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  ACCESS_LEVELS,
  CONTENT_PRODUCTS,
  CONTENT_TABLES,
  DRILL_STATUSES,
  ENTITLEMENT_STATUSES,
  LIBRARIES,
  LOCALES,
  SUBSCRIBER_LISTS,
  type Database,
} from './index';

const migration = readFileSync(
  fileURLToPath(new URL('../../../supabase/migrations/20261210220000_add_content_library.sql', import.meta.url)),
  'utf8',
);
const defenceMigration = readFileSync(
  fileURLToPath(new URL('../../../supabase/migrations/20261222090000_add_defence_library.sql', import.meta.url)),
  'utf8',
);
const premiumMigration = readFileSync(
  fileURLToPath(new URL('../../../supabase/migrations/20261222100000_defence_premium.sql', import.meta.url)), 'utf8',
);
const generated = readFileSync(fileURLToPath(new URL('./db.types.ts', import.meta.url)), 'utf8');

/** Values of `CHECK (<column> IN ('a', 'b'))` in the migration, for the first match after `after`. */
function checkValues(column: string, after = '', sql = migration): string[] {
  const from = after ? sql.indexOf(after) : 0;
  const match = new RegExp(`${column}\\s+IN\\s*\\(([^)]*)\\)`).exec(sql.slice(from));
  if (!match) throw new Error(`No CHECK for ${column}`);
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

describe('db.types.ts matches migration 20261210220000', () => {
  it('has every content table, and CONTENT_TABLES lists exactly the new tables', () => {
    const created = [...migration.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z_]+)/g)].map((m) => m[1]);
    expect([...CONTENT_TABLES].sort()).toEqual([...created, 'defence_details'].sort());
    for (const table of CONTENT_TABLES) {
      expect(generated).toContain(`      ${table}: {`);
    }
    expect(generated).toContain('has_library_access: { Args: { p_library: string }; Returns: boolean }');
  });

  it('narrowed unions mirror the CHECK constraints', () => {
    expect([...LIBRARIES]).toEqual(checkValues('library', '', defenceMigration));
    expect([...DRILL_STATUSES]).toEqual(checkValues('status'));
    expect([...ACCESS_LEVELS]).toEqual(checkValues('access'));
    expect([...LOCALES]).toEqual(checkValues('locale'));
    expect([...CONTENT_PRODUCTS]).toEqual(checkValues('product', '', premiumMigration));
    expect([...ENTITLEMENT_STATUSES]).toEqual(checkValues('status', 'CREATE TABLE IF NOT EXISTS public.entitlements'));
    expect([...SUBSCRIBER_LISTS]).toEqual(checkValues('list', '', premiumMigration));
  });

  it('types a Supabase client (compile-time check, run by `tsc -p tsconfig.test.json`)', () => {
    const client = createClient<Database>('https://example.supabase.co', 'anon-key');
    const query = client.from('drills').select('id, code, access').eq('library', 'rondo');
    type Result = Awaited<typeof query>['data'];
    expectTypeOf<NonNullable<Result>[number]>().toEqualTypeOf<{ id: string; code: string; access: string }>();

    const rpc = client.rpc('has_library_access', { p_library: 'rondo' });
    expectTypeOf<Awaited<typeof rpc>['data']>().toEqualTypeOf<boolean | null>();
    expect(query).toBeDefined();
  });
});
