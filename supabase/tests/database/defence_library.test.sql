-- Defensopedia: the 'defence' library follows the access model of the other two.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SELECT plan(32);

INSERT INTO auth.users (id, email, aud, role) VALUES
  ('de000000-0000-0000-0000-000000000001', 'free@defence.test',  'authenticated', 'authenticated'),
  ('de000000-0000-0000-0000-000000000002', 'rondo@defence.test', 'authenticated', 'authenticated'),
  ('de000000-0000-0000-0000-000000000003', 'pass@defence.test',  'authenticated', 'authenticated');
INSERT INTO public.profiles (id, email)
  SELECT id, email FROM auth.users WHERE email LIKE '%@defence.test' ON CONFLICT (id) DO NOTHING;
INSERT INTO public.entitlements (user_id, product, status, stripe_subscription_id, stripe_price_id, current_period_end) VALUES
  ('de000000-0000-0000-0000-000000000002', 'rondo_premium', 'active', 'sub_def_rondo', 'price_r', now() + interval '20 days'),
  ('de000000-0000-0000-0000-000000000003', 'pass',          'active', 'sub_def_pass',  'price_p', now() + interval '20 days');

INSERT INTO public.drills (id, code, library, status, access, main_goal) VALUES
  ('dd000000-0000-0000-0000-000000000001', 'D-801', 'defence', 'ready', 'free',    'win_ball'),
  ('dd000000-0000-0000-0000-000000000002', 'D-802', 'defence', 'ready', 'premium', 'steer'),
  ('dd000000-0000-0000-0000-000000000003', 'D-803', 'defence', 'draft', 'free',    'delay'),
  ('dd000000-0000-0000-0000-000000000004', 'R-801', 'rondo',   'ready', 'free',    'possession');
INSERT INTO public.defence_details (drill_id, phase, unit, format, players) VALUES
  ('dd000000-0000-0000-0000-000000000001', 'middle', 'two_lines',  '8v8', 16),
  ('dd000000-0000-0000-0000-000000000002', 'high',   'front_line', '4v4+3', 11),
  ('dd000000-0000-0000-0000-000000000003', 'box',    'back_line',  NULL, 8);
INSERT INTO public.drill_translations (drill_id, locale, slug, title, summary, is_complete)
  SELECT id, 'pl', lower(code), code, 'Zajawka', true FROM public.drills WHERE id::text LIKE 'dd000000%';
INSERT INTO public.drill_contents (drill_id, locale, description)
  SELECT id, 'pl', 'Pełna treść' FROM public.drills WHERE id::text LIKE 'dd000000%';

SELECT is((SELECT count(*)::int FROM public.dictionary_terms WHERE list = 'defence_phase'), 10, 'ten sections');
SELECT is((SELECT count(*)::int FROM public.dictionary_terms WHERE list LIKE 'defence_%' AND label_es IS NULL), 0,
  'every new term has a Spanish label');
SELECT throws_ok($$INSERT INTO public.drills (code, library, main_goal) VALUES ('R-899', 'defence', 'win_ball')$$,
  '23514', null, 'defence drills need a D- code');
SELECT throws_ok($$INSERT INTO public.drills (code, library, main_goal) VALUES ('D-899', 'defence', 'possession')$$,
  '22023', null, 'a rondo goal is not a defence goal');
SELECT throws_ok($$UPDATE public.defence_details SET phase = 'nowhere'$$, '22023', null, 'unknown phase is rejected');
SELECT throws_ok($$UPDATE public.defence_details SET unit = 'nobody'$$, '22023', null, 'unknown unit is rejected');
SELECT throws_ok($$UPDATE public.defence_details SET format = '8 na 8'$$, '23514', null, 'format must read 8v8');
SELECT ok(NOT has_table_privilege('authenticated', 'public.defence_details', 'insert'), 'users cannot write details');
SELECT ok(NOT has_table_privilege('anon', 'public.defence_details', 'truncate'), 'anon cannot truncate details');
SELECT ok(NOT has_function_privilege('anon',
  'public.save_training_plan(uuid,timestamptz,text,date,text,text,jsonb,text)', 'execute'), 'guests cannot save plans');

INSERT INTO public.collections (id,code,library,access,status,published_at)
VALUES ('dc000000-0000-0000-0000-000000000001','K-987','defence','premium','ready',now());
INSERT INTO public.collection_items (collection_id,drill_id,position,why)
VALUES ('dc000000-0000-0000-0000-000000000001','dd000000-0000-0000-0000-000000000001',1,'{"en":"Protected note"}');

SET LOCAL ROLE anon;
SELECT is((SELECT count(*)::int FROM public.collection_items
  WHERE collection_id='dc000000-0000-0000-0000-000000000001'), 0, 'Premium defence collection access for guest');
SELECT is((SELECT count(*)::int FROM public.defence_details WHERE drill_id::text LIKE 'dd000000%'), 2,
  'a guest sees details of published drills only');
SELECT is((SELECT count(*)::int FROM public.drill_contents WHERE drill_id::text LIKE 'dd000000%'
  AND drill_id <> 'dd000000-0000-0000-0000-000000000004'), 1, 'a guest reads the free drill, not Premium');

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"de000000-0000-0000-0000-000000000002"}';
SELECT ok(NOT public.has_library_access('defence'), 'Rondopedia Premium does not open Defensopedia');
SELECT is((SELECT count(*)::int FROM public.collection_items
  WHERE collection_id='dc000000-0000-0000-0000-000000000001'), 0, 'Premium defence collection access for Rondo Premium');
SELECT is((SELECT count(*)::int FROM public.drill_contents WHERE drill_id = 'dd000000-0000-0000-0000-000000000002'), 0,
  'Rondopedia Premium does not read Defensopedia Premium');
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"de000000-0000-0000-0000-000000000003"}';
SELECT ok(public.has_library_access('defence'), 'the Pass opens Defensopedia');
SELECT is((SELECT count(*)::int FROM public.collection_items
  WHERE collection_id='dc000000-0000-0000-0000-000000000001'), 1, 'Premium defence collection access for Pass');
SELECT is((SELECT count(*)::int FROM public.drill_contents WHERE drill_id = 'dd000000-0000-0000-0000-000000000002'), 1,
  'the Pass reads Defensopedia Premium');

SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"de000000-0000-0000-0000-000000000001"}';
SELECT lives_ok($$SELECT public.save_training_plan(null, null, 'Obrona', null, 'U15', 'win_ball',
  '[{"drill_id":"dd000000-0000-0000-0000-000000000001","minutes":20}]', 'defence')$$, 'a defence plan can be saved');
SELECT is((SELECT library || ':' || kind FROM public.training_plans WHERE name = 'Obrona'), 'defence:session',
  'it is stored as a defence session');
SELECT throws_ok($$SELECT public.save_training_plan(null, null, 'Mix', null, null, null,
  '[{"drill_id":"dd000000-0000-0000-0000-000000000004"}]', 'defence')$$, '22023', 'invalid_plan_drill',
  'a rondo cannot enter a defence plan');
SELECT throws_ok($$SELECT public.save_training_plan(null, null, 'Goal', null, null, 'possession', '[]', 'defence')$$,
  '22023', 'invalid_plan_goal', 'the goal comes from the library dictionary');
SELECT throws_ok($$SELECT public.save_training_plan(null, null, 'Aut', null, null, null, '[]', 'throwin')$$,
  '22023', 'invalid_plan_library', 'throw-ins keep their match plans');
SELECT throws_ok($$SELECT public.save_training_plan(id, updated_at, 'Moved', null, null, null, '[]')
  FROM public.training_plans WHERE name = 'Obrona'$$, 'P0001', 'plan_changed', 'the default library cannot overwrite a defence plan');
INSERT INTO public.training_plans (user_id, library, kind, name)
  SELECT auth.uid(), 'defence', 'session', 'Extra ' || n FROM generate_series(1, 2) AS n;
SELECT throws_ok($$SELECT public.save_training_plan(null, null, 'Fourth', null, null, null, '[]', 'defence')$$,
  'P0001', 'plan_limit_reached', 'Free keeps three plans per library');
SELECT lives_ok($$SELECT public.save_training_plan(null, null, 'Rondo', null, null, null, '[]')$$,
  'the limit and default are separate for Rondopedia');

RESET ROLE;
INSERT INTO public.entitlements (user_id, product, status, stripe_subscription_id, stripe_price_id)
VALUES ('de000000-0000-0000-0000-000000000001', 'defence_premium', 'active', 'sub_def_only', 'price_def');
SET LOCAL ROLE authenticated;
SELECT ok(public.has_library_access('defence'), 'Defensopedia Premium opens defence');
SELECT is((SELECT count(*)::int FROM public.collection_items
  WHERE collection_id='dc000000-0000-0000-0000-000000000001'), 1, 'Premium defence collection access for Defence Premium');
SELECT ok(NOT public.has_library_access('rondo'), 'Defensopedia Premium does not open rondos');
SELECT ok(NOT public.has_library_access('throwin'), 'Defensopedia Premium does not open throw-ins');
SELECT is((SELECT count(*)::int FROM public.drill_contents
  WHERE drill_id = 'dd000000-0000-0000-0000-000000000002'), 1, 'Defence Premium reads the protected drill');

SELECT * FROM finish();
ROLLBACK;
