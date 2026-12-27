-- Keys of TMC Admin in the Vault: only the server reads them, and only the panel's own.
-- Runs against a local database only: `pnpm test:db`.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(6);

SELECT vault.create_secret('panel-value', 'panel_test_key');
SELECT vault.create_secret('other-value', 'other_test_key');

SELECT ok(NOT has_function_privilege('anon', 'public.panel_secret(text)', 'execute'), 'anon cannot read keys');
SELECT ok(NOT has_function_privilege('authenticated', 'public.panel_secret(text)', 'execute'), 'a signed-in user cannot read keys');

SET LOCAL ROLE authenticated;
SELECT throws_ok($$ SELECT public.panel_secret('panel_test_key') $$, '42501', NULL, 'the call itself is refused');
RESET ROLE;

SET LOCAL ROLE service_role;
SELECT is(public.panel_secret('panel_test_key'), 'panel-value', 'the server reads a panel key');
SELECT is(public.panel_secret('other_test_key'), NULL, 'other secrets stay out of reach');
SELECT is(public.panel_secret('panel_missing'), NULL, 'a missing key is empty, not an error');
RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
