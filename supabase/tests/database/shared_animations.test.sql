BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(12);
INSERT INTO auth.users (id,email,aud,role) VALUES
 ('5a000000-0000-0000-0000-000000000001','free@share.test','authenticated','authenticated'),
 ('5a000000-0000-0000-0000-000000000002','other@share.test','authenticated','authenticated');

SELECT ok(NOT has_function_privilege('anon','public.share_animation(text,uuid,text,text,jsonb,text)','execute'),'no guest shares');
SELECT ok(NOT has_table_privilege('anon','public.shared_animations','select'),'guests cannot list links');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5a000000-0000-0000-0000-000000000001"}';
CREATE TEMP TABLE made AS SELECT public.share_animation('board-1', null, 'Rondo', 'flat', '{"a":1}', 'QUJD') AS id;
GRANT SELECT ON made TO anon, authenticated;
SELECT is(length((SELECT id FROM made)), 32, 'random id');
SELECT is(public.share_animation('board-1', null, 'Rondo 2', 'flat', '{"a":2}', null), (SELECT id FROM made), 'same board, same link');
SELECT throws_ok($$SELECT public.share_animation('board-2', null, 'x', '25d', '{}', null)$$, '42501', 'pro_required', 'free has no 2.5D');
SELECT lives_ok($$SELECT public.share_animation('b' || n, null, 'x', 'flat', '{}', null) FROM generate_series(1, 19) n$$, 'twenty links');
SELECT throws_ok($$SELECT public.share_animation('one-more', null, 'x', 'flat', '{}', null)$$, 'P0001', 'share_limit', 'free limit');

SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5a000000-0000-0000-0000-000000000002"}';
SELECT is_empty($$SELECT id FROM public.shared_animations$$, 'others see no rows');
SELECT is(public.revoke_shared_animation((SELECT id FROM made)), false, 'others cannot switch it off');

SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT is(public.get_shared_animation((SELECT id FROM made))->>'title', 'Rondo 2', 'anyone with the id reads it');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"5a000000-0000-0000-0000-000000000001"}';
SELECT is(public.revoke_shared_animation((SELECT id FROM made)), true, 'owner switches it off');
SELECT is(public.get_shared_animation((SELECT id FROM made)), null, 'gone at once');
SELECT * FROM finish();
ROLLBACK;
