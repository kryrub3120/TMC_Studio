BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(10);

INSERT INTO auth.users (id, email, aud, role) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'coach@plan.test', 'authenticated', 'authenticated'),
  ('b1000000-0000-0000-0000-000000000002', 'other@plan.test', 'authenticated', 'authenticated');

SELECT ok(NOT has_function_privilege('anon', 'public.save_training_plan(uuid,timestamptz,text,date,text,text,jsonb,text)', 'execute'),
  'guests cannot save plans');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"b1000000-0000-0000-0000-000000000001"}';

SELECT lives_ok(
  $$SELECT public.save_training_plan(null, null, 'Tuesday', '2026-12-15', 'U13', 'possession',
    '[{"custom_title":"Warm-up","minutes":10},{"custom_title":"Game","minutes":20}]')$$,
  'a coach can create the plan and all its blocks');

SELECT is((SELECT array_agg(custom_title ORDER BY position) FROM public.training_plan_items),
  ARRAY['Warm-up','Game'], 'blocks are saved in order');

SELECT lives_ok(
  $$SELECT public.save_training_plan(id, updated_at, 'Tuesday', plan_date, age_group, goal,
    '[{"custom_title":"Game","minutes":25},{"custom_title":"Warm-up","minutes":10}]')
  FROM public.training_plans WHERE name = 'Tuesday'$$, 'the coach can reorder the blocks');

SELECT is((SELECT array_agg(custom_title ORDER BY position) FROM public.training_plan_items),
  ARRAY['Game','Warm-up'], 'the new order replaces the previous order');

SELECT throws_ok(
  $$SELECT public.save_training_plan(id, updated_at, 'Changed', null, null, null,
    '[{"custom_title":"Invalid minutes","minutes":0}]') FROM public.training_plans WHERE name = 'Tuesday'$$,
  '23514', null, 'an invalid block aborts the whole write');
SELECT is((SELECT array_agg(custom_title ORDER BY position) FROM public.training_plan_items),
  ARRAY['Game','Warm-up'], 'after failure the original blocks and plan still exist');

SELECT throws_ok(
  $$SELECT public.save_training_plan(id, '2026-01-01', 'Concurrent edit', null, null, null, '[]')
    FROM public.training_plans WHERE name = 'Tuesday'$$, 'P0001', 'plan_changed', 'a stale editor cannot overwrite the plan');

INSERT INTO public.training_plans (user_id, library, kind, name)
  SELECT auth.uid(), 'rondo', 'session', 'Extra ' || n FROM generate_series(1,2) AS n;
SELECT throws_ok(
  $$SELECT public.save_training_plan(null,null,'Fourth',null,null,null,'[]')$$,
  'P0001', 'plan_limit_reached', 'the fourth Free plan is refused');

SET LOCAL ROLE postgres;
SELECT set_config('plan_test.id', (SELECT id::text FROM public.training_plans WHERE name = 'Tuesday'), true);
SELECT set_config('plan_test.updated_at', (SELECT updated_at::text FROM public.training_plans WHERE name = 'Tuesday'), true);
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"b1000000-0000-0000-0000-000000000002"}';
SELECT throws_ok(
  $$SELECT public.save_training_plan(current_setting('plan_test.id')::uuid, current_setting('plan_test.updated_at')::timestamptz,
    'Other user', null, null, null, '[]')$$, 'P0001', 'plan_changed', 'another coach cannot replace the plan');

SELECT * FROM finish();
ROLLBACK;
