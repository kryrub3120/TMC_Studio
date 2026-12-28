BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(20);
INSERT INTO auth.users (id,email,aud,role) VALUES
 ('5c000000-0000-0000-0000-000000000001','free@session.test','authenticated','authenticated'),
 ('5c000000-0000-0000-0000-000000000002','other@session.test','authenticated','authenticated');
INSERT INTO public.projects (id, user_id, name) VALUES ('5d000000-0000-0000-0000-000000000001','5c000000-0000-0000-0000-000000000001','Session');

SELECT ok(NOT has_function_privilege('anon','public.share_session(uuid,text,jsonb,text)','execute'),'no guest shares');
SELECT ok(NOT has_function_privilege('anon','public.get_session_link(uuid)','execute'),'no guest asks for links');
SELECT ok(NOT has_function_privilege('authenticated','public.live_share_count(uuid)','execute'),'nobody counts links of others');
SELECT ok(NOT has_table_privilege('anon','public.shared_sessions','select'),'guests cannot list links');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5c000000-0000-0000-0000-000000000001"}';
CREATE TEMP TABLE made AS SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'Trening',
  '{"date":"2027-01-01","minutes":15,"options":{},"stamp":"a","items":[{"name":"Rondo","minutes":15}]}', 'QUJD') AS id;
GRANT SELECT ON made TO anon, authenticated;
SELECT is(length((SELECT id FROM made)), 32, 'random id');
SELECT is(public.share_session('5d000000-0000-0000-0000-000000000001', 'Trening 2', '{"items":[]}', null), (SELECT id FROM made), 'same session, same link');

SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[],"place":"Boisko"}', null)$$, '22023', 'invalid_session', 'no place unless chosen');
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[{"name":"a","note":"n"}]}', null)$$, '22023', 'invalid_session', 'no note unless chosen');
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[],"staff":"Jan"}', null)$$, '22023', 'invalid_session', 'no other fields');
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[{"name":"a","show":{"steps":[{"elements":[{"type":"player","label":"Jan"}]}]}}]}', null)$$, '22023', 'invalid_session', 'no names unless chosen');
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[{"name":"a","library":{"code":"R-001"},"show":{}}]}', null)$$, '22023', 'invalid_session', 'no drawing of a library drill');
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[{"name":"a","library":{"code":"R-001","url":"https://evil.example/"}}]}', null)$$, '22023', 'invalid_session', 'only our sites are linked');

SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5c000000-0000-0000-0000-000000000002"}';
SELECT throws_ok($$SELECT public.share_session('5d000000-0000-0000-0000-000000000001', 'x', '{"items":[]}', null)$$, '42501', 'read_only', 'others cannot share it');
SELECT is(public.get_session_link('5d000000-0000-0000-0000-000000000001'), null, 'others do not learn the link');
SELECT is(public.revoke_shared_session((SELECT id FROM made)), false, 'others cannot switch it off');

SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT is(public.get_shared_session((SELECT id FROM made))->>'title', 'Trening 2', 'anyone with the id reads it');

RESET ROLE;
UPDATE public.projects SET deleted_at = now() WHERE id = '5d000000-0000-0000-0000-000000000001';
SELECT is(public.get_shared_session((SELECT id FROM made)), null, 'stops while in Trash');
UPDATE public.projects SET deleted_at = null WHERE id = '5d000000-0000-0000-0000-000000000001';

-- Animations and sessions share the limit of a free account.
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5c000000-0000-0000-0000-000000000001"}';
SELECT lives_ok($$SELECT public.share_animation('b' || n, null, 'x', 'flat', '{}', null) FROM generate_series(1, 19) n$$, 'nineteen animations and one session');
SELECT throws_ok($$SELECT public.share_animation('one-more', null, 'x', 'flat', '{}', null)$$, 'P0001', 'share_limit', 'one limit');
SELECT is(public.revoke_shared_session((SELECT id FROM made)), true, 'owner switches it off');
SELECT * FROM finish();
ROLLBACK;
