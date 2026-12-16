BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SELECT plan(6);
INSERT INTO auth.users (id,email,aud,role) VALUES
 ('b1000000-0000-0000-0000-000000000001','coach@match.test','authenticated','authenticated');
INSERT INTO public.drills (id,code,library,status,access,main_goal) VALUES
 ('d0000000-0000-0000-0000-000000000011','A-001','throwin','ready','free','chance_shot');
INSERT INTO public.throwin_details (drill_id,zone,side,solution_type) VALUES
 ('d0000000-0000-0000-0000-000000000011','high','both','combination');
SELECT ok(NOT has_function_privilege('anon','public.save_match_plan(uuid,timestamptz,text,date,text,text,jsonb)','execute'),'no guest writes');
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"role":"authenticated","sub":"b1000000-0000-0000-0000-000000000001"}';
SELECT lives_ok($$SELECT public.save_match_plan(null,null,'Match',null,'Team','Press',
 '[{"drill_id":"d0000000-0000-0000-0000-000000000011","zone":"high","signal":"Blue"}]')$$,'create');
SELECT is((SELECT signal FROM public.training_plan_items JOIN public.training_plans p ON p.id=plan_id
 WHERE library='throwin' AND kind='match' AND opponent='Team' AND zone='high'),'Blue','round trip');
SELECT throws_ok($$SELECT public.save_match_plan(id,updated_at,'Edit',null,null,null,
 '[{"zone":"high"},{"zone":"high"}]') FROM public.training_plans$$,'22023','invalid_match_zone','one per zone');
SELECT throws_ok($$SELECT public.save_match_plan(id,updated_at,'Edit',null,null,null,
 '[{"zone":"low","drill_id":"d0000000-0000-0000-0000-000000000011"}]') FROM public.training_plans$$,'22023','invalid_plan_drill','wrong zone');
SELECT lives_ok($$SELECT public.save_match_plan(id,updated_at,'Edit',null,null,null,'[]') FROM public.training_plans$$,'clear');
SELECT * FROM finish();
ROLLBACK;
