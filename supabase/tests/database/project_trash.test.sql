BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(16);
INSERT INTO auth.users (id,email,aud,role) VALUES
 ('7a000000-0000-0000-0000-000000000001','owner@trash.test','authenticated','authenticated'),
 ('7a000000-0000-0000-0000-000000000002','other@trash.test','authenticated','authenticated');

SELECT ok(NOT has_function_privilege('authenticated','public.purge_trashed_projects()','execute'), 'users cannot run the cleanup');
SELECT is((SELECT count(*) FROM cron.job WHERE jobname = 'purge-trashed-projects'), 1::bigint, 'cleanup is scheduled');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"7a000000-0000-0000-0000-000000000001"}';
INSERT INTO public.projects (id, user_id, name, document) VALUES
 ('7a100000-0000-0000-0000-000000000001','7a000000-0000-0000-0000-000000000001','Rondo','{"a":1}');
CREATE TEMP TABLE made AS SELECT public.share_animation('board-1', '7a100000-0000-0000-0000-000000000001', 'Rondo', 'flat', '{"a":1}', 'QUJD') AS id;
GRANT SELECT ON made TO anon, authenticated;

SELECT lives_ok($$UPDATE public.projects SET deleted_at = '2000-01-01' WHERE id = '7a100000-0000-0000-0000-000000000001'$$, 'owner moves it to Trash');
SELECT is((SELECT deleted_at FROM public.projects WHERE id = '7a100000-0000-0000-0000-000000000001'), now(), 'the server sets the time');
SELECT is((SELECT deleted_by FROM public.projects WHERE id = '7a100000-0000-0000-0000-000000000001'), '7a000000-0000-0000-0000-000000000001'::uuid, 'and who');
SELECT throws_ok($$UPDATE public.projects SET document = '{"a":2}' WHERE id = '7a100000-0000-0000-0000-000000000001'$$, 'P0001', 'project_trashed', 'an open board cannot write into Trash');

SET LOCAL ROLE anon;
SET LOCAL request.jwt.claims = '{"role":"anon"}';
SELECT is(public.get_shared_animation((SELECT id FROM made)), null, 'the link stops in Trash');
SELECT is(public.get_shared_preview((SELECT id FROM made)), null, 'and its picture');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"7a000000-0000-0000-0000-000000000002"}';
UPDATE public.projects SET deleted_at = null WHERE id = '7a100000-0000-0000-0000-000000000001';
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"7a000000-0000-0000-0000-000000000001"}';
SELECT isnt((SELECT deleted_at FROM public.projects WHERE id = '7a100000-0000-0000-0000-000000000001'), null, 'others cannot restore it');

SELECT lives_ok($$UPDATE public.projects SET deleted_at = null, document = '{"a":3}' WHERE id = '7a100000-0000-0000-0000-000000000001'$$, 'restore, with a new day for a plan');
SELECT is((SELECT deleted_by FROM public.projects WHERE id = '7a100000-0000-0000-0000-000000000001'), null, 'nobody after restore');
SELECT is(public.get_shared_animation((SELECT id FROM made))->>'title', 'Rondo', 'the same link works again');

UPDATE public.projects SET deleted_at = now() WHERE id = '7a100000-0000-0000-0000-000000000001';
RESET ROLE;
SET LOCAL request.jwt.claims = '';
SELECT is(public.purge_trashed_projects(), 0, 'kept for 7 days');
UPDATE public.projects SET deleted_at = now() - INTERVAL '6 days 23 hours' WHERE id = '7a100000-0000-0000-0000-000000000001';
SELECT is(public.purge_trashed_projects(), 0, 'still there on the last day');
UPDATE public.projects SET deleted_at = now() - INTERVAL '7 days 1 minute' WHERE id = '7a100000-0000-0000-0000-000000000001';
SELECT is(public.purge_trashed_projects(), 1, 'removed after 7 days');
SELECT is((SELECT count(*) FROM public.shared_animations WHERE id = (SELECT id FROM made)), 0::bigint, 'with its link');

SELECT * FROM finish();
ROLLBACK;
